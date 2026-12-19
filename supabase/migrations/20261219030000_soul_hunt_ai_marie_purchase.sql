-- Let eligible AI hunter accounts purchase Marie Antoinette once they have 4,508 clues.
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
    if not (hunter_characters @> '["marie"]'::jsonb)
       and coalesce(account_row.clue_fragments,0) >= 4508 then
      hunter_characters := hunter_characters || '["marie"]'::jsonb;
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
            'character_id','marie',
            'price',4508,
            'event_id','ai_marie_backfill_' || account_row.id
          )),
          updated_at = now()
      where id = account_row.id;
    end if;
  end loop;
end;
$backfill$;

create or replace function private.sync_soul_hunt_ai_marie_purchase()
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

  if not (hunter_characters @> '["marie"]'::jsonb)
     and coalesce(new.clue_fragments,0) >= 4508 then
    new.clue_fragments := new.clue_fragments - 4508;
    new.clue_total_spent := coalesce(new.clue_total_spent,0) + 4508;
    new.inventory := jsonb_set(
      coalesce(new.inventory,'{}'::jsonb),
      '{characters}',
      jsonb_set(characters,'{hunter}',hunter_characters || '["marie"]'::jsonb,true),
      true
    );
    new.history := coalesce(new.history,'[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'event','hunter_character_purchase',
      'character_id','marie',
      'price',4508,
      'event_id','ai_marie_match_clue_purchase_' || new.id || '_' || coalesce(new.stats->>'matches','0')
    ));
  end if;
  return new;
end;
$function$;

revoke all on function private.sync_soul_hunt_ai_marie_purchase() from public, anon, authenticated;
drop trigger if exists soul_hunt_ai_marie_purchase_on_match on public.soul_hunt_ai_accounts;
create trigger soul_hunt_ai_marie_purchase_on_match
before update of stats on public.soul_hunt_ai_accounts
for each row
execute function private.sync_soul_hunt_ai_marie_purchase();
