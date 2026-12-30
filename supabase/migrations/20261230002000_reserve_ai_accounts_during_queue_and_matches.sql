-- Never allocate a bot that is already queued, in a party, or in an active match.
-- Prefer AI accounts whose main role matches the simulated role.
create or replace function sh_private.sh_match_queue_fill_ai_if_ready(p_user uuid)
returns uuid
language plpgsql security definer set search_path='' as $$
declare
  req public.sh_match_queue_groups%rowtype;
  hunter_group uuid; hunter_user uuid; host_user uuid;
  survivor_ids uuid[]:=array[]::uuid[];
  survivor_ai_ids text[]:=array[]::text[];
  bot_survivor_ids text[]:=array[]::text[];
  selected_groups uuid[]:=array[]::uuid[];
  party_ids uuid[]:=array[]::uuid[];
  survivor_count integer:=0; needed integer:=0; room_id uuid;
  slot_no integer:=0; member_id uuid; ai_id text; bot_hunter_id text; grp record;
begin
  if p_user is null then return null; end if;
  perform pg_advisory_xact_lock(hashtext('soul-hunt-multiplayer-matchmaker'));
  select qg.* into req
    from public.sh_match_queue_users qu
    join public.sh_match_queue_groups qg on qg.id=qu.group_id
    where qu.user_id=p_user;
  if not found or req.created_at>now()-interval '12 seconds' then return null; end if;

  select id into hunter_group
    from public.sh_match_queue_groups
    where team='hunter' and member_count=1
    order by created_at,id limit 1 for update skip locked;

  for grp in
    select id,leader_id,member_ids,member_count,ai_member_ids,party_id,created_at
    from public.sh_match_queue_groups where team='survivor'
    order by created_at,id for update skip locked
  loop
    if survivor_count+grp.member_count+cardinality(grp.ai_member_ids)<=4 then
      survivor_ids:=survivor_ids||grp.member_ids;
      survivor_ai_ids:=survivor_ai_ids||grp.ai_member_ids;
      survivor_count:=survivor_count+grp.member_count+cardinality(grp.ai_member_ids);
      selected_groups:=array_append(selected_groups,grp.id);
      if survivor_count=4 then exit; end if;
    end if;
  end loop;

  needed:=4-survivor_count;
  if needed>0 then
    select coalesce(array_agg(id),array[]::text[]) into bot_survivor_ids
    from (
      select a.id
      from public.soul_hunt_ai_accounts a
      where not (a.id=any(survivor_ai_ids))
        and not exists(select 1 from public.sh_party_ai_members pm where pm.ai_account_id=a.id)
        and not exists(select 1 from public.sh_match_queue_groups qg where a.id=any(qg.ai_member_ids))
        and not exists(select 1 from public.sh_match_ai_members am
          join public.sh_match_rooms mr on mr.id=am.room_id
          where am.ai_account_id=a.id and mr.status in('picking','loading','playing'))
      order by case a.main_role when 'survivor' then 0 when 'flex' then 1 else 2 end,
        coalesce(nullif(a.role_preference->>'survivor','')::numeric,.5) desc,random()
      limit needed
    ) candidates;
    if cardinality(bot_survivor_ids)<>needed then
      raise exception 'AIサバイバーの参加枠を確保できません';
    end if;
    survivor_count:=survivor_count+cardinality(bot_survivor_ids);
  end if;

  if hunter_group is null then
    select a.id into bot_hunter_id
    from public.soul_hunt_ai_accounts a
    where not (a.id=any(survivor_ai_ids||bot_survivor_ids))
      and not exists(select 1 from public.sh_party_ai_members pm where pm.ai_account_id=a.id)
      and not exists(select 1 from public.sh_match_queue_groups qg where a.id=any(qg.ai_member_ids))
      and not exists(select 1 from public.sh_match_ai_members am
        join public.sh_match_rooms mr on mr.id=am.room_id
        where am.ai_account_id=a.id and mr.status in('picking','loading','playing'))
    order by case a.main_role when 'hunter' then 0 when 'flex' then 1 else 2 end,
      coalesce(nullif(a.role_preference->>'hunter','')::numeric,.5) desc,random()
    limit 1;
    if bot_hunter_id is null then raise exception 'AIハンターを確保できません'; end if;
  else
    select leader_id into hunter_user from public.sh_match_queue_groups where id=hunter_group;
  end if;

  if survivor_count<>4 then return null; end if;
  if hunter_group is not null then host_user:=hunter_user;
  else
    select qg.leader_id into host_user from public.sh_match_queue_groups qg
    where qg.id=any(selected_groups) order by qg.created_at,qg.id limit 1;
  end if;
  if host_user is null then return null; end if;

  select coalesce(array_agg(party_id) filter(where party_id is not null),array[]::uuid[])
    into party_ids from public.sh_match_queue_groups where id=any(selected_groups);

  insert into public.sh_match_rooms(host_id,status,snapshot)
  values(host_user,'picking',jsonb_build_object(
    'mode','multiplayer','phase','character_pick','duplicate_characters_allowed',true,
    'caravan',false,'spawn_selection',false,'sync_protocol',5,'ai_fill',true,
    'survivor_pick_seconds',40,'hunter_pick_seconds',55,
    'survivor_pick_deadline',now()+interval '40 seconds',
    'hunter_pick_deadline',now()+interval '55 seconds'
  )) returning id into room_id;

  if hunter_group is not null then
    insert into public.sh_match_members(room_id,user_id,team,slot,character_id,persona)
    values(room_id,hunter_user,'hunter',1,null,'{}'::jsonb);
  else
    perform sh_private.sh_create_ai_match_member(room_id,bot_hunter_id,'hunter',1,array[]::text[]);
  end if;

  slot_no:=0;
  foreach member_id in array survivor_ids loop
    slot_no:=slot_no+1;
    insert into public.sh_match_members(room_id,user_id,team,slot,character_id,persona)
    values(room_id,member_id,'survivor',slot_no,null,'{}'::jsonb);
  end loop;
  foreach ai_id in array survivor_ai_ids||bot_survivor_ids loop
    slot_no:=slot_no+1;
    perform sh_private.sh_create_ai_match_member(room_id,ai_id,'survivor',slot_no,array[]::text[]);
  end loop;

  if cardinality(party_ids)>0 then
    update public.sh_parties set status='open',updated_at=now() where id=any(party_ids);
    update public.sh_party_members set ready=false where party_id=any(party_ids);
  end if;
  delete from public.sh_match_queue_groups
    where (hunter_group is not null and id=hunter_group) or id=any(selected_groups);
  return room_id;
end
$$;
revoke all on function sh_private.sh_match_queue_fill_ai_if_ready(uuid) from public,anon,authenticated;
