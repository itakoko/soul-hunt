-- Add Dopagagi (Noah Short) to owned/equipped survivor support.
alter table public.soul_hunt_player_accounts
  drop constraint if exists soul_hunt_player_accounts_equipped_survivor_character_check;

alter table public.soul_hunt_player_accounts
  add constraint soul_hunt_player_accounts_equipped_survivor_character_check
  check (equipped_survivor_character in ('itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi'));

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
  if p_character_id not in ('traveler','helper','magician','collector','offense','farmer','dopagagi') then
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
  if p_character_id not in ('itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi') then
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

-- Let AI accounts buy Dopagagi from their existing clue balance without
-- replacing any other inventory. New match-stat updates retry the purchase.
do $$
declare
  account_row record;
  chars jsonb;
begin
  for account_row in select * from public.soul_hunt_ai_accounts order by id for update loop
    chars := coalesce(account_row.inventory #> '{characters,survivor}', '[]'::jsonb);
    if jsonb_typeof(chars) <> 'array' then chars := '[]'::jsonb; end if;
    if not (chars @> '["dopagagi"]'::jsonb) and coalesce(account_row.clue_fragments,0) >= 3508 then
      update public.soul_hunt_ai_accounts
      set clue_fragments = clue_fragments - 3508,
          clue_total_spent = coalesce(clue_total_spent,0) + 3508,
          inventory = jsonb_set(coalesce(inventory,'{}'::jsonb),'{characters}',
            jsonb_set(coalesce(inventory->'characters','{}'::jsonb),'{survivor}',chars || '["dopagagi"]'::jsonb,true),true),
          history = coalesce(history,'[]'::jsonb) || jsonb_build_array(jsonb_build_object(
            'event','survivor_character_purchase','character_id','dopagagi','price',3508,
            'event_id','ai_dopagagi_purchase_20261219_' || account_row.id)),
          updated_at = now()
      where id = account_row.id;
    end if;
  end loop;
end;
$$;

create or replace function private.sync_soul_hunt_ai_dopagagi_purchase()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  chars jsonb;
begin
  chars := coalesce(new.inventory #> '{characters,survivor}', '[]'::jsonb);
  if jsonb_typeof(chars) <> 'array' then chars := '[]'::jsonb; end if;
  if not (chars @> '["dopagagi"]'::jsonb) and coalesce(new.clue_fragments,0) >= 3508 then
    update public.soul_hunt_ai_accounts
    set clue_fragments = clue_fragments - 3508,
        clue_total_spent = coalesce(clue_total_spent,0) + 3508,
        inventory = jsonb_set(coalesce(inventory,'{}'::jsonb),'{characters}',
          jsonb_set(coalesce(inventory->'characters','{}'::jsonb),'{survivor}',chars || '["dopagagi"]'::jsonb,true),true),
        history = coalesce(history,'[]'::jsonb) || jsonb_build_array(jsonb_build_object(
          'event','survivor_character_purchase','character_id','dopagagi','price',3508,
          'event_id','ai_dopagagi_match_purchase_' || new.id || '_' || coalesce(new.stats->>'matches','0'))),
        updated_at = now()
    where id = new.id;
  end if;
  return new;
end;
$function$;

revoke all on function private.sync_soul_hunt_ai_dopagagi_purchase() from public, anon, authenticated;
drop trigger if exists soul_hunt_ai_dopagagi_purchase_on_match on public.soul_hunt_ai_accounts;
create trigger soul_hunt_ai_dopagagi_purchase_on_match
after update of stats on public.soul_hunt_ai_accounts
for each row
execute function private.sync_soul_hunt_ai_dopagagi_purchase();
