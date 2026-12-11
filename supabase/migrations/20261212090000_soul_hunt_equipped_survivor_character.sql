alter table public.soul_hunt_player_accounts
  add column if not exists equipped_survivor_character text not null default 'itako'
  check (equipped_survivor_character in ('itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense'));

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
  if p_character_id not in ('itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense') then
    raise exception 'invalid survivor character';
  end if;
  update public.soul_hunt_player_accounts
  set equipped_survivor_character = p_character_id,
      updated_at = now()
  where user_id = uid
    and (
      p_character_id in ('itako','gambler','doctor','mercenary')
      or p_character_id = any(owned_survivor_characters)
    )
  returning * into result_row;
  if not found then
    if not exists(select 1 from public.soul_hunt_player_accounts where user_id=uid) then
      raise exception 'player account not initialized';
    end if;
    raise exception 'character not owned';
  end if;
  return jsonb_build_object(
    'equipped_survivor_character', result_row.equipped_survivor_character,
    'clue_fragments', result_row.clue_fragments,
    'owned_survivor_characters', to_jsonb(result_row.owned_survivor_characters)
  );
end;
$$;
revoke all on function private.equip_soul_hunt_survivor_character(text) from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.equip_soul_hunt_survivor_character(text) to authenticated;

create or replace function public.equip_soul_hunt_survivor_character(p_character_id text)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.equip_soul_hunt_survivor_character(p_character_id);
$$;
revoke all on function public.equip_soul_hunt_survivor_character(text) from public, anon;
grant execute on function public.equip_soul_hunt_survivor_character(text) to authenticated;
