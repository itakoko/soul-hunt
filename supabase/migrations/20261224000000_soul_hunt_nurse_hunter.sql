-- Add Nurse as a purchasable production hunter and allow AI hunter accounts to unlock her.
alter table public.soul_hunt_player_accounts
  drop constraint if exists soul_hunt_player_accounts_owned_hunter_characters_check,
  add constraint soul_hunt_player_accounts_owned_hunter_characters_check
    check (owned_hunter_characters <@ array['flab','ivy','idora','marie','nurse']::text[]),
  drop constraint if exists soul_hunt_player_accounts_equipped_hunter_character_check,
  add constraint soul_hunt_player_accounts_equipped_hunter_character_check
    check (
      equipped_hunter_character = any(owned_hunter_characters)
      and equipped_hunter_character = any(array['flab','ivy','idora','marie','nurse']::text[])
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
  if p_character_id not in ('idora','marie','nurse') then raise exception 'invalid hunter character'; end if;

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
  if p_character_id not in ('flab','ivy','idora','marie','nurse') then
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
returns jsonb language sql set search_path to ''
as $function$ select private.buy_soul_hunt_hunter_character(p_character_id); $function$;

create or replace function public.equip_soul_hunt_hunter_character(p_character_id text)
returns jsonb language sql set search_path to ''
as $function$ select private.equip_soul_hunt_hunter_character(p_character_id); $function$;

revoke all on function private.buy_soul_hunt_hunter_character(text) from public, anon;
revoke all on function private.equip_soul_hunt_hunter_character(text) from public, anon;
revoke all on function public.buy_soul_hunt_hunter_character(text) from public, anon;
revoke all on function public.equip_soul_hunt_hunter_character(text) from public, anon;
grant execute on function private.buy_soul_hunt_hunter_character(text) to authenticated;
grant execute on function private.equip_soul_hunt_hunter_character(text) to authenticated;
grant execute on function public.buy_soul_hunt_hunter_character(text) to authenticated;
grant execute on function public.equip_soul_hunt_hunter_character(text) to authenticated;

-- Existing AI hunter accounts buy Nurse once they can afford her.
do $backfill$
declare
  account_row record;
  characters jsonb;
  hunter_characters jsonb;
begin
  for account_row in
    select id, main_role, clue_fragments, clue_total_spent, inventory, history
    from public.soul_hunt_ai_accounts
    where main_role in ('hunter','flex')
    for update
  loop
    characters := coalesce(account_row.inventory->'characters', '{}'::jsonb);
    hunter_characters := case
      when jsonb_typeof(characters->'hunter') = 'array' then characters->'hunter'
      else '[]'::jsonb
    end;
    if not (hunter_characters @> '["nurse"]'::jsonb)
       and coalesce(account_row.clue_fragments,0) >= 4508 then
      hunter_characters := hunter_characters || '["nurse"]'::jsonb;
      update public.soul_hunt_ai_accounts
      set clue_fragments = clue_fragments - 4508,
          clue_total_spent = coalesce(clue_total_spent,0) + 4508,
          inventory = jsonb_set(
            coalesce(inventory,'{}'::jsonb),
            '{characters}',
            jsonb_set(characters,'{hunter}',hunter_characters,true),
            true
          ),
          history = coalesce(history,'[]'::jsonb) || jsonb_build_array(jsonb_build_object(
            'event','hunter_character_purchase',
            'character_id','nurse',
            'price',4508,
            'event_id','ai_nurse_backfill_' || account_row.id
          )),
          updated_at = now()
      where id = account_row.id;
    end if;
  end loop;
end;
$backfill$;

create or replace function private.sync_soul_hunt_ai_nurse_purchase()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  characters jsonb;
  hunter_characters jsonb;
begin
  if new.main_role not in ('hunter','flex') then
    return new;
  end if;

  characters := coalesce(new.inventory->'characters', '{}'::jsonb);
  hunter_characters := case
    when jsonb_typeof(characters->'hunter') = 'array' then characters->'hunter'
    else '[]'::jsonb
  end;

  if not (hunter_characters @> '["nurse"]'::jsonb)
     and coalesce(new.clue_fragments,0) >= 4508 then
    new.clue_fragments := new.clue_fragments - 4508;
    new.clue_total_spent := coalesce(new.clue_total_spent,0) + 4508;
    new.inventory := jsonb_set(
      coalesce(new.inventory,'{}'::jsonb),
      '{characters}',
      jsonb_set(characters,'{hunter}',hunter_characters || '["nurse"]'::jsonb,true),
      true
    );
    new.history := coalesce(new.history,'[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'event','hunter_character_purchase',
      'character_id','nurse',
      'price',4508,
      'event_id','ai_nurse_match_clue_purchase_' || new.id || '_' || coalesce(new.stats->>'matches','0')
    ));
  end if;
  return new;
end;
$function$;

revoke all on function private.sync_soul_hunt_ai_nurse_purchase() from public, anon, authenticated;
drop trigger if exists soul_hunt_ai_nurse_purchase_on_match on public.soul_hunt_ai_accounts;
create trigger soul_hunt_ai_nurse_purchase_on_match
before update of stats on public.soul_hunt_ai_accounts
for each row
execute function private.sync_soul_hunt_ai_nurse_purchase();

-- The beginner unlock ticket can unlock every currently implemented hunter.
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
  hunter_ids constant text[] := array['flab','ivy','idora','marie','nurse'];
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
