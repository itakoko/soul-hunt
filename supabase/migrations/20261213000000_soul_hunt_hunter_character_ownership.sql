-- Idora hunter ownership and clue purchase, additive to the existing player account.
alter table public.soul_hunt_player_accounts
  add column if not exists owned_hunter_characters text[] not null
    default array['flab','ivy']::text[],
  add column if not exists equipped_hunter_character text not null
    default 'flab';

alter table public.soul_hunt_player_accounts
  drop constraint if exists soul_hunt_player_accounts_owned_hunter_characters_check,
  add constraint soul_hunt_player_accounts_owned_hunter_characters_check
    check (owned_hunter_characters <@ array['flab','ivy','idora']::text[]),
  drop constraint if exists soul_hunt_player_accounts_equipped_hunter_character_check,
  add constraint soul_hunt_player_accounts_equipped_hunter_character_check
    check (
      equipped_hunter_character = any(owned_hunter_characters)
      and equipped_hunter_character = any(array['flab','ivy','idora']::text[])
    );

create or replace function private.buy_soul_hunt_hunter_character(p_character_id text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  uid uuid := auth.uid();
  result_row public.soul_hunt_player_accounts%rowtype;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_character_id <> 'idora' then raise exception 'invalid hunter character'; end if;

  update public.soul_hunt_player_accounts
  set clue_fragments = clue_fragments - 4508,
      owned_hunter_characters = array_append(owned_hunter_characters, p_character_id),
      equipped_hunter_character = p_character_id,
      updated_at = now()
  where user_id = uid
    and clue_fragments >= 4508
    and not (p_character_id = any(owned_hunter_characters))
  returning * into result_row;

  if not found then
    if exists (
      select 1 from public.soul_hunt_player_accounts
      where user_id = uid and p_character_id = any(owned_hunter_characters)
    ) then raise exception 'character already owned'; end if;
    raise exception 'not enough clue fragments';
  end if;

  return jsonb_build_object(
    'clue_fragments', result_row.clue_fragments,
    'owned_hunter_characters', to_jsonb(result_row.owned_hunter_characters),
    'equipped_hunter_character', result_row.equipped_hunter_character
  );
end;
$function$;

create or replace function private.equip_soul_hunt_hunter_character(p_character_id text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  uid uuid := auth.uid();
  result_row public.soul_hunt_player_accounts%rowtype;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_character_id not in ('flab','ivy','idora') then
    raise exception 'invalid hunter character';
  end if;

  update public.soul_hunt_player_accounts
  set equipped_hunter_character = p_character_id,
      updated_at = now()
  where user_id = uid
    and p_character_id = any(owned_hunter_characters)
  returning * into result_row;

  if not found then
    if not exists(select 1 from public.soul_hunt_player_accounts where user_id=uid) then
      raise exception 'player account not initialized';
    end if;
    raise exception 'character not owned';
  end if;

  return jsonb_build_object(
    'clue_fragments', result_row.clue_fragments,
    'owned_hunter_characters', to_jsonb(result_row.owned_hunter_characters),
    'equipped_hunter_character', result_row.equipped_hunter_character
  );
end;
$function$;

create or replace function public.buy_soul_hunt_hunter_character(p_character_id text)
returns jsonb
language sql
set search_path to ''
as $function$
  select private.buy_soul_hunt_hunter_character(p_character_id);
$function$;

create or replace function public.equip_soul_hunt_hunter_character(p_character_id text)
returns jsonb
language sql
set search_path to ''
as $function$
  select private.equip_soul_hunt_hunter_character(p_character_id);
$function$;

revoke all on function private.buy_soul_hunt_hunter_character(text) from public, anon;
revoke all on function private.equip_soul_hunt_hunter_character(text) from public, anon;
revoke all on function public.buy_soul_hunt_hunter_character(text) from public, anon;
revoke all on function public.equip_soul_hunt_hunter_character(text) from public, anon;
grant execute on function private.buy_soul_hunt_hunter_character(text) to authenticated;
grant execute on function private.equip_soul_hunt_hunter_character(text) to authenticated;
grant execute on function public.buy_soul_hunt_hunter_character(text) to authenticated;
grant execute on function public.equip_soul_hunt_hunter_character(text) to authenticated;
