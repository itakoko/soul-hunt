
create table if not exists public.soul_hunt_player_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  clue_fragments integer not null default 3508 check (clue_fragments >= 0),
  owned_survivor_characters text[] not null default array['itako']::text[],
  gift_claims text[] not null default array['survivor_launch_20261210']::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.soul_hunt_player_accounts enable row level security;
drop policy if exists "Players can read their own Soul Hunt account" on public.soul_hunt_player_accounts;
create policy "Players can read their own Soul Hunt account"
on public.soul_hunt_player_accounts for select to authenticated
using ((select auth.uid()) = user_id);
grant select on public.soul_hunt_player_accounts to authenticated;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.create_soul_hunt_player_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.soul_hunt_player_accounts(user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function private.create_soul_hunt_player_account() from public, anon, authenticated;
drop trigger if exists on_auth_user_created_soul_hunt_account on auth.users;
create trigger on_auth_user_created_soul_hunt_account
after insert on auth.users
for each row execute function private.create_soul_hunt_player_account();

insert into public.soul_hunt_player_accounts(user_id)
select id from auth.users
on conflict (user_id) do nothing;

alter table public.soul_hunt_ai_accounts
  add column if not exists clue_fragments integer not null default 0 check (clue_fragments >= 0),
  add column if not exists clue_total_earned integer not null default 0 check (clue_total_earned >= 0),
  add column if not exists clue_total_spent integer not null default 0 check (clue_total_spent >= 0);

with ranked as (
  select id, row_number() over (order by id) as rn
  from public.soul_hunt_ai_accounts
),
chosen as (
  select id, (array['traveler','helper','magician','collector','offense'])[((rn - 1) % 5) + 1] as character_id
  from ranked
)
update public.soul_hunt_ai_accounts a
set clue_fragments = 0,
    clue_total_earned = 3508,
    clue_total_spent = 3508,
    inventory = jsonb_set(
      coalesce(a.inventory, '{}'::jsonb),
      '{characters}',
      jsonb_set(
        coalesce(a.inventory -> 'characters', '{}'::jsonb),
        '{survivor}',
        (case
          when jsonb_typeof(a.inventory #> '{characters,survivor}') = 'array'
          then a.inventory #> '{characters,survivor}'
          else '["itako"]'::jsonb
        end) || to_jsonb(chosen.character_id),
        true
      ),
      true
    ),
    history = coalesce(a.history, '[]'::jsonb) || jsonb_build_array(
      jsonb_build_object('event','survivor_launch_gift','amount',3508,'event_id','survivor_launch_20261210'),
      jsonb_build_object('event','survivor_character_purchase','character_id',chosen.character_id,'price',3508,'event_id','survivor_launch_20261210')
    ),
    updated_at = now()
from chosen
where a.id = chosen.id;

create or replace function private.buy_soul_hunt_survivor_character(p_character_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  result_row public.soul_hunt_player_accounts%rowtype;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_character_id not in ('traveler','helper','magician','collector','offense') then
    raise exception 'invalid survivor character';
  end if;
  update public.soul_hunt_player_accounts
  set clue_fragments = clue_fragments - 3508,
      owned_survivor_characters = array_append(owned_survivor_characters, p_character_id),
      updated_at = now()
  where user_id = uid
    and clue_fragments >= 3508
    and not (p_character_id = any(owned_survivor_characters))
  returning * into result_row;
  if not found then
    if exists(select 1 from public.soul_hunt_player_accounts where user_id=uid and p_character_id=any(owned_survivor_characters)) then
      raise exception 'character already owned';
    end if;
    raise exception 'not enough clue fragments';
  end if;
  return jsonb_build_object('clue_fragments',result_row.clue_fragments,'owned_survivor_characters',to_jsonb(result_row.owned_survivor_characters));
end;
$$;
grant usage on schema private to authenticated;
grant execute on function private.buy_soul_hunt_survivor_character(text) to authenticated;

create or replace function public.buy_soul_hunt_survivor_character(p_character_id text)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.buy_soul_hunt_survivor_character(p_character_id);
$$;
revoke all on function public.buy_soul_hunt_survivor_character(text) from public, anon;
grant execute on function public.buy_soul_hunt_survivor_character(text) to authenticated;
