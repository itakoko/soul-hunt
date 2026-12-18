-- Beginner quests and one-time all-character unlock ticket.
alter table public.soul_hunt_player_accounts
  drop constraint if exists soul_hunt_player_accounts_equipped_survivor_character_check;
alter table public.soul_hunt_player_accounts
  add column if not exists beginner_quest_progress jsonb not null default
    '{"match_finished":0,"cipher_completed":0,"rescue_completed":0,"heal_completed":0,"hunter_hit":0,"hunter_chair":0}'::jsonb,
  add column if not exists character_unlock_tickets integer not null default 0
    check (character_unlock_tickets >= 0),
  add column if not exists beginner_reward_claimed boolean not null default false;

alter table public.soul_hunt_player_accounts
  add constraint soul_hunt_player_accounts_equipped_survivor_character_check
  check (equipped_survivor_character = any (array[
    'itako'::text, 'gambler'::text, 'doctor'::text, 'mercenary'::text,
    'traveler'::text, 'helper'::text, 'magician'::text, 'collector'::text,
    'offense'::text, 'farmer'::text, 'dopagagi'::text
  ]));

create table if not exists private.soul_hunt_beginner_quest_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null,
  event_type text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id),
  check (event_type in ('match_finished','cipher_completed','rescue_completed','heal_completed','hunter_hit','hunter_chair'))
);
revoke all on private.soul_hunt_beginner_quest_events from public, anon, authenticated;

create or replace function private.record_soul_hunt_beginner_quest_event(p_event_id text, p_event_type text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  inserted_count integer;
  progress jsonb;
  target_count integer;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_event_id is null or length(p_event_id) < 8 or length(p_event_id) > 100 then
    raise exception 'invalid event id';
  end if;
  if p_event_type is null or p_event_type not in ('match_finished','cipher_completed','rescue_completed','heal_completed','hunter_hit','hunter_chair') then
    raise exception 'invalid quest event';
  end if;
  target_count := case when p_event_type = 'match_finished' then 3 else 1 end;
  insert into private.soul_hunt_beginner_quest_events(user_id,event_id,event_type)
  values(uid,p_event_id,p_event_type)
  on conflict (user_id,event_id) do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count = 1 then
    update public.soul_hunt_player_accounts
    set beginner_quest_progress =
      jsonb_set(
        coalesce(beginner_quest_progress,'{}'::jsonb),
        array[p_event_type],
        to_jsonb(least(target_count,
          coalesce((beginner_quest_progress->>p_event_type)::integer,0)+1)),
        true
      ),
      updated_at = now()
    where user_id = uid
    returning beginner_quest_progress into progress;
  else
    select beginner_quest_progress into progress
    from public.soul_hunt_player_accounts where user_id=uid;
  end if;
  if progress is null then raise exception 'player account not initialized'; end if;
  return progress;
end;
$$;
revoke all on function private.record_soul_hunt_beginner_quest_event(text,text) from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.record_soul_hunt_beginner_quest_event(text,text) to authenticated;

create or replace function public.record_soul_hunt_beginner_quest_event(p_event_id text, p_event_type text)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select private.record_soul_hunt_beginner_quest_event(p_event_id,p_event_type); $$;
revoke all on function public.record_soul_hunt_beginner_quest_event(text,text) from public, anon;
grant execute on function public.record_soul_hunt_beginner_quest_event(text,text) to authenticated;

create or replace function private.claim_soul_hunt_beginner_reward()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  account_row public.soul_hunt_player_accounts%rowtype;
  p jsonb;
begin
  if uid is null then raise exception 'authentication required'; end if;
  select * into account_row from public.soul_hunt_player_accounts
  where user_id=uid for update;
  if not found then raise exception 'player account not initialized'; end if;
  if account_row.beginner_reward_claimed then raise exception 'beginner reward already claimed'; end if;
  p := coalesce(account_row.beginner_quest_progress,'{}'::jsonb);
  if coalesce((p->>'match_finished')::integer,0)<3
    or coalesce((p->>'cipher_completed')::integer,0)<1
    or coalesce((p->>'rescue_completed')::integer,0)<1
    or coalesce((p->>'heal_completed')::integer,0)<1
    or coalesce((p->>'hunter_hit')::integer,0)<1
    or coalesce((p->>'hunter_chair')::integer,0)<1 then
    raise exception 'beginner quests incomplete';
  end if;
  update public.soul_hunt_player_accounts
  set character_unlock_tickets=character_unlock_tickets+1,
      beginner_reward_claimed=true,
      updated_at=now()
  where user_id=uid
  returning * into account_row;
  return jsonb_build_object(
    'beginner_quest_progress',account_row.beginner_quest_progress,
    'character_unlock_tickets',account_row.character_unlock_tickets,
    'beginner_reward_claimed',account_row.beginner_reward_claimed
  );
end;
$$;
revoke all on function private.claim_soul_hunt_beginner_reward() from public, anon, authenticated;
grant execute on function private.claim_soul_hunt_beginner_reward() to authenticated;

create or replace function public.claim_soul_hunt_beginner_reward()
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select private.claim_soul_hunt_beginner_reward(); $$;
revoke all on function public.claim_soul_hunt_beginner_reward() from public, anon;
grant execute on function public.claim_soul_hunt_beginner_reward() to authenticated;

create or replace function private.redeem_soul_hunt_character_unlock_ticket(p_character_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  account_row public.soul_hunt_player_accounts%rowtype;
  survivor_ids constant text[] := array['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi'];
  hunter_ids constant text[] := array['flab','ivy','idora'];
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_character_id is null or not (p_character_id = any(survivor_ids) or p_character_id = any(hunter_ids)) then
    raise exception 'character is not implemented';
  end if;
  select * into account_row from public.soul_hunt_player_accounts
  where user_id=uid for update;
  if not found then raise exception 'player account not initialized'; end if;
  if account_row.character_unlock_tickets < 1 then raise exception 'no character unlock ticket'; end if;

  if p_character_id = any(survivor_ids) then
    if p_character_id = any(array['itako','gambler','doctor','mercenary'])
      or p_character_id = any(account_row.owned_survivor_characters) then
      raise exception 'character already owned';
    end if;
    update public.soul_hunt_player_accounts
    set character_unlock_tickets=character_unlock_tickets-1,
        owned_survivor_characters=array_append(owned_survivor_characters,p_character_id),
        updated_at=now()
    where user_id=uid returning * into account_row;
  else
    if p_character_id = any(account_row.owned_hunter_characters) then
      raise exception 'character already owned';
    end if;
    update public.soul_hunt_player_accounts
    set character_unlock_tickets=character_unlock_tickets-1,
        owned_hunter_characters=array_append(owned_hunter_characters,p_character_id),
        updated_at=now()
    where user_id=uid returning * into account_row;
  end if;
  return jsonb_build_object(
    'character_unlock_tickets',account_row.character_unlock_tickets,
    'owned_survivor_characters',to_jsonb(account_row.owned_survivor_characters),
    'owned_hunter_characters',to_jsonb(account_row.owned_hunter_characters),
    'equipped_survivor_character',account_row.equipped_survivor_character,
    'equipped_hunter_character',account_row.equipped_hunter_character
  );
end;
$$;
revoke all on function private.redeem_soul_hunt_character_unlock_ticket(text) from public, anon, authenticated;
grant execute on function private.redeem_soul_hunt_character_unlock_ticket(text) to authenticated;

create or replace function public.redeem_soul_hunt_character_unlock_ticket(p_character_id text)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select private.redeem_soul_hunt_character_unlock_ticket(p_character_id); $$;
revoke all on function public.redeem_soul_hunt_character_unlock_ticket(text) from public, anon;
grant execute on function public.redeem_soul_hunt_character_unlock_ticket(text) to authenticated;
