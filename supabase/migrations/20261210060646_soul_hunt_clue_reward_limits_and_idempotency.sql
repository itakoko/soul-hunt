
create unique index if not exists soul_hunt_clue_one_match_reward
on private.soul_hunt_clue_events(user_id, (split_part(event_key, ':', 1)))
where reward_type = 'match';

create or replace function private.award_soul_hunt_clues(p_event_key text,p_reward_type text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  reward integer;
  result_row public.soul_hunt_player_accounts%rowtype;
  match_key text;
  daily_count bigint;
  match_count bigint;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_event_key is null or length(p_event_key)<20 or length(p_event_key)>180 then raise exception 'invalid reward event'; end if;
  if p_reward_type not in ('cipher','match') then raise exception 'invalid reward type'; end if;
  match_key := pg_catalog.split_part(p_event_key, ':', 1);
  if match_key not like uid::text || '-%' or pg_catalog.strpos(p_event_key, ':')=0 then
    raise exception 'invalid reward owner or match key';
  end if;
  reward := case when p_reward_type='cipher' then 20 else 50 end;

  -- A retry of the same event is idempotent and never credits twice.
  if exists(select 1 from private.soul_hunt_clue_events e where e.user_id=uid and e.event_key=p_event_key) then
    select * into result_row from public.soul_hunt_player_accounts a where a.user_id=uid;
    if result_row.user_id is null then raise exception 'player account not initialized'; end if;
    return jsonb_build_object('clue_fragments',result_row.clue_fragments,'owned_survivor_characters',to_jsonb(result_row.owned_survivor_characters));
  end if;

  -- Serialize per-player daily and per-match awards before enforcing caps.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text || ':daily:' || current_date::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text || ':match:' || match_key, 0));

  if p_reward_type='cipher' then
    select count(*) into daily_count from private.soul_hunt_clue_events e
    where e.user_id=uid and e.reward_type='cipher' and e.created_at>=date_trunc('day',now());
    select count(*) into match_count from private.soul_hunt_clue_events e
    where e.user_id=uid and e.reward_type='cipher' and pg_catalog.split_part(e.event_key,':',1)=match_key;
    if daily_count>=25 then raise exception 'daily cipher clue limit reached'; end if;
    if match_count>=5 then raise exception 'match cipher clue limit reached'; end if;
  else
    if exists(select 1 from private.soul_hunt_clue_events e where e.user_id=uid and e.reward_type='match' and pg_catalog.split_part(e.event_key,':',1)=match_key) then
      select * into result_row from public.soul_hunt_player_accounts a where a.user_id=uid;
      if result_row.user_id is null then raise exception 'player account not initialized'; end if;
      return jsonb_build_object('clue_fragments',result_row.clue_fragments,'owned_survivor_characters',to_jsonb(result_row.owned_survivor_characters));
    end if;
    select count(*) into daily_count from private.soul_hunt_clue_events e
    where e.user_id=uid and e.reward_type='match' and e.created_at>=date_trunc('day',now());
    if daily_count>=5 then raise exception 'daily match clue limit reached'; end if;
  end if;

  insert into private.soul_hunt_clue_events(user_id,event_key,reward_type,amount)
  values(uid,p_event_key,p_reward_type,reward)
  on conflict(user_id,event_key) do nothing;

  update public.soul_hunt_player_accounts
  set clue_fragments=clue_fragments+reward,updated_at=now()
  where user_id=uid
  returning * into result_row;

  if result_row.user_id is null then raise exception 'player account not initialized'; end if;
  return jsonb_build_object('clue_fragments',result_row.clue_fragments,'owned_survivor_characters',to_jsonb(result_row.owned_survivor_characters));
end;
$$;
