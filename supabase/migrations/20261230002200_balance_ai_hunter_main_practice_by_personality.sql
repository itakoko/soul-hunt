-- The existing seeded database traits are neutral defaults for most AI accounts.
-- Use each account's explicit personality to assign a varied, stable main/practice pair.
with preferences as (
  select a.id,
    case a.personality
      when '積極的' then array['idora','judge','marie']::text[]
      when '積極派' then array['idora','judge','marie']::text[]
      when '協力的' then array['marie','nurse','flab']::text[]
      when '協力型' then array['marie','nurse','flab']::text[]
      when '救助優先' then array['marie','flab','nurse']::text[]
      when '慎重' then array['ivy','nurse','flab']::text[]
      when '慎重派' then array['ivy','nurse','flab']::text[]
      when '冷静沈着' then array['nurse','ivy','flab']::text[]
      when '読み合い重視' then array['judge','ivy','flab']::text[]
      when '職人肌' then array['judge','nurse','idora']::text[]
      when '勝負師' then array['judge','idora','marie']::text[]
      when '奇襲好き' then array['idora','marie','judge']::text[]
      when 'マイペース' then array['flab','ivy','marie']::text[]
      else array['flab','ivy','nurse']::text[]
    end as ordered_choices,
    mod(abs(hashtext(a.id)::bigint),3)::integer as choice_offset
  from public.soul_hunt_ai_accounts a
), picked as (
  select id,
    ordered_choices[choice_offset+1] as main_character,
    ordered_choices[((choice_offset+1)%3)+1] as practice_character
  from preferences
)
update public.soul_hunt_ai_accounts a
set inventory=jsonb_set(
      coalesce(a.inventory,'{}'::jsonb),'{characters}',
      jsonb_set(
        coalesce(a.inventory->'characters','{}'::jsonb),'{hunter}',
        (
          select coalesce(jsonb_agg(to_jsonb(x) order by x),'[]'::jsonb)
          from (
            select distinct v as x
            from (
              select jsonb_array_elements_text(
                case when jsonb_typeof(a.inventory->'characters'->'hunter')='array'
                     then a.inventory->'characters'->'hunter' else '[]'::jsonb end
              ) as v
              union all select 'flab'
              union all select p.main_character
              union all select p.practice_character
            ) roster
            where v in ('flab','ivy','idora','marie','nurse','judge')
          ) owned
        ),true
      ),true
    ),
    equipped=jsonb_set(coalesce(a.equipped,'{}'::jsonb),'{hunterCharacter}',to_jsonb(p.main_character),true),
    mastery=jsonb_set(
      coalesce(a.mastery,'{}'::jsonb),'{hunter}',
      coalesce(a.mastery->'hunter','{}'::jsonb) ||
        jsonb_build_object('mainCharacter',p.main_character,'practiceCharacter',p.practice_character),
      true
    ),
    updated_at=now()
from picked p
where a.id=p.id;
