-- Multiplayer pick timeout may fill a missing character choice, but it must never mark a player ready.
-- Match start is gated exclusively by all five explicit ready confirmations.
create or replace function public.sh_match_pick_timeout(p_room uuid) returns bigint
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); r public.sh_match_rooms%rowtype; rev bigint; now_at timestamptz:=clock_timestamp();
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 select * into r from public.sh_match_rooms where id=p_room for update;
 if not found or not exists(select 1 from public.sh_match_members where room_id=p_room and user_id=me) then raise exception '試合メンバーではありません'; end if;
 if r.status<>'picking' then return r.revision; end if;
 -- Expired players receive a default character only; ready remains false.
 update public.sh_match_members m
 set character_id=coalesce(m.character_id,case when m.team='hunter' then 'flab' else 'itako' end),
     persona=coalesce(m.persona,'{}'::jsonb),last_seen_at=now_at
 where m.room_id=p_room and not m.ready
 and now_at >= (case when m.team='hunter' then (r.snapshot->>'hunter_pick_deadline')::timestamptz else (r.snapshot->>'survivor_pick_deadline')::timestamptz end);
 update public.sh_match_rooms set revision=revision+1,updated_at=now_at
 where id=p_room returning revision into rev;
 return rev;
end$$;
revoke all on function public.sh_match_pick_timeout(uuid) from public,anon;
grant execute on function public.sh_match_pick_timeout(uuid) to authenticated;
