-- Production release of Prisoner survivor ownership, wardrobe catalog and default outfit.
-- Character purchase remains 3,508 clue fragments; no existing account is granted the character.
insert into private.soul_hunt_cosmetic_catalog
  (id,slot,character_id,name,icon,price_shards,style,is_default)
values
  ('default_prisoner','outfit','prisoner','囚人の初期衣装','👕',0,
   '{"color":"#c58b55","accent":"#e4c99c","motif":"circuit"}'::jsonb,true),
  ('mist_prisoner','outfit','prisoner','銅線の囚人服','⚡',120,
   '{"color":"#a66f43","accent":"#f0d39b","motif":"circuit"}'::jsonb,false)
on conflict(id) do nothing;
alter table public.soul_hunt_player_accounts
  drop constraint if exists soul_hunt_player_accounts_equipped_survivor_character_check;
alter table public.soul_hunt_player_accounts
  add constraint soul_hunt_player_accounts_equipped_survivor_character_check
  check (equipped_survivor_character = any (array[
    'itako','gambler','doctor','mercenary','traveler','helper','magician',
    'collector','offense','farmer','dopagagi','knight','prisoner'
  ]::text[]));
create or replace function private.buy_soul_hunt_survivor_character(p_character_id text)
returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := auth.uid(); result_row public.soul_hunt_player_accounts%rowtype;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_character_id not in ('traveler','helper','magician','collector','offense','farmer','dopagagi','knight','prisoner') then raise exception 'invalid survivor character'; end if;
  update public.soul_hunt_player_accounts
  set clue_fragments=clue_fragments-3508,
      owned_survivor_characters=array_append(owned_survivor_characters,p_character_id),
      owned_cosmetics=case when p_character_id='prisoner' and not (coalesce(owned_cosmetics,'[]'::jsonb) ? 'default_prisoner') then coalesce(owned_cosmetics,'[]'::jsonb)||'["default_prisoner"]'::jsonb else coalesce(owned_cosmetics,'[]'::jsonb) end,
      equipped_cosmetics=case when p_character_id='prisoner' and coalesce(equipped_cosmetics,'{}'::jsonb)->'prisoner'->>'outfit' is null then jsonb_set(coalesce(equipped_cosmetics,'{}'::jsonb),'{prisoner}','{"outfit":"default_prisoner"}'::jsonb,true) else coalesce(equipped_cosmetics,'{}'::jsonb) end,
      updated_at=now()
  where user_id=uid and clue_fragments>=3508 and not (p_character_id=any(owned_survivor_characters))
  returning * into result_row;
  if not found then
    if exists(select 1 from public.soul_hunt_player_accounts where user_id=uid and p_character_id=any(owned_survivor_characters)) then raise exception 'character already owned'; end if;
    raise exception 'not enough clue fragments';
  end if;
  return jsonb_build_object('clue_fragments',result_row.clue_fragments,'owned_survivor_characters',to_jsonb(result_row.owned_survivor_characters));
end;
$function$;
create or replace function private.equip_soul_hunt_survivor_character(p_character_id text)
returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := auth.uid(); result_row public.soul_hunt_player_accounts%rowtype;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_character_id not in ('itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight','prisoner') then raise exception 'invalid survivor character'; end if;
  update public.soul_hunt_player_accounts set equipped_survivor_character=p_character_id,updated_at=now()
  where user_id=uid and (p_character_id in ('itako','gambler','doctor','mercenary') or p_character_id=any(owned_survivor_characters))
  returning * into result_row;
  if not found then
    if not exists(select 1 from public.soul_hunt_player_accounts where user_id=uid) then raise exception 'player account not initialized'; end if;
    raise exception 'character not owned';
  end if;
  return jsonb_build_object('equipped_survivor_character',result_row.equipped_survivor_character,'clue_fragments',result_row.clue_fragments,'owned_survivor_characters',to_jsonb(result_row.owned_survivor_characters));
end;
$function$;
update public.soul_hunt_player_accounts p
set owned_cosmetics=case when coalesce(p.owned_cosmetics,'[]'::jsonb) ? 'default_prisoner' then coalesce(p.owned_cosmetics,'[]'::jsonb) else coalesce(p.owned_cosmetics,'[]'::jsonb)||'["default_prisoner"]'::jsonb end,
    equipped_cosmetics=case when p.equipped_cosmetics->'prisoner'->>'outfit' is not null then p.equipped_cosmetics else jsonb_set(coalesce(p.equipped_cosmetics,'{}'::jsonb),'{prisoner}','{"outfit":"default_prisoner"}'::jsonb,true) end
where 'prisoner'=any(coalesce(p.owned_survivor_characters,'{}'::text[]));
update public.soul_hunt_ai_accounts a
set inventory=jsonb_set(coalesce(a.inventory,'{}'::jsonb),'{outfits}',
  case when coalesce(a.inventory->'outfits','[]'::jsonb) ? 'default_prisoner' then coalesce(a.inventory->'outfits','[]'::jsonb) else coalesce(a.inventory->'outfits','[]'::jsonb)||'["default_prisoner"]'::jsonb end,true);
