-- Increase player activity rewards and add claimable daily/weekly missions.
alter table private.soul_hunt_clue_events
  drop constraint if exists soul_hunt_clue_events_reward_type_check,
  drop constraint if exists soul_hunt_clue_events_amount_check,
  drop constraint if exists soul_hunt_clue_events_shard_amount_check;
alter table private.soul_hunt_clue_events
  add constraint soul_hunt_clue_events_reward_type_check
    check (reward_type in ('cipher','rescue','chase','match','mission')),
  add constraint soul_hunt_clue_events_amount_check
    check (amount between 0 and 1500),
  add constraint soul_hunt_clue_events_shard_amount_check
    check (shard_amount between 0 and 2000);

create or replace function private.award_soul_hunt_clues(p_event_key text,p_reward_type text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  reward integer;
  shard_reward integer;
  result_row public.soul_hunt_player_accounts%rowtype;
  match_key text;
  day_start timestamptz := (date_trunc('day', timezone('Asia/Tokyo', now())) at time zone 'Asia/Tokyo');
  daily_type_count bigint;
  daily_total integer;
  daily_shards integer;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_event_key is null or length(p_event_key)<20 or length(p_event_key)>180 then raise exception 'invalid reward event'; end if;
  if p_reward_type not in ('cipher','rescue','chase','match') then raise exception 'invalid reward type'; end if;
  match_key := pg_catalog.split_part(p_event_key, ':', 1);
  if match_key not like uid::text || '-%' or pg_catalog.strpos(p_event_key, ':')=0 then
    raise exception 'invalid reward owner or match key';
  end if;
  reward := case p_reward_type when 'cipher' then 80 when 'rescue' then 100 when 'chase' then 40 else 150 end;
  shard_reward := case p_reward_type when 'cipher' then 35 when 'rescue' then 60 when 'chase' then 25 else 100 end;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text || ':cosmetic-rewards:' || day_start::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text || ':match:' || match_key, 0));
  if exists(select 1 from private.soul_hunt_clue_events e where e.user_id=uid and e.event_key=p_event_key) then
    select * into result_row from public.soul_hunt_player_accounts a where a.user_id=uid;
    select coalesce(sum(e.amount),0),coalesce(sum(e.shard_amount),0) into daily_total,daily_shards
      from private.soul_hunt_clue_events e where e.user_id=uid and e.created_at>=day_start;
    return jsonb_build_object('clue_fragments',result_row.clue_fragments,'shards',result_row.shards,
      'daily_clue_earned',daily_total,'daily_clue_limit',5000,'daily_shards_earned',daily_shards,'daily_shards_limit',6000);
  end if;
  select count(*) into daily_type_count from private.soul_hunt_clue_events e
    where e.user_id=uid and e.reward_type=p_reward_type and e.created_at>=day_start;
  if (p_reward_type='cipher' and daily_type_count>=50)
     or (p_reward_type='rescue' and daily_type_count>=30)
     or (p_reward_type='chase' and daily_type_count>=100)
     or (p_reward_type='match' and daily_type_count>=10) then
    raise exception 'daily activity reward limit reached';
  end if;
  if p_reward_type='match' and exists(
    select 1 from private.soul_hunt_clue_events e where e.user_id=uid and e.reward_type='match'
      and pg_catalog.split_part(e.event_key,':',1)=match_key
  ) then
    select * into result_row from public.soul_hunt_player_accounts a where a.user_id=uid;
    select coalesce(sum(e.amount),0),coalesce(sum(e.shard_amount),0) into daily_total,daily_shards
      from private.soul_hunt_clue_events e where e.user_id=uid and e.created_at>=day_start;
    return jsonb_build_object('clue_fragments',result_row.clue_fragments,'shards',result_row.shards,
      'daily_clue_earned',daily_total,'daily_clue_limit',5000,'daily_shards_earned',daily_shards,'daily_shards_limit',6000);
  end if;
  select coalesce(sum(e.amount),0),coalesce(sum(e.shard_amount),0) into daily_total,daily_shards
    from private.soul_hunt_clue_events e where e.user_id=uid and e.created_at>=day_start;
  reward := least(reward,greatest(0,5000-daily_total));
  shard_reward := least(shard_reward,greatest(0,6000-daily_shards));
  if reward<=0 and shard_reward<=0 then raise exception 'daily reward cap reached'; end if;
  insert into private.soul_hunt_clue_events(user_id,event_key,reward_type,amount,shard_amount)
    values(uid,p_event_key,p_reward_type,reward,shard_reward) on conflict(user_id,event_key) do nothing;
  update public.soul_hunt_player_accounts
    set clue_fragments=clue_fragments+reward, shards=shards+shard_reward,
        shard_total_earned=shard_total_earned+shard_reward, updated_at=now()
    where user_id=uid returning * into result_row;
  if result_row.user_id is null then raise exception 'player account not initialized'; end if;
  select coalesce(sum(e.amount),0),coalesce(sum(e.shard_amount),0) into daily_total,daily_shards
    from private.soul_hunt_clue_events e where e.user_id=uid and e.created_at>=day_start;
  return jsonb_build_object('clue_fragments',result_row.clue_fragments,'shards',result_row.shards,
    'daily_clue_earned',daily_total,'daily_clue_limit',5000,'daily_shards_earned',daily_shards,'daily_shards_limit',6000);
end;
$$;

create or replace function private.get_soul_hunt_cosmetics_state()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  a public.soul_hunt_player_accounts%rowtype;
  catalog jsonb;
  daily_clues integer;
  daily_shards integer;
  day_start timestamptz := (date_trunc('day', timezone('Asia/Tokyo', now())) at time zone 'Asia/Tokyo');
begin
  if uid is null then raise exception 'authentication required'; end if;
  select * into a from public.soul_hunt_player_accounts where user_id=uid;
  if a.user_id is null then raise exception 'player account not initialized'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'slot',c.slot,'character_id',c.character_id,
    'name',c.name,'icon',c.icon,'price_shards',c.price_shards,'style',c.style,'is_default',c.is_default)
    order by c.slot,c.price_shards,c.name),'[]'::jsonb) into catalog
    from private.soul_hunt_cosmetic_catalog c;
  select coalesce(sum(e.amount),0),coalesce(sum(e.shard_amount),0) into daily_clues,daily_shards
    from private.soul_hunt_clue_events e where e.user_id=uid and e.created_at>=day_start;
  return jsonb_build_object('clue_fragments',a.clue_fragments,'shards',a.shards,
    'owned_survivor_characters',to_jsonb(a.owned_survivor_characters),
    'owned_hunter_characters',to_jsonb(a.owned_hunter_characters),
    'equipped_survivor_character',a.equipped_survivor_character,
    'equipped_hunter_character',a.equipped_hunter_character,
    'owned_cosmetics',a.owned_cosmetics,'equipped_cosmetics',a.equipped_cosmetics,
    'catalog',catalog,'daily_clue_earned',daily_clues,'daily_clue_limit',5000,
    'daily_shards_earned',daily_shards,'daily_shards_limit',6000);
end;
$$;

create or replace function private.get_soul_hunt_mission_state()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  day_start timestamptz := (date_trunc('day', timezone('Asia/Tokyo', now())) at time zone 'Asia/Tokyo');
  week_start timestamptz := ((date_trunc('week', timezone('Asia/Tokyo', now()))) at time zone 'Asia/Tokyo');
  daily_clues integer;
  daily_shards integer;
  daily jsonb;
  weekly jsonb;
begin
  if uid is null then raise exception 'authentication required'; end if;
  select coalesce(sum(amount),0),coalesce(sum(shard_amount),0) into daily_clues,daily_shards
    from private.soul_hunt_clue_events where user_id=uid and created_at>=day_start;
  with defs(id,label,activity,target,clues,shards) as (values
    ('daily_decode_5','暗号機を5回解読','cipher',5,300,300),
    ('daily_rescue_2','救助を2回成功','rescue',2,250,400),
    ('daily_chase_10','チェイス報酬を10回獲得','chase',10,200,300),
    ('daily_matches_3','試合を3回完了','match',3,300,400)
  ), counts as (
    select d.*, (select count(*) from private.soul_hunt_clue_events e
      where e.user_id=uid and e.reward_type=d.activity and e.created_at>=day_start) as progress,
      exists(select 1 from private.soul_hunt_clue_events e where e.user_id=uid
        and e.event_key='mission:daily:'||to_char(day_start at time zone 'Asia/Tokyo','YYYY-MM-DD')||':'||d.id) as claimed
    from defs d
  )
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'label',label,'progress',least(progress,target),
    'target',target,'clues',clues,'shards',shards,'claimed',claimed) order by id),'[]'::jsonb)
    into daily from counts;
  with defs(id,label,activity,target,clues,shards) as (values
    ('weekly_decode_25','暗号機を25回解読','cipher',25,700,900),
    ('weekly_rescue_10','救助を10回成功','rescue',10,600,1000),
    ('weekly_chase_50','チェイス報酬を50回獲得','chase',50,600,900),
    ('weekly_matches_12','試合を12回完了','match',12,900,1200)
  ), counts as (
    select d.*, (select count(*) from private.soul_hunt_clue_events e
      where e.user_id=uid and e.reward_type=d.activity and e.created_at>=week_start) as progress,
      exists(select 1 from private.soul_hunt_clue_events e where e.user_id=uid
        and e.event_key='mission:weekly:'||to_char(week_start at time zone 'Asia/Tokyo','YYYY-MM-DD')||':'||d.id) as claimed
    from defs d
  )
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'label',label,'progress',least(progress,target),
    'target',target,'clues',clues,'shards',shards,'claimed',claimed) order by id),'[]'::jsonb)
    into weekly from counts;
  return jsonb_build_object('daily',daily,'weekly',weekly,'daily_clue_earned',daily_clues,
    'daily_clue_limit',5000,'daily_shards_earned',daily_shards,'daily_shards_limit',6000);
end;
$$;

create or replace function private.claim_soul_hunt_mission(p_mission_id text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  scope text;
  activity text;
  target_count integer;
  clue_reward integer;
  shard_reward integer;
  period_start timestamptz;
  period_key text;
  progress_count integer;
  claim_event_key text;
  day_start timestamptz := (date_trunc('day', timezone('Asia/Tokyo', now())) at time zone 'Asia/Tokyo');
  week_start timestamptz := (date_trunc('week', timezone('Asia/Tokyo', now())) at time zone 'Asia/Tokyo');
  daily_clues integer;
  daily_shards integer;
  a public.soul_hunt_player_accounts%rowtype;
begin
  if uid is null then raise exception 'authentication required'; end if;
  case p_mission_id
    when 'daily_decode_5' then scope:='daily';activity:='cipher';target_count:=5;clue_reward:=300;shard_reward:=300;period_start:=day_start;
    when 'daily_rescue_2' then scope:='daily';activity:='rescue';target_count:=2;clue_reward:=250;shard_reward:=400;period_start:=day_start;
    when 'daily_chase_10' then scope:='daily';activity:='chase';target_count:=10;clue_reward:=200;shard_reward:=300;period_start:=day_start;
    when 'daily_matches_3' then scope:='daily';activity:='match';target_count:=3;clue_reward:=300;shard_reward:=400;period_start:=day_start;
    when 'weekly_decode_25' then scope:='weekly';activity:='cipher';target_count:=25;clue_reward:=700;shard_reward:=900;period_start:=week_start;
    when 'weekly_rescue_10' then scope:='weekly';activity:='rescue';target_count:=10;clue_reward:=600;shard_reward:=1000;period_start:=week_start;
    when 'weekly_chase_50' then scope:='weekly';activity:='chase';target_count:=50;clue_reward:=600;shard_reward:=900;period_start:=week_start;
    when 'weekly_matches_12' then scope:='weekly';activity:='match';target_count:=12;clue_reward:=900;shard_reward:=1200;period_start:=week_start;
    else raise exception 'unknown mission';
  end case;
  period_key:=to_char(period_start at time zone 'Asia/Tokyo','YYYY-MM-DD');
  claim_event_key:='mission:'||scope||':'||period_key||':'||p_mission_id;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text||':mission:'||scope||':'||period_key,0));
  if exists(select 1 from private.soul_hunt_clue_events e where e.user_id=uid and e.event_key=claim_event_key) then
    raise exception 'mission already claimed';
  end if;
  select count(*) into progress_count from private.soul_hunt_clue_events
    where user_id=uid and reward_type=activity and created_at>=period_start;
  if progress_count<target_count then raise exception 'mission not completed'; end if;
  select coalesce(sum(amount),0),coalesce(sum(shard_amount),0) into daily_clues,daily_shards
    from private.soul_hunt_clue_events where user_id=uid and created_at>=day_start;
  clue_reward:=least(clue_reward,greatest(0,5000-daily_clues));
  shard_reward:=least(shard_reward,greatest(0,6000-daily_shards));
  if clue_reward=0 and shard_reward=0 then raise exception 'daily reward cap reached'; end if;
  insert into private.soul_hunt_clue_events(user_id,event_key,reward_type,amount,shard_amount)
    values(uid,claim_event_key,'mission',clue_reward,shard_reward);
  update public.soul_hunt_player_accounts set clue_fragments=clue_fragments+clue_reward,
    shards=shards+shard_reward,shard_total_earned=shard_total_earned+shard_reward,updated_at=now()
    where user_id=uid returning * into a;
  return jsonb_build_object('mission_id',p_mission_id,'clues_awarded',clue_reward,'shards_awarded',shard_reward,
    'clue_fragments',a.clue_fragments,'shards',a.shards);
end;
$$;

revoke all on function private.get_soul_hunt_mission_state() from public,anon;
revoke all on function private.claim_soul_hunt_mission(text) from public,anon;
grant execute on function private.get_soul_hunt_mission_state() to authenticated;
grant execute on function private.claim_soul_hunt_mission(text) to authenticated;

create or replace function public.get_soul_hunt_mission_state()
returns jsonb language sql security invoker set search_path = ''
as $$ select private.get_soul_hunt_mission_state(); $$;
create or replace function public.claim_soul_hunt_mission(p_mission_id text)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.claim_soul_hunt_mission(p_mission_id); $$;
revoke all on function public.get_soul_hunt_mission_state() from public,anon;
revoke all on function public.claim_soul_hunt_mission(text) from public,anon;
grant execute on function public.get_soul_hunt_mission_state() to authenticated;
grant execute on function public.claim_soul_hunt_mission(text) to authenticated;
