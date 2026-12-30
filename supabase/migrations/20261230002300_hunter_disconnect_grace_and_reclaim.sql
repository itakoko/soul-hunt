-- Preserve the hunter's original disconnect timestamp and allow a quick reconnect
-- to reclaim authority only during the same 60-second grace period.
create or replace function public.sh_match_game_ping(p_room uuid)
returns jsonb
language plpgsql security definer set search_path='' as $function$
declare
  me uuid:=auth.uid();
  s public.sh_match_game_sessions%rowtype;
  next_authority uuid;
  member_team text;
  member_last_seen timestamptz;
  hunter_last_seen timestamptz;
begin
  if me is null or not exists(select 1 from public.sh_match_members where room_id=p_room and user_id=me) then
    raise exception '試合メンバーではありません';
  end if;

  select team,last_seen_at into member_team,member_last_seen
    from public.sh_match_members where room_id=p_room and user_id=me for update;
  update public.sh_match_members set last_seen_at=now() where room_id=p_room and user_id=me;
  select last_seen_at into hunter_last_seen
    from public.sh_match_members where room_id=p_room and team='hunter' limit 1;

  select * into s from public.sh_match_game_sessions where room_id=p_room for update;
  if not found then raise exception '試合同期セッションがありません'; end if;

  -- A hunter who returns within 60 seconds resumes the same authoritative match.
  if member_team='hunter'
     and s.authority_user_id<>me
     and member_last_seen>=now()-interval '60 seconds' then
    update public.sh_match_game_sessions
      set authority_user_id=me,authority_last_seen_at=now(),updated_at=now()
      where room_id=p_room returning * into s;
    update public.sh_match_rooms set host_id=me,revision=revision+1,updated_at=now()
      where id=p_room;
  elsif s.authority_user_id=me then
    update public.sh_match_game_sessions set authority_last_seen_at=now(),updated_at=now()
      where room_id=p_room;
  elsif s.authority_last_seen_at < now()-interval '12 seconds' then
    select m.user_id into next_authority
      from public.sh_match_members m
      where m.room_id=p_room and m.user_id<>s.authority_user_id
        and m.last_seen_at>now()-interval '10 seconds'
      order by m.last_seen_at desc,m.team,m.slot limit 1;
    if next_authority is not null then
      update public.sh_match_game_sessions set authority_user_id=next_authority,
        authority_last_seen_at=now(),updated_at=now()
        where room_id=p_room returning * into s;
      update public.sh_match_rooms set host_id=next_authority,revision=revision+1,updated_at=now()
        where id=p_room;
    end if;
  end if;

  select last_seen_at into hunter_last_seen
    from public.sh_match_members where room_id=p_room and team='hunter' limit 1;
  select * into s from public.sh_match_game_sessions where room_id=p_room;
  return jsonb_build_object(
    'authority_user_id',s.authority_user_id,
    'sequence',s.sequence,
    'game_state',s.game_state,
    'authority_last_seen_at',s.authority_last_seen_at,
    'hunter_last_seen_at',hunter_last_seen
  );
end
$function$;
