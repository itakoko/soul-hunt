create or replace function public.sh_match_abandon_room(p_room uuid)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  me uuid := auth.uid();
  rstatus text;
begin
  if me is null then
    raise exception 'ログインが必要です';
  end if;

  select status into rstatus
    from public.sh_match_rooms
   where id = p_room
   for update;

  if not found then
    raise exception '試合が見つかりません';
  end if;

  if not exists (
    select 1 from public.sh_match_members
     where room_id = p_room and user_id = me
  ) then
    raise exception 'この試合の参加者ではありません';
  end if;

  delete from public.sh_match_results where room_id = p_room;
  delete from public.sh_match_game_sessions where room_id = p_room;
  delete from public.sh_match_ai_members where room_id = p_room;
  delete from public.sh_match_members where room_id = p_room;

  update public.sh_match_rooms
     set status = 'cancelled',
         revision = revision + 1,
         snapshot = jsonb_build_object('phase','cancelled','cancelled_at',now(),'cancelled_by',me),
         updated_at = now()
   where id = p_room;

  return true;
end
$function$;

revoke all on function public.sh_match_abandon_room(uuid) from public;
grant execute on function public.sh_match_abandon_room(uuid) to authenticated;
