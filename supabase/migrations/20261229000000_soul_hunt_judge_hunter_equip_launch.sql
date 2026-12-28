-- Add Judge to the production hunter ownership, equip, and purchase allowlists.
alter table public.soul_hunt_player_accounts
  drop constraint if exists soul_hunt_player_accounts_equipped_hunter_character_check;

alter table public.soul_hunt_player_accounts
  add constraint soul_hunt_player_accounts_equipped_hunter_character_check
  check (
    equipped_hunter_character = any(owned_hunter_characters)
    and equipped_hunter_character = any(array['flab','ivy','idora','marie','nurse','judge']::text[])
  );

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
  if p_character_id not in ('flab','ivy','idora','marie','nurse','judge') then
    raise exception 'invalid hunter character';
  end if;

  update public.soul_hunt_player_accounts
  set equipped_hunter_character = p_character_id, updated_at = now()
  where user_id = uid and p_character_id = any(owned_hunter_characters)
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
  if p_character_id not in ('idora','marie','nurse','judge') then
    raise exception 'invalid hunter character';
  end if;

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
    if exists(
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
