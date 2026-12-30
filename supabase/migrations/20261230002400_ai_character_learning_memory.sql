-- Resolve an existing ambiguous PL/pgSQL variable that otherwise aborts AI
-- account match updates when cosmetic rewards are processed.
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
  v_character_id text;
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
  v_character_id := coalesce(equipped->>'survivorCharacter',equipped->>'hunterCharacter','itako');
  for i in 1..least(delta_matches,5) loop
    select * into item
    from private.soul_hunt_cosmetic_catalog c
    where not c.is_default and c.price_shards<=new.shards
      and (c.character_id is null or c.character_id=v_character_id)
      and not (coalesce(inventory->case c.slot when 'outfit' then 'outfits' when 'accessory' then 'accessories' when 'pet' then 'pets' else 'carryItems' end,'[]'::jsonb) @> jsonb_build_array(c.id))
    order by c.price_shards,c.id limit 1;
    if item.id is null then exit; end if;
    slot_key := case item.slot when 'outfit' then 'outfits' when 'accessory' then 'accessories' when 'pet' then 'pets' else 'carryItems' end;
    slot_array := coalesce(inventory->slot_key,'[]'::jsonb) || jsonb_build_array(item.id);
    inventory := jsonb_set(inventory,array[slot_key],slot_array,true);
    equipped := jsonb_set(equipped,array['cosmetics',v_character_id,item.slot],to_jsonb(item.id),true);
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

-- Persist per-character learning from authoritative server match results.
create or replace function private.track_ai_character_learning()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
  v_char text;
  v_winner text;
  v_won boolean;
  v_memory jsonb;
  v_role_memory jsonb;
  v_roles jsonb;
  v_chars jsonb;
  v_role_chars jsonb;
  v_char_memory jsonb;
  v_recent jsonb;
  v_streak integer;
begin
  if coalesce((new.stats->>'matches')::integer,0) <= coalesce((old.stats->>'matches')::integer,0) then
    return new;
  end if;

  v_role := coalesce(new.history->0->>'role','');
  if v_role not in ('survivor','hunter') then
    return new;
  end if;

  v_char := coalesce(
    new.equipped->>case when v_role='survivor' then 'survivorCharacter' else 'hunterCharacter' end,
    case when v_role='survivor' then 'itako' else 'ivy' end
  );
  v_winner := coalesce(new.history->0->>'winner','draw');
  v_won := coalesce((new.history->0->>'won')::boolean, false);

  v_memory := coalesce(new.behavior_memory,'{}'::jsonb);
  v_role_memory := coalesce(v_memory->'roles'->v_role,'{}'::jsonb);
  v_char_memory := coalesce(v_memory->'characters'->v_role->v_char,'{}'::jsonb);
  v_recent := coalesce(v_char_memory->'recent_results','[]'::jsonb) || jsonb_build_array(
    jsonb_build_object('winner',v_winner,'won',v_won,'at',extract(epoch from now())::bigint)
  );
  select coalesce(jsonb_agg(value order by ord),'[]'::jsonb)
    into v_recent
    from (select value,ord from jsonb_array_elements(v_recent) with ordinality as r(value,ord)
          order by ord desc limit 12) recent;
  v_streak := case
    when v_winner='draw' then 0
    when v_won then greatest(0,coalesce((v_char_memory->>'streak')::integer,0))+1
    else least(0,coalesce((v_char_memory->>'streak')::integer,0))-1
  end;

  v_char_memory := v_char_memory || jsonb_build_object(
    'matches',coalesce((v_char_memory->>'matches')::integer,0)+1,
    'wins',coalesce((v_char_memory->>'wins')::integer,0)+case when v_won then 1 else 0 end,
    'losses',coalesce((v_char_memory->>'losses')::integer,0)+case when v_winner<>'draw' and not v_won then 1 else 0 end,
    'draws',coalesce((v_char_memory->>'draws')::integer,0)+case when v_winner='draw' then 1 else 0 end,
    'streak',v_streak,
    'last_result',v_winner,
    'last_won',v_won,
    'recent_results',v_recent,
    'updated_at',now()
  );

  v_role_memory := v_role_memory || jsonb_build_object(
    'matches',coalesce((v_role_memory->>'matches')::integer,0)+1,
    'wins',coalesce((v_role_memory->>'wins')::integer,0)+case when v_won then 1 else 0 end,
    'last_character',v_char,
    'last_result',v_winner
  );

  v_chars := coalesce(v_memory->'characters','{}'::jsonb);
  v_role_chars := coalesce(v_chars->v_role,'{}'::jsonb);
  v_role_chars := jsonb_set(v_role_chars,array[v_char],v_char_memory,true);
  v_chars := jsonb_set(v_chars,array[v_role],v_role_chars,true);
  v_memory := jsonb_set(v_memory,'{characters}',v_chars,true);
  v_roles := coalesce(v_memory->'roles','{}'::jsonb);
  v_roles := jsonb_set(v_roles,array[v_role],v_role_memory,true);
  v_memory := jsonb_set(v_memory,'{roles}',v_roles,true);
  new.behavior_memory := v_memory;
  return new;
end;
$$;

drop trigger if exists soul_hunt_ai_character_learning on public.soul_hunt_ai_accounts;
create trigger soul_hunt_ai_character_learning
before update of stats, history, equipped on public.soul_hunt_ai_accounts
for each row execute function private.track_ai_character_learning();
