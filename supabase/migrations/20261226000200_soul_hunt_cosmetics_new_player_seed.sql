create or replace function private.create_soul_hunt_player_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  default_owned jsonb;
  default_equipped jsonb;
begin
  select coalesce(jsonb_agg(to_jsonb(c.id) order by c.id),'[]'::jsonb),
         coalesce(jsonb_object_agg(c.character_id,jsonb_build_object('outfit',c.id)),'{}'::jsonb)
    into default_owned,default_equipped
  from private.soul_hunt_cosmetic_catalog c
  where c.slot='outfit' and c.is_default;

  insert into public.soul_hunt_player_accounts(
    user_id,owned_survivor_characters,owned_hunter_characters,owned_cosmetics,equipped_cosmetics
  ) values (
    new.id,
    array['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight']::text[],
    array['flab','ivy','marie','idora','nurse']::text[],
    default_owned,
    default_equipped
  )
  on conflict(user_id) do nothing;
  return new;
end;
$$;
revoke all on function private.create_soul_hunt_player_account() from public, anon, authenticated;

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
  if item.character_id is not null
     and not (item.character_id=any(a.owned_survivor_characters) or item.character_id=any(a.owned_hunter_characters)) then
    raise exception 'character not owned';
  end if;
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
grant usage on schema private to authenticated;
grant execute on function private.buy_soul_hunt_cosmetic(text) to authenticated;
