
with ranked as (
  select id, row_number() over (order by id) as rn
  from public.soul_hunt_ai_accounts
),
chosen as (
  select id, (array['traveler','helper','magician','collector','offense'])[((rn - 1) % 5) + 1] as character_id
  from ranked
)
update public.soul_hunt_ai_accounts a
set equipped = jsonb_set(
  coalesce(a.equipped, '{}'::jsonb),
  '{survivorCharacter}',
  to_jsonb(chosen.character_id),
  true
),
updated_at = now()
from chosen
where a.id = chosen.id
  and a.inventory #> '{characters,survivor}' ? chosen.character_id;
