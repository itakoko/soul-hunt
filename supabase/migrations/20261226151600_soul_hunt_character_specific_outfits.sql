-- Per-character wardrobe: every outfit belongs to exactly one character.
alter table private.soul_hunt_cosmetic_catalog
  drop constraint if exists soul_hunt_outfit_character_required;
alter table private.soul_hunt_cosmetic_catalog
  add constraint soul_hunt_outfit_character_required
  check (slot <> 'outfit' or character_id is not null) not valid;
alter table private.soul_hunt_cosmetic_catalog
  validate constraint soul_hunt_outfit_character_required;

create unique index if not exists soul_hunt_one_default_outfit_per_character
  on private.soul_hunt_cosmetic_catalog(character_id)
  where slot='outfit' and is_default;

with designs(character_id,initial_name,alternate_name,initial_color,initial_accent,initial_motif,alternate_color,alternate_accent,alternate_motif) as (
 values
 ('itako','イタコの初期衣装','霧結びの巫装','#7662a8','#e7dcff','rune','#65528f','#e2c8ff','star'),
 ('gambler','ギャンブラーの初期衣装','宵賭けの礼装','#527e8a','#f1d88a','diamond','#356f83','#f3d47a','dots'),
 ('doctor','医師の初期衣装','薄明の診療服','#789b91','#f3e3ce','cross','#8ca9a4','#f5e4d0','cross'),
 ('mercenary','傭兵の初期衣装','影走りの戦装','#586777','#d5b18b','shield','#536477','#d2a67c','stripe'),
 ('traveler','旅人の初期衣装','星渡りの旅装','#a77a51','#e5c58a','star','#94673f','#f0d49b','diamond'),
 ('helper','灯守の初期衣装','灯守の夜装','#526c72','#e8bd72','wave','#425b65','#e5b76c','rune'),
 ('magician','マジシャンの初期衣装','幻影の舞台服','#765b91','#e1c8f4','star','#6f4f92','#d6b7f0','diamond'),
 ('collector','集め人の初期衣装','蒐集家の外套','#8a715c','#e3c9a3','dots','#7c604c','#dfc6a0','shield'),
 ('offense','オフェンスの初期衣装','疾風の競技服','#a65d52','#f1d38a','stripe','#b05b4c','#f4d27c','wave'),
 ('farmer','農家の初期衣装','黒土の作業着','#708052','#dfd09a','leaf','#63794e','#d8c18b','leaf'),
 ('dopagagi','ドパガキの初期衣装','過電流の衣装','#397b8a','#b0e8f1','wave','#387b87','#9ce2f1','rune'),
 ('knight','騎士の初期衣装','銀鉄の近衛服','#697792','#e9dcb6','shield','#65718c','#e4d4a5','cross'),
 ('flab','フラバルーの初期衣装','道化師の仮面服','#a16b58','#f4d1b2','diamond','#98604d','#f1c7a4','dots'),
 ('ivy','アイヴィの初期衣装','深淵の蔦衣','#5e754e','#c4d99c','leaf','#526b4d','#b3d08a','leaf'),
 ('marie','マリーの初期衣装','王宮の薄絹','#9a729a','#f4ddec','star','#986d9e','#f0d6e5','wave'),
 ('idora','イドーラの初期衣装','夢巫女の祭衣','#7063a2','#ddd4ff','rune','#665a9d','#d4c9ff','star'),
 ('nurse','ナースの初期衣装','月白の看護服','#7b9fae','#e7f4f8','cross','#7199aa','#e1f2f7','diamond')
)
update private.soul_hunt_cosmetic_catalog c
set name=case when c.is_default then d.initial_name else d.alternate_name end,
    style=case when c.is_default
      then jsonb_build_object('color',d.initial_color,'accent',d.initial_accent,'motif',d.initial_motif)
      else jsonb_build_object('color',d.alternate_color,'accent',d.alternate_accent,'motif',d.alternate_motif)
    end
from designs d
where c.slot='outfit' and c.character_id=d.character_id;

-- Default outfit ownership is character-scoped. Keep purchased cosmetics intact.
update public.soul_hunt_player_accounts p
set owned_cosmetics = (
      select coalesce(jsonb_agg(distinct owned.value),'[]'::jsonb)
      from jsonb_array_elements_text(coalesce(p.owned_cosmetics,'[]'::jsonb)) owned(value)
      join private.soul_hunt_cosmetic_catalog c on c.id=owned.value
      where c.slot<>'outfit' or c.is_default
    ),
    equipped_cosmetics = coalesce((
      select jsonb_object_agg(c.character_id,jsonb_build_object('outfit',c.id))
      from private.soul_hunt_cosmetic_catalog c
      where c.slot='outfit' and c.is_default
        and (c.character_id=any(p.owned_survivor_characters) or c.character_id=any(p.owned_hunter_characters))
    ),'{}'::jsonb)
where p.owned_cosmetics='[]'::jsonb or p.equipped_cosmetics='{}'::jsonb;

-- AI accounts also begin with default outfits only; do not pre-grant alternate costumes.
update public.soul_hunt_ai_accounts a
set inventory=jsonb_set(
      coalesce(a.inventory,'{}'::jsonb),
      '{outfits}',
      coalesce((
        select jsonb_agg(to_jsonb(c.id) order by c.character_id)
        from private.soul_hunt_cosmetic_catalog c
        where c.slot='outfit' and c.is_default
      ),'[]'::jsonb),
      true
    )
where coalesce(a.inventory->'outfits','[]'::jsonb)='[]'::jsonb;
