-- Persist bounded tactical learning and matchup-specific experience.
create or replace function public.apply_soul_hunt_ai_tactical_memory(
  p_ai_accounts text[],
  p_match_id text,
  p_tactical jsonb
) returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_id text;
  v_role text;
  v_char text;
  v_opponent text;
  v_counters jsonb;
  v_events jsonb;
  v_memory jsonb;
  v_chars jsonb;
  v_role_chars jsonb;
  v_char_memory jsonb;
  v_recent jsonb;
  v_matchups jsonb;
  v_matchup_memory jsonb;
  v_matchup_totals jsonb;
  v_matchup_recent jsonb;
  v_key text;
  v_value integer;
  v_processed integer := 0;
begin
  if p_ai_accounts is null or cardinality(p_ai_accounts) <> 4
     or jsonb_typeof(p_tactical) is distinct from 'array'
     or jsonb_array_length(p_tactical) <> 4 then
    raise exception 'invalid tactical roster' using errcode='22023';
  end if;

  for v_item in select value from jsonb_array_elements(p_tactical)
  loop
    v_id := v_item->>'id';
    v_role := v_item->>'role';
    v_char := v_item->>'characterId';
    v_opponent := coalesce(v_item->>'opponentId','unknown');
    v_counters := coalesce(v_item->'counters','{}'::jsonb);
    v_events := coalesce(v_item->'recentEvents','[]'::jsonb);
    if v_id is null or not (v_id=any(p_ai_accounts))
       or v_role not in ('survivor','hunter')
       or length(v_char) not between 2 and 24 or v_char ~ '[^a-z_]'
       or length(v_opponent) not between 2 and 24 or v_opponent ~ '[^a-z_]'
       or jsonb_typeof(v_counters) is distinct from 'object'
       or jsonb_typeof(v_events) is distinct from 'array' then
      raise exception 'invalid tactical participant' using errcode='22023';
    end if;

    select coalesce(behavior_memory,'{}'::jsonb) into v_memory
      from public.soul_hunt_ai_accounts where id=v_id for update;
    if not found then raise exception 'unknown AI account' using errcode='22023'; end if;

    v_chars := coalesce(v_memory->'characters','{}'::jsonb);
    v_role_chars := coalesce(v_chars->v_role,'{}'::jsonb);
    v_char_memory := coalesce(v_role_chars->v_char,'{}'::jsonb);

    foreach v_key in array array[
      'rescueAttempts','rescueSuccesses','rescueAborts','chaseSeconds','chaseDowns',
      'decodeSeconds','decodeInterruptions','decodeCompleted','healsStarted',
      'healsCompleted','stuckEvents','skillUses'
    ] loop
      if jsonb_typeof(v_counters->v_key)='number' then
        v_value := greatest(0,least(36000,floor((v_counters->>v_key)::numeric)::integer));
        v_char_memory := jsonb_set(v_char_memory,array[v_key],
          to_jsonb(least(1000000,coalesce((v_char_memory->>v_key)::integer,0)+v_value)),true);
      end if;
    end loop;

    v_recent := coalesce(v_char_memory->'recent_tactical_matches','[]'::jsonb)
      || jsonb_build_array(jsonb_build_object('match_id',p_match_id,'at',now(),'counters',v_counters));
    select coalesce(jsonb_agg(value order by ord),'[]'::jsonb) into v_recent
      from (select value,ord from jsonb_array_elements(v_recent) with ordinality as r(value,ord)
        order by ord desc limit 20) recent;
    v_char_memory := jsonb_set(v_char_memory,'{recent_tactical_matches}',v_recent,true);
    v_recent := coalesce(v_char_memory->'recent_tactical_events','[]'::jsonb) || v_events;
    select coalesce(jsonb_agg(value order by ord),'[]'::jsonb) into v_recent
      from (select value,ord from jsonb_array_elements(v_recent) with ordinality as r(value,ord)
        order by ord desc limit 40) recent;
    v_char_memory := jsonb_set(v_char_memory,'{recent_tactical_events}',v_recent,true);
    v_char_memory := jsonb_set(v_char_memory,'{tactical_updated_at}',to_jsonb(now()),true);

    v_matchups := coalesce(v_char_memory->'matchups','{}'::jsonb);
    v_matchup_memory := coalesce(v_matchups->v_opponent,'{}'::jsonb);
    v_matchup_totals := coalesce(v_matchup_memory->'totals','{}'::jsonb);
    foreach v_key in array array[
      'rescueAttempts','rescueSuccesses','rescueAborts','chaseSeconds','chaseDowns',
      'decodeSeconds','decodeInterruptions','decodeCompleted','healsStarted',
      'healsCompleted','stuckEvents','skillUses'
    ] loop
      if jsonb_typeof(v_counters->v_key)='number' then
        v_value := greatest(0,least(36000,floor((v_counters->>v_key)::numeric)::integer));
        v_matchup_totals := jsonb_set(v_matchup_totals,array[v_key],
          to_jsonb(least(1000000,coalesce((v_matchup_totals->>v_key)::integer,0)+v_value)),true);
      end if;
    end loop;
    v_matchup_recent := coalesce(v_matchup_memory->'recent','[]'::jsonb)
      || jsonb_build_array(jsonb_build_object('match_id',p_match_id,'at',now(),'counters',v_counters));
    select coalesce(jsonb_agg(value order by ord),'[]'::jsonb) into v_matchup_recent
      from (select value,ord from jsonb_array_elements(v_matchup_recent) with ordinality as r(value,ord)
        order by ord desc limit 20) recent;
    v_matchup_memory := jsonb_set(v_matchup_memory,'{totals}',v_matchup_totals,true);
    v_matchup_memory := jsonb_set(v_matchup_memory,'{recent}',v_matchup_recent,true);
    v_matchup_memory := jsonb_set(v_matchup_memory,'{last_match_id}',to_jsonb(p_match_id),true);
    v_matchup_memory := jsonb_set(v_matchup_memory,'{updated_at}',to_jsonb(now()),true);
    v_matchups := jsonb_set(v_matchups,array[v_opponent],v_matchup_memory,true);
    v_char_memory := jsonb_set(v_char_memory,'{matchups}',v_matchups,true);

    v_role_chars := jsonb_set(v_role_chars,array[v_char],v_char_memory,true);
    v_chars := jsonb_set(v_chars,array[v_role],v_role_chars,true);
    v_memory := jsonb_set(v_memory,'{characters}',v_chars,true);
    update public.soul_hunt_ai_accounts set behavior_memory=v_memory where id=v_id;
    v_processed := v_processed+1;
  end loop;
  return v_processed;
end;
$$;
revoke all on function public.apply_soul_hunt_ai_tactical_memory(text[],text,jsonb) from public, anon, authenticated;
grant execute on function public.apply_soul_hunt_ai_tactical_memory(text[],text,jsonb) to service_role;

create or replace function private.apply_ai_tactical_report_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tactical jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p->>'id','role',p->>'role','characterId',p->>'characterId','opponentId',p->>'opponentId',
    'counters',coalesce(p->'tactical'->'counters','{}'::jsonb),
    'recentEvents',coalesce(p->'tactical'->'recentEvents','[]'::jsonb)
  )),'[]'::jsonb)
  into v_tactical
  from jsonb_array_elements(coalesce(new.report->'participants','[]'::jsonb)) as item(p);
  if jsonb_array_length(v_tactical)=4 then
    perform public.apply_soul_hunt_ai_tactical_memory(new.ai_accounts,new.match_id,v_tactical);
  end if;
  return new;
end;
$$;
drop trigger if exists soul_hunt_ai_tactical_report_after_insert on public.soul_hunt_ai_player_match_reports;
create trigger soul_hunt_ai_tactical_report_after_insert
after insert on public.soul_hunt_ai_player_match_reports
for each row execute function private.apply_ai_tactical_report_after_insert();
