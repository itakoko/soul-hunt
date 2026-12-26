-- Correct the mission claim existence check before deploying the UI.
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

