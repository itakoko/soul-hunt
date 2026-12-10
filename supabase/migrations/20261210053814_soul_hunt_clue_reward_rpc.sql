
create table if not exists private.soul_hunt_clue_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null,
  reward_type text not null check (reward_type in ('cipher','match')),
  amount integer not null check (amount in (20,50)),
  created_at timestamptz not null default now(),
  primary key(user_id,event_key)
);
revoke all on private.soul_hunt_clue_events from public, anon, authenticated;

create or replace function private.award_soul_hunt_clues(p_event_key text,p_reward_type text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  reward integer;
  inserted integer;
  result_row public.soul_hunt_player_accounts%rowtype;
begin
  if uid is null then raise exception 'authentication required'; end if;
  if p_event_key is null or length(p_event_key)<8 or length(p_event_key)>128 then raise exception 'invalid reward event'; end if;
  if p_reward_type='cipher' then reward:=20;
  elsif p_reward_type='match' then reward:=50;
  else raise exception 'invalid reward type';
  end if;
  insert into private.soul_hunt_clue_events(user_id,event_key,reward_type,amount)
  values(uid,p_event_key,p_reward_type,reward)
  on conflict(user_id,event_key) do nothing;
  get diagnostics inserted = row_count;
  if inserted=1 then
    update public.soul_hunt_player_accounts
    set clue_fragments=clue_fragments+reward,updated_at=now()
    where user_id=uid
    returning * into result_row;
  else
    select * into result_row from public.soul_hunt_player_accounts where user_id=uid;
  end if;
  if result_row.user_id is null then raise exception 'player account not initialized'; end if;
  return jsonb_build_object('clue_fragments',result_row.clue_fragments,'owned_survivor_characters',to_jsonb(result_row.owned_survivor_characters));
end;
$$;
grant execute on function private.award_soul_hunt_clues(text,text) to authenticated;

create or replace function public.award_soul_hunt_clues(p_event_key text,p_reward_type text)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select private.award_soul_hunt_clues(p_event_key,p_reward_type); $$;
revoke all on function public.award_soul_hunt_clues(text,text) from public, anon;
grant execute on function public.award_soul_hunt_clues(text,text) to authenticated;
