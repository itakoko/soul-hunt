-- Register Knight (Night) as a purchasable/equippable survivor and ticket reward.
-- This migration is intentionally committed with the test-server code; it must only
-- be applied to the database after the test/production Supabase target is confirmed.
alter table public.soul_hunt_player_accounts
  drop constraint if exists soul_hunt_player_accounts_equipped_survivor_character_check;
alter table public.soul_hunt_player_accounts
  add constraint soul_hunt_player_accounts_equipped_survivor_character_check
  check (equipped_survivor_character = any (array[
    'itako'::text, 'gambler'::text, 'doctor'::text, 'mercenary'::text,
    'traveler'::text, 'helper'::text, 'magician'::text, 'collector'::text,
    'offense'::text, 'farmer'::text, 'dopagagi'::text, 'knight'::text
  ]));

create or replace function private.buy_soul_hunt_survivor_character(p_character_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  result_row public.soul_hunt_player_accounts%rowtype;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_character_id not in ('traveler','helper','magician','collector','offense','farmer','dopagagi','knight') then
    raise exception 'invalid survivor character';
  end if;
  update public.soul_hunt_player_accounts
  set clue_fragments = clue_fragments - 3508,
      owned_survivor_characters = array_append(owned_survivor_characters, p_character_id),
      updated_at = now()
  where user_id = uid
    and clue_fragments >= 3508
    and not (p_character_id = any(owned_survivor_characters))
  returning * into result_row;
  if not found then
    if exists(select 1 from public.soul_hunt_player_accounts where user_id=uid and p_character_id=any(owned_survivor_characters)) then
      raise exception 'character already owned';
    end if;
    raise exception 'not enough clue fragments';
  end if;
  return jsonb_build_object('clue_fragments',result_row.clue_fragments,'owned_survivor_characters',to_jsonb(result_row.owned_survivor_characters));
end;
$$;
revoke all on function private.buy_soul_hunt_survivor_character(text) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.buy_soul_hunt_survivor_character(text) to authenticated;

create or replace function private.equip_soul_hunt_survivor_character(p_character_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  result_row public.soul_hunt_player_accounts%rowtype;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_character_id not in ('itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight') then
    raise exception 'invalid survivor character';
  end if;
  update public.soul_hunt_player_accounts
  set equipped_survivor_character = p_character_id,
      updated_at = now()
  where user_id = uid
    and (p_character_id in ('itako','gambler','doctor','mercenary') or p_character_id = any(owned_survivor_characters))
  returning * into result_row;
  if not found then
    if not exists(select 1 from public.soul_hunt_player_accounts where user_id=uid) then
      raise exception 'player account not initialized';
    end if;
    raise exception 'character not owned';
  end if;
  return jsonb_build_object('equipped_survivor_character',result_row.equipped_survivor_character,
    'clue_fragments',result_row.clue_fragments,
    'owned_survivor_characters',to_jsonb(result_row.owned_survivor_characters));
end;
$$;
revoke all on function private.equip_soul_hunt_survivor_character(text) from public, anon, authenticated;
grant execute on function private.equip_soul_hunt_survivor_character(text) to authenticated;
create or replace function public.equip_soul_hunt_survivor_character(p_character_id text)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.equip_soul_hunt_survivor_character(p_character_id); $$;
revoke all on function public.equip_soul_hunt_survivor_character(text) from public, anon;
grant execute on function public.equip_soul_hunt_survivor_character(text) to authenticated;

create or replace function private.redeem_soul_hunt_character_unlock_ticket(p_character_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  account_row public.soul_hunt_player_accounts%rowtype;
  survivor_ids constant text[] := array['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight'];
  hunter_ids constant text[] := array['flab','ivy','idora','marie','nurse'];
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_character_id is null or not (p_character_id = any(survivor_ids) or p_character_id = any(hunter_ids)) then
    raise exception 'character is not implemented';
  end if;
  select * into account_row from public.soul_hunt_player_accounts where user_id=uid for update;
  if not found then raise exception 'player account not initialized'; end if;
  if account_row.character_unlock_tickets < 1 then raise exception 'no character unlock ticket'; end if;
  if p_character_id = any(survivor_ids) then
    if p_character_id = any(array['itako','gambler','doctor','mercenary']) or p_character_id = any(account_row.owned_survivor_characters) then
      raise exception 'character already owned';
    end if;
    update public.soul_hunt_player_accounts
    set character_unlock_tickets=character_unlock_tickets-1,
        owned_survivor_characters=array_append(owned_survivor_characters,p_character_id),updated_at=now()
    where user_id=uid returning * into account_row;
  else
    if p_character_id = any(account_row.owned_hunter_characters) then raise exception 'character already owned'; end if;
    update public.soul_hunt_player_accounts
    set character_unlock_tickets=character_unlock_tickets-1,
        owned_hunter_characters=array_append(owned_hunter_characters,p_character_id),updated_at=now()
    where user_id=uid returning * into account_row;
  end if;
  return jsonb_build_object('character_unlock_tickets',account_row.character_unlock_tickets,
    'owned_survivor_characters',to_jsonb(account_row.owned_survivor_characters),
    'owned_hunter_characters',to_jsonb(account_row.owned_hunter_characters),
    'equipped_survivor_character',account_row.equipped_survivor_character,
    'equipped_hunter_character',account_row.equipped_hunter_character);
end;
$$;
revoke all on function private.redeem_soul_hunt_character_unlock_ticket(text) from public, anon, authenticated;
grant execute on function private.redeem_soul_hunt_character_unlock_ticket(text) to authenticated;
create or replace function public.redeem_soul_hunt_character_unlock_ticket(p_character_id text)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.redeem_soul_hunt_character_unlock_ticket(p_character_id); $$;
revoke all on function public.redeem_soul_hunt_character_unlock_ticket(text) from public, anon;
grant execute on function public.redeem_soul_hunt_character_unlock_ticket(text) to authenticated;

-- AI character distribution and purchases are handled by ai-accounts.js.
-- Do not mass-charge persistent AI accounts in a schema migration.
