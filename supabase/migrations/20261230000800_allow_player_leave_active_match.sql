-- Let an eliminated player leave only their own slot and queue again while the
-- remaining players continue the current match. Transfer game authority if needed.
create or replace function public.sh_match_room_leave(p_room uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid();
 rstatus text;
 next_authority uuid;
 remaining integer;
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 select status into rstatus from public.sh_match_rooms where id=p_room for update;
 if rstatus is null then raise exception '試合が見つかりません'; end if;
 if rstatus not in ('picking','loading','playing','finished') then
   raise exception 'この試合からは退出できません';
 end if;
 if not exists(select 1 from public.sh_match_members where room_id=p_room and user_id=me) then
   raise exception 'この試合の参加者ではありません';
 end if;
 if rstatus='playing' and exists(
   select 1 from public.sh_match_game_sessions where room_id=p_room and authority_user_id=me
 ) then
   select user_id into next_authority
   from public.sh_match_members
   where room_id=p_room and user_id<>me
   order by case when team='hunter' then 0 else 1 end,slot
   limit 1;
 end if;
 delete from public.sh_match_members where room_id=p_room and user_id=me;
 select count(*) into remaining from public.sh_match_members where room_id=p_room;
 if rstatus='playing' and next_authority is not null then
   update public.sh_match_game_sessions
   set authority_user_id=next_authority,
       authority_last_seen_at=now()-interval '13 seconds',
       updated_at=now()
   where room_id=p_room and authority_user_id=me;
   update public.sh_match_rooms set host_id=next_authority,revision=revision+1,updated_at=now()
   where id=p_room;
 elsif rstatus='playing' and remaining=0 then
   update public.sh_match_rooms set status='finished',revision=revision+1,
     snapshot=snapshot||jsonb_build_object('phase','finished','finished_at',now()),
     updated_at=now() where id=p_room;
 elsif remaining=0 and rstatus in ('picking','loading') then
   update public.sh_match_rooms set status='cancelled',revision=revision+1,updated_at=now()
   where id=p_room;
 else
   update public.sh_match_rooms set revision=revision+1,updated_at=now() where id=p_room;
 end if;
 return true;
end$$;
revoke all on function public.sh_match_room_leave(uuid) from public,anon;
grant execute on function public.sh_match_room_leave(uuid) to authenticated;
