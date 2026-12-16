-- AI accounts earn 50 clue fragments per completed match.
-- Backfill all recorded matches once, then purchase every non-initial survivor and Idora
-- from earned clues. Existing launch-grant accounting and owned characters are preserved.

do $backfill$
declare
  account_row record;
  survivor_id text;
  characters jsonb;
  survivor_characters jsonb;
  hunter_characters jsonb;
  earned_clues integer;
  spent_clues integer;
  purchase_history jsonb;
begin
  for account_row in
    select *
    from public.soul_hunt_ai_accounts
    order by id
    for update
  loop
    earned_clues := greatest(0,
      case
        when coalesce(account_row.stats->>'matches','') ~ '^[0-9]+$'
          then (account_row.stats->>'matches')::integer * 50
        else 0
      end
    );
    spent_clues := coalesce(account_row.clue_total_spent, 0);
    characters := coalesce(account_row.inventory->'characters', '{}'::jsonb);
    survivor_characters := case
      when jsonb_typeof(characters->'survivor') = 'array' then characters->'survivor'
      else '[]'::jsonb
    end;
    hunter_characters := case
      when jsonb_typeof(characters->'hunter') = 'array' then characters->'hunter'
      else '[]'::jsonb
    end;
    purchase_history := coalesce(account_row.history, '[]'::jsonb);
    earned_clues := coalesce(account_row.clue_fragments, 0) + earned_clues;

    foreach survivor_id in array array['traveler','helper','magician','collector','offense']
    loop
      if not (survivor_characters @> jsonb_build_array(survivor_id))
         and earned_clues >= 3508 then
        earned_clues := earned_clues - 3508;
        spent_clues := spent_clues + 3508;
        survivor_characters := survivor_characters || jsonb_build_array(survivor_id);
        purchase_history := purchase_history || jsonb_build_array(jsonb_build_object(
          'event','survivor_character_purchase',
          'character_id',survivor_id,
          'price',3508,
          'event_id','ai_match_history_clue_credit_20261217_' || account_row.id || '_' || survivor_id
        ));
      end if;
    end loop;

    if account_row.main_role in ('hunter','flex')
       and not (hunter_characters @> '["idora"]'::jsonb)
       and earned_clues >= 4508 then
      earned_clues := earned_clues - 4508;
      spent_clues := spent_clues + 4508;
      hunter_characters := hunter_characters || '["idora"]'::jsonb;
      purchase_history := purchase_history || jsonb_build_array(jsonb_build_object(
        'event','hunter_character_purchase',
        'character_id','idora',
        'price',4508,
        'event_id','ai_match_history_clue_credit_20261217_' || account_row.id || '_idora'
      ));
    end if;

    update public.soul_hunt_ai_accounts
    set clue_fragments = earned_clues,
        clue_total_earned = coalesce(account_row.clue_total_earned, 0)
          + greatest(0,
            case
              when coalesce(account_row.stats->>'matches','') ~ '^[0-9]+$'
                then (account_row.stats->>'matches')::integer * 50
              else 0
            end
          ),
        clue_total_spent = spent_clues,
        inventory = jsonb_set(
          coalesce(account_row.inventory, '{}'::jsonb),
          '{characters}',
          jsonb_set(
            jsonb_set(characters, '{survivor}', survivor_characters, true),
            '{hunter}', hunter_characters, true
          ),
          true
        ),
        history = purchase_history,
        updated_at = now()
    where id = account_row.id;
  end loop;
end;
$backfill$;

create or replace function private.sync_soul_hunt_ai_clue_progress()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  old_matches integer := 0;
  new_matches integer := 0;
  reward integer := 0;
  characters jsonb;
  survivor_characters jsonb;
  hunter_characters jsonb;
  survivor_id text;
begin
  if tg_op <> 'UPDATE' then
    return new;
  end if;

  if coalesce(old.stats->>'matches', '') ~ '^[0-9]+$' then
    old_matches := (old.stats->>'matches')::integer;
  end if;
  if coalesce(new.stats->>'matches', '') ~ '^[0-9]+$' then
    new_matches := (new.stats->>'matches')::integer;
  end if;

  reward := greatest(0, new_matches - old_matches) * 50;
  if reward = 0 then
    return new;
  end if;

  new.clue_fragments := coalesce(old.clue_fragments, 0) + reward;
  new.clue_total_earned := coalesce(old.clue_total_earned, 0) + reward;
  new.clue_total_spent := coalesce(old.clue_total_spent, 0);
  new.history := coalesce(old.history, '[]'::jsonb);

  characters := coalesce(new.inventory->'characters', '{}'::jsonb);
  survivor_characters := case
    when jsonb_typeof(characters->'survivor') = 'array' then characters->'survivor'
    else '[]'::jsonb
  end;
  hunter_characters := case
    when jsonb_typeof(characters->'hunter') = 'array' then characters->'hunter'
    else '[]'::jsonb
  end;

  foreach survivor_id in array array['traveler','helper','magician','collector','offense']
  loop
    if not (survivor_characters @> jsonb_build_array(survivor_id))
       and new.clue_fragments >= 3508 then
      new.clue_fragments := new.clue_fragments - 3508;
      new.clue_total_spent := new.clue_total_spent + 3508;
      survivor_characters := survivor_characters || jsonb_build_array(survivor_id);
      new.history := new.history || jsonb_build_array(jsonb_build_object(
        'event','survivor_character_purchase',
        'character_id',survivor_id,
        'price',3508,
        'event_id','ai_match_clue_purchase_' || new.id || '_' || new_matches || '_' || survivor_id
      ));
    end if;
  end loop;

  if new.main_role in ('hunter','flex')
     and not (hunter_characters @> '["idora"]'::jsonb)
     and new.clue_fragments >= 4508 then
    new.clue_fragments := new.clue_fragments - 4508;
    new.clue_total_spent := new.clue_total_spent + 4508;
    hunter_characters := hunter_characters || '["idora"]'::jsonb;
    new.history := new.history || jsonb_build_array(jsonb_build_object(
      'event','hunter_character_purchase',
      'character_id','idora',
      'price',4508,
      'event_id','ai_match_clue_purchase_' || new.id || '_' || new_matches || '_idora'
    ));
  end if;

  new.inventory := jsonb_set(
    coalesce(new.inventory, '{}'::jsonb),
    '{characters}',
    jsonb_set(
      jsonb_set(characters, '{survivor}', survivor_characters, true),
      '{hunter}', hunter_characters, true
    ),
    true
  );

  return new;
end;
$function$;

revoke all on function private.sync_soul_hunt_ai_clue_progress() from public, anon, authenticated;

drop trigger if exists soul_hunt_ai_clue_progress_on_match on public.soul_hunt_ai_accounts;
create trigger soul_hunt_ai_clue_progress_on_match
before update of stats on public.soul_hunt_ai_accounts
for each row
execute function private.sync_soul_hunt_ai_clue_progress();
