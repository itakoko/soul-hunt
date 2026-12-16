-- AI hunters earn clue fragments from completed matches and automatically purchase Idora.
-- Existing match history is credited once so established AI accounts are not reset to zero.

with earned as (
  select
    id,
    least(4508, greatest(0,
      case when coalesce(stats->>'matches','') ~ '^[0-9]+$'
        then (stats->>'matches')::integer * 50
        else 0
      end
    )) as reward
  from public.soul_hunt_ai_accounts
)
update public.soul_hunt_ai_accounts a
set clue_fragments = a.clue_fragments + earned.reward,
    clue_total_earned = a.clue_total_earned + earned.reward,
    updated_at = now()
from earned
where a.id = earned.id
  and earned.reward > 0;

with eligible as (
  select
    id,
    row_number() over (partition by (main_role in ('hunter','flex')) order by id) as ordinal
  from public.soul_hunt_ai_accounts
  where clue_fragments >= 4508
    and not (coalesce(inventory #> '{characters,hunter}', '[]'::jsonb) @> '["idora"]'::jsonb)
)
update public.soul_hunt_ai_accounts a
set clue_fragments = a.clue_fragments - 4508,
    clue_total_spent = a.clue_total_spent + 4508,
    inventory = jsonb_set(
      coalesce(a.inventory, '{}'::jsonb),
      '{characters}',
      jsonb_set(
        coalesce(a.inventory->'characters', '{}'::jsonb),
        '{hunter}',
        (case
          when jsonb_typeof(a.inventory #> '{characters,hunter}') = 'array'
            then a.inventory #> '{characters,hunter}'
          else '[]'::jsonb
        end) || '["idora"]'::jsonb,
        true
      ),
      true
    ),
    equipped = case
      when a.main_role in ('hunter','flex') and mod(eligible.ordinal, 4) = 0
        then jsonb_set(coalesce(a.equipped, '{}'::jsonb), '{hunterCharacter}', '"idora"'::jsonb, true)
      else coalesce(a.equipped, '{}'::jsonb)
    end,
    history = coalesce(a.history, '[]'::jsonb) || jsonb_build_array(
      jsonb_build_object(
        'event', 'hunter_character_purchase',
        'character_id', 'idora',
        'price', 4508,
        'event_id', 'ai_match_history_clue_credit_20261217'
      )
    ),
    updated_at = now()
from eligible
where a.id = eligible.id;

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
  hunter_characters jsonb;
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

  characters := coalesce(new.inventory->'characters', '{}'::jsonb);
  hunter_characters := case
    when jsonb_typeof(characters->'hunter') = 'array' then characters->'hunter'
    else '[]'::jsonb
  end;

  if not (hunter_characters @> '["idora"]'::jsonb)
     and new.clue_fragments >= 4508 then
    new.clue_fragments := new.clue_fragments - 4508;
    new.clue_total_spent := coalesce(old.clue_total_spent, 0) + 4508;
    new.inventory := jsonb_set(
      coalesce(new.inventory, '{}'::jsonb),
      '{characters}',
      jsonb_set(characters, '{hunter}', hunter_characters || '["idora"]'::jsonb, true),
      true
    );

    -- Keep the existing hunter choice for most accounts; rotate Idora into one quarter.
    if new.main_role in ('hunter','flex')\n       and right(new.id, 3) ~ '^[0-9]{3}
       and mod(right(new.id, 3)::integer, 4) = 0 then
      new.equipped := jsonb_set(coalesce(new.equipped, '{}'::jsonb), '{hunterCharacter}', '"idora"'::jsonb, true);
    end if;

    new.history := coalesce(new.history, '[]'::jsonb) || jsonb_build_array(
      jsonb_build_object(
        'event', 'hunter_character_purchase',
        'character_id', 'idora',
        'price', 4508,
        'event_id', 'ai_match_clue_purchase_' || new.id || '_' || new_matches
      )
    );
  end if;

  return new;
end;
$function$;

revoke all on function private.sync_soul_hunt_ai_clue_progress() from public, anon, authenticated;

drop trigger if exists soul_hunt_ai_clue_progress_on_match on public.soul_hunt_ai_accounts;
create trigger soul_hunt_ai_clue_progress_on_match
before update of stats on public.soul_hunt_ai_accounts
for each row
execute function private.sync_soul_hunt_ai_clue_progress();

       and mod(right(new.id, 3)::integer, 4) = 0 then
      new.equipped := jsonb_set(coalesce(new.equipped, '{}'::jsonb), '{hunterCharacter}', '"idora"'::jsonb, true);
    end if;

    new.history := coalesce(new.history, '[]'::jsonb) || jsonb_build_array(
      jsonb_build_object(
        'event', 'hunter_character_purchase',
        'character_id', 'idora',
        'price', 4508,
        'event_id', 'ai_match_clue_purchase_' || new.id || '_' || new_matches
      )
    );
  end if;

  return new;
end;
$function$;

revoke all on function private.sync_soul_hunt_ai_clue_progress() from public, anon, authenticated;

drop trigger if exists soul_hunt_ai_clue_progress_on_match on public.soul_hunt_ai_accounts;
create trigger soul_hunt_ai_clue_progress_on_match
before update of stats on public.soul_hunt_ai_accounts
for each row
execute function private.sync_soul_hunt_ai_clue_progress();
