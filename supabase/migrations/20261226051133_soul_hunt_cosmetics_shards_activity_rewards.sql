
create schema if not exists private;

alter table public.soul_hunt_player_accounts
  add column if not exists shards integer not null default 0 check (shards >= 0),
  add column if not exists shard_total_earned integer not null default 0 check (shard_total_earned >= 0),
  add column if not exists shard_total_spent integer not null default 0 check (shard_total_spent >= 0),
  add column if not exists owned_cosmetics jsonb not null default '[]'::jsonb,
  add column if not exists equipped_cosmetics jsonb not null default '{}'::jsonb;

alter table public.soul_hunt_ai_accounts
  add column if not exists shards integer not null default 0 check (shards >= 0),
  add column if not exists shard_total_earned integer not null default 0 check (shard_total_earned >= 0),
  add column if not exists shard_total_spent integer not null default 0 check (shard_total_spent >= 0);

alter table private.soul_hunt_clue_events
  add column if not exists shard_amount integer not null default 0;

alter table private.soul_hunt_clue_events
  drop constraint if exists soul_hunt_clue_events_reward_type_check,
  drop constraint if exists soul_hunt_clue_events_amount_check;

alter table private.soul_hunt_clue_events
  add constraint soul_hunt_clue_events_reward_type_check
    check (reward_type in ('cipher','rescue','chase','match')),
  add constraint soul_hunt_clue_events_amount_check
    check (amount between 1 and 60),
  add constraint soul_hunt_clue_events_shard_amount_check
    check (shard_amount between 0 and 20);

create table if not exists private.soul_hunt_cosmetic_catalog (
  id text primary key,
  slot text not null check (slot in ('outfit','accessory','pet','carryItem')),
  character_id text,
  name text not null,
  icon text not null,
  price_shards integer not null default 0 check (price_shards >= 0),
  style jsonb not null default '{}'::jsonb,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
revoke all on private.soul_hunt_cosmetic_catalog from public, anon, authenticated;

insert into private.soul_hunt_cosmetic_catalog(id,slot,character_id,name,icon,price_shards,style,is_default)
select 'default_'||c.character_id,'outfit',c.character_id,'初期衣装','👕',0,
       jsonb_build_object('color','#'||substr(md5(c.character_id),1,6),'accent','#d9c38a'),true
from unnest(array[
 'itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight',
 'flab','ivy','marie','idora','nurse'
]::text[]) as c(character_id)
on conflict(id) do nothing;

insert into private.soul_hunt_cosmetic_catalog(id,slot,character_id,name,icon,price_shards,style,is_default)
select 'mist_'||c.character_id,'outfit',c.character_id,'霧夜の装い','🌙',120,
       jsonb_build_object('color','#596b8c','accent','#b6d4e8'),false
from unnest(array[
 'itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight',
 'flab','ivy','marie','idora','nurse'
]::text[]) as c(character_id)
on conflict(id) do nothing;

insert into private.soul_hunt_cosmetic_catalog(id,slot,character_id,name,icon,price_shards,style,is_default) values
 ('accessory_moon_charm','accessory',null,'月光チャーム','🌙',80,'{"badge":"🌙","color":"#a9c7ed"}',false),
 ('accessory_star_pin','accessory',null,'星のピン','⭐',80,'{"badge":"⭐","color":"#f1d27c"}',false),
 ('accessory_soul_lantern','accessory',null,'魂灯り','🏮',100,'{"badge":"🏮","color":"#e9a96e"}',false),
 ('pet_spirit_fox','pet',null,'魂ぎつね','🦊',150,'{"companion":"🦊","color":"#e6a86d"}',false),
 ('pet_mini_owl','pet',null,'小さなフクロウ','🦉',150,'{"companion":"🦉","color":"#b8c9df"}',false),
 ('pet_moon_rabbit','pet',null,'月うさぎ','🐇',180,'{"companion":"🐇","color":"#d8d9ed"}',false),
 ('carry_satchel','carryItem',null,'旅人の小袋','🎒',90,'{"badge":"🎒","color":"#b98b5d"}',false),
 ('carry_soul_bell','carryItem',null,'魂の鈴','🔔',90,'{"badge":"🔔","color":"#e3c76f"}',false)
on conflict(id) do nothing;

with defaults as (
  select jsonb_agg(to_jsonb('default_'||c.character_id) order by c.character_id) as owned,
         jsonb_object_agg(c.character_id,jsonb_build_object('outfit','default_'||c.character_id)) as equipped
  from unnest(array[
   'itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight',
   'flab','ivy','marie','idora','nurse'
  ]::text[]) as c(character_id)
)
update public.soul_hunt_player_accounts p
set owned_cosmetics = (
      select coalesce(jsonb_agg(distinct value), '[]'::jsonb)
      from jsonb_array_elements(coalesce(p.owned_cosmetics,'[]'::jsonb) || defaults.owned)
    ),
    equipped_cosmetics = defaults.equipped
from defaults
where p.owned_cosmetics = '[]'::jsonb or p.equipped_cosmetics = '{}'::jsonb;

with defaults as (
  select jsonb_agg(to_jsonb('default_'||c.character_id) order by c.character_id) as owned,
         jsonb_object_agg(c.character_id,jsonb_build_object('outfit','default_'||c.character_id)) as equipped
  from unnest(array[
   'itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight',
   'flab','ivy','marie','idora','nurse'
  ]::text[]) as c(character_id)
)
update public.soul_hunt_ai_accounts a
set inventory = jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(coalesce(a.inventory,'{}'::jsonb),'{outfits}',
            (select coalesce(jsonb_agg(distinct v),'[]'::jsonb)
             from jsonb_array_elements_text(coalesce(a.inventory->'outfits','[]'::jsonb) || defaults.owned) v),true),
          '{accessories}',coalesce(a.inventory->'accessories','[]'::jsonb),true),
        '{pets}',coalesce(a.inventory->'pets','[]'::jsonb),true),
      '{carryItems}',coalesce(a.inventory->'carryItems','[]'::jsonb),true),
    equipped = jsonb_set(coalesce(a.equipped,'{}'::jsonb),'{cosmetics}',defaults.equipped,true)
from defaults;

create or replace function private.award_soul_hunt_clues(p_event_key text,p_reward_type text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  reward integer;
  shard_reward integer;
  result_row public.soul_hunt_player_accounts%rowtype;
  match_key text;
  day_start timestamptz := (date_trunc('day', timezone('Asia/Tokyo', now())) at time zone 'Asia/Tokyo');
  daily_type_count bigint;
  daily_total integer;
  daily_shards integer;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_event_key is null or length(p_event_key)<20 or length(p_event_key)>180 then raise exception 'invalid reward event'; end if;
  if p_reward_type not in ('cipher','rescue','chase','match') then raise exception 'invalid reward type'; end if;
  match_key := pg_catalog.split_part(p_event_key, ':', 1);
  if match_key not like uid::text || '-%' or pg_catalog.strpos(p_event_key, ':')=0 then
    raise exception 'invalid reward owner or match key';
  end if;

  reward := case p_reward_type when 'cipher' then 25 when 'rescue' then 20 when 'chase' then 10 else 60 end;
  shard_reward := case p_reward_type when 'cipher' then 2 when 'rescue' then 5 when 'chase' then 2 else 10 end;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text || ':cosmetic-rewards:' || day_start::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text || ':match:' || match_key, 0));

  if exists(select 1 from private.soul_hunt_clue_events e where e.user_id=uid and e.event_key=p_event_key) then
    select * into result_row from public.soul_hunt_player_accounts a where a.user_id=uid;
    select coalesce(sum(e.amount),0),coalesce(sum(e.shard_amount),0)
      into daily_total,daily_shards from private.soul_hunt_clue_events e
      where e.user_id=uid and e.created_at>=day_start;
    return jsonb_build_object('clue_fragments',result_row.clue_fragments,'shards',result_row.shards,
      'daily_clue_earned',daily_total,'daily_clue_limit',1200,
      'daily_shards_earned',daily_shards,'daily_shards_limit',300);
  end if;

  select count(*) into daily_type_count
  from private.soul_hunt_clue_events e
  where e.user_id=uid and e.reward_type=p_reward_type and e.created_at>=day_start;
  if (p_reward_type='cipher' and daily_type_count>=25)
     or (p_reward_type='rescue' and daily_type_count>=15)
     or (p_reward_type='chase' and daily_type_count>=40)
     or (p_reward_type='match' and daily_type_count>=5) then
    raise exception 'daily activity reward limit reached';
  end if;

  if p_reward_type='match' and exists(
    select 1 from private.soul_hunt_clue_events e
    where e.user_id=uid and e.reward_type='match'
      and pg_catalog.split_part(e.event_key,':',1)=match_key
  ) then
    select * into result_row from public.soul_hunt_player_accounts a where a.user_id=uid;
    select coalesce(sum(e.amount),0),coalesce(sum(e.shard_amount),0)
      into daily_total,daily_shards from private.soul_hunt_clue_events e
      where e.user_id=uid and e.created_at>=day_start;
    return jsonb_build_object('clue_fragments',result_row.clue_fragments,'shards',result_row.shards,
      'daily_clue_earned',daily_total,'daily_clue_limit',1200,
      'daily_shards_earned',daily_shards,'daily_shards_limit',300);
  end if;

  select coalesce(sum(e.amount),0),coalesce(sum(e.shard_amount),0)
    into daily_total,daily_shards from private.soul_hunt_clue_events e
    where e.user_id=uid and e.created_at>=day_start;
  reward := least(reward,greatest(0,1200-daily_total));
  shard_reward := least(shard_reward,greatest(0,300-daily_shards));
  if reward<=0 and shard_reward<=0 then raise exception 'daily reward cap reached'; end if;

  insert into private.soul_hunt_clue_events(user_id,event_key,reward_type,amount,shard_amount)
  values(uid,p_event_key,p_reward_type,greatest(1,reward),shard_reward)
  on conflict(user_id,event_key) do nothing;

  update public.soul_hunt_player_accounts
  set clue_fragments=clue_fragments+greatest(1,reward),
      shards=shards+shard_reward,
      shard_total_earned=shard_total_earned+shard_reward,
      updated_at=now()
  where user_id=uid
  returning * into result_row;
  if result_row.user_id is null then raise exception 'player account not initialized'; end if;

  select coalesce(sum(e.amount),0),coalesce(sum(e.shard_amount),0)
    into daily_total,daily_shards from private.soul_hunt_clue_events e
    where e.user_id=uid and e.created_at>=day_start;
  return jsonb_build_object('clue_fragments',result_row.clue_fragments,'shards',result_row.shards,
    'daily_clue_earned',daily_total,'daily_clue_limit',1200,
    'daily_shards_earned',daily_shards,'daily_shards_limit',300);
end;
$$;
revoke all on function private.award_soul_hunt_clues(text,text) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.award_soul_hunt_clues(text,text) to authenticated;

create or replace function public.award_soul_hunt_clues(p_event_key text,p_reward_type text)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.award_soul_hunt_clues(p_event_key,p_reward_type); $$;
revoke all on function public.award_soul_hunt_clues(text,text) from public, anon;
grant execute on function public.award_soul_hunt_clues(text,text) to authenticated;

create or replace function private.get_soul_hunt_cosmetics_state()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  a public.soul_hunt_player_accounts%rowtype;
  catalog jsonb;
  daily_clues integer;
  daily_shards integer;
  day_start timestamptz := (date_trunc('day', timezone('Asia/Tokyo', now())) at time zone 'Asia/Tokyo');
begin
  if uid is null then raise exception 'authentication required'; end if;
  select * into a from public.soul_hunt_player_accounts where user_id=uid;
  if a.user_id is null then raise exception 'player account not initialized'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',c.id,'slot',c.slot,'character_id',c.character_id,'name',c.name,'icon',c.icon,
    'price_shards',c.price_shards,'style',c.style,'is_default',c.is_default
  ) order by c.slot,c.price_shards,c.name),'[]'::jsonb)
  into catalog from private.soul_hunt_cosmetic_catalog c;
  select coalesce(sum(e.amount),0),coalesce(sum(e.shard_amount),0)
  into daily_clues,daily_shards from private.soul_hunt_clue_events e
  where e.user_id=uid and e.created_at>=day_start;
  return jsonb_build_object(
    'clue_fragments',a.clue_fragments,'shards',a.shards,
    'owned_survivor_characters',to_jsonb(a.owned_survivor_characters),
    'owned_hunter_characters',to_jsonb(a.owned_hunter_characters),
    'equipped_survivor_character',a.equipped_survivor_character,
    'equipped_hunter_character',a.equipped_hunter_character,
    'owned_cosmetics',a.owned_cosmetics,'equipped_cosmetics',a.equipped_cosmetics,
    'catalog',catalog,'daily_clue_earned',daily_clues,'daily_clue_limit',1200,
    'daily_shards_earned',daily_shards,'daily_shards_limit',300
  );
end;
$$;
revoke all on function private.get_soul_hunt_cosmetics_state() from public, anon;
grant execute on function private.get_soul_hunt_cosmetics_state() to authenticated;
create or replace function public.get_soul_hunt_cosmetics_state()
returns jsonb language sql security invoker set search_path = ''
as $$ select private.get_soul_hunt_cosmetics_state(); $$;
revoke all on function public.get_soul_hunt_cosmetics_state() from public, anon;
grant execute on function public.get_soul_hunt_cosmetics_state() to authenticated;

create or replace function private.buy_soul_hunt_cosmetic(p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  item private.soul_hunt_cosmetic_catalog%rowtype;
  a public.soul_hunt_player_accounts%rowtype;
begin
  if uid is null then raise exception 'authentication required'; end if;
  select * into item from private.soul_hunt_cosmetic_catalog where id=p_item_id for share;
  if item.id is null or item.is_default then raise exception 'invalid cosmetic item'; end if;
  select * into a from public.soul_hunt_player_accounts where user_id=uid for update;
  if a.user_id is null then raise exception 'player account not initialized'; end if;
  if a.owned_cosmetics @> jsonb_build_array(p_item_id) then raise exception 'cosmetic already owned'; end if;
  if a.shards < item.price_shards then raise exception 'not enough shards'; end if;
  update public.soul_hunt_player_accounts
  set shards=shards-item.price_shards,
      shard_total_spent=shard_total_spent+item.price_shards,
      owned_cosmetics=owned_cosmetics||jsonb_build_array(p_item_id),
      updated_at=now()
  where user_id=uid returning * into a;
  return jsonb_build_object('shards',a.shards,'owned_cosmetics',a.owned_cosmetics);
end;
$$;
revoke all on function private.buy_soul_hunt_cosmetic(text) from public, anon;
grant execute on function private.buy_soul_hunt_cosmetic(text) to authenticated;
create or replace function public.buy_soul_hunt_cosmetic(p_item_id text)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.buy_soul_hunt_cosmetic(p_item_id); $$;
revoke all on function public.buy_soul_hunt_cosmetic(text) from public, anon;
grant execute on function public.buy_soul_hunt_cosmetic(text) to authenticated;

create or replace function private.equip_soul_hunt_cosmetic(p_character_id text,p_slot text,p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  item private.soul_hunt_cosmetic_catalog%rowtype;
  a public.soul_hunt_player_accounts%rowtype;
  valid_character boolean;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_slot not in ('outfit','accessory','pet','carryItem') then raise exception 'invalid cosmetic slot'; end if;
  select * into a from public.soul_hunt_player_accounts where user_id=uid for update;
  if a.user_id is null then raise exception 'player account not initialized'; end if;
  valid_character := p_character_id=any(a.owned_survivor_characters) or p_character_id=any(a.owned_hunter_characters);
  if not valid_character then raise exception 'character not owned'; end if;
  if p_item_id is not null then
    select * into item from private.soul_hunt_cosmetic_catalog where id=p_item_id;
    if item.id is null or item.slot<>p_slot or (item.character_id is not null and item.character_id<>p_character_id) then
      raise exception 'cosmetic not compatible';
    end if;
    if not (a.owned_cosmetics @> jsonb_build_array(p_item_id)) then raise exception 'cosmetic not owned'; end if;
  end if;
  a.equipped_cosmetics := jsonb_set(coalesce(a.equipped_cosmetics,'{}'::jsonb),
    array[p_character_id,p_slot],coalesce(to_jsonb(p_item_id),'null'::jsonb),true);
  update public.soul_hunt_player_accounts
  set equipped_cosmetics=a.equipped_cosmetics,updated_at=now()
  where user_id=uid returning * into a;
  return jsonb_build_object('equipped_cosmetics',a.equipped_cosmetics,'owned_cosmetics',a.owned_cosmetics);
end;
$$;
revoke all on function private.equip_soul_hunt_cosmetic(text,text,text) from public, anon;
grant execute on function private.equip_soul_hunt_cosmetic(text,text,text) to authenticated;
create or replace function public.equip_soul_hunt_cosmetic(p_character_id text,p_slot text,p_item_id text)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.equip_soul_hunt_cosmetic(p_character_id,p_slot,p_item_id); $$;
revoke all on function public.equip_soul_hunt_cosmetic(text,text,text) from public, anon;
grant execute on function public.equip_soul_hunt_cosmetic(text,text,text) to authenticated;

create or replace function private.sync_soul_hunt_ai_cosmetic_progress()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_matches integer := 0;
  new_matches integer := 0;
  delta_matches integer := 0;
  character_id text;
  item private.soul_hunt_cosmetic_catalog%rowtype;
  inventory jsonb;
  equipped jsonb;
  slot_array jsonb;
  slot_key text;
begin
  if tg_op <> 'UPDATE' then return new; end if;
  if coalesce(old.stats->>'matches','') ~ '^[0-9]+$' then old_matches := (old.stats->>'matches')::integer; end if;
  if coalesce(new.stats->>'matches','') ~ '^[0-9]+$' then new_matches := (new.stats->>'matches')::integer; end if;
  delta_matches := greatest(0,new_matches-old_matches);
  if delta_matches=0 then return new; end if;

  new.shards := coalesce(old.shards,0) + delta_matches*10;
  new.shard_total_earned := coalesce(old.shard_total_earned,0) + delta_matches*10;
  new.shard_total_spent := coalesce(old.shard_total_spent,0);
  inventory := coalesce(new.inventory,'{}'::jsonb);
  equipped := coalesce(new.equipped,'{}'::jsonb);
  equipped := jsonb_set(equipped,'{cosmetics}',coalesce(equipped->'cosmetics','{}'::jsonb),true);
  character_id := coalesce(equipped->>'survivorCharacter',equipped->>'hunterCharacter','itako');

  for i in 1..least(delta_matches,5) loop
    select * into item
    from private.soul_hunt_cosmetic_catalog c
    where not c.is_default and c.price_shards<=new.shards
      and (c.character_id is null or c.character_id=character_id)
      and not (coalesce(inventory->case c.slot when 'outfit' then 'outfits' when 'accessory' then 'accessories' when 'pet' then 'pets' else 'carryItems' end,'[]'::jsonb) @> jsonb_build_array(c.id))
    order by c.price_shards,c.id
    limit 1;
    if item.id is null then exit; end if;
    slot_key := case item.slot when 'outfit' then 'outfits' when 'accessory' then 'accessories' when 'pet' then 'pets' else 'carryItems' end;
    slot_array := coalesce(inventory->slot_key,'[]'::jsonb) || jsonb_build_array(item.id);
    inventory := jsonb_set(inventory,array[slot_key],slot_array,true);
    equipped := jsonb_set(equipped,array['cosmetics',character_id,item.slot],to_jsonb(item.id),true);
    new.shards := new.shards-item.price_shards;
    new.shard_total_spent := new.shard_total_spent+item.price_shards;
    new.history := coalesce(new.history,'[]'::jsonb)||jsonb_build_array(jsonb_build_object(
      'event','cosmetic_purchase','item_id',item.id,'slot',item.slot,'price_shards',item.price_shards
    ));
  end loop;
  new.inventory := inventory;
  new.equipped := equipped;
  return new;
end;
$$;
revoke all on function private.sync_soul_hunt_ai_cosmetic_progress() from public, anon, authenticated;
drop trigger if exists soul_hunt_ai_cosmetic_progress_on_match on public.soul_hunt_ai_accounts;
create trigger soul_hunt_ai_cosmetic_progress_on_match
before update of stats on public.soul_hunt_ai_accounts
for each row execute function private.sync_soul_hunt_ai_cosmetic_progress();
