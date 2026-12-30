-- Validate every client character pick against the faction catalog and cap persona payloads.
create or replace function public.sh_match_pick(
  p_room uuid,p_character text,p_outfit text,p_persona jsonb,p_ready boolean
) returns bigint
language plpgsql security definer set search_path='' as $$
declare
  me uuid:=auth.uid(); rev bigint; n integer; ready_n integer; rstatus text; team_name text;
  persona_data jsonb:=coalesce(p_persona,'{}'::jsonb);
begin
  if me is null then raise exception 'ログインが必要です'; end if;
  select r.status,m.team into rstatus,team_name
    from public.sh_match_rooms r
    join public.sh_match_members m on m.room_id=r.id and m.user_id=me
    where r.id=p_room for update of r;
  if not found then raise exception '試合メンバーではありません'; end if;
  if rstatus<>'picking' then raise exception 'キャラピックは終了しています'; end if;
  if team_name='survivor' and p_character not in (
    'itako','gambler','doctor','mercenary','traveler','helper','magician','collector',
    'offense','farmer','dopagagi','knight','prisoner'
  ) then raise exception 'サバイバーキャラクターが不正です'; end if;
  if team_name='hunter' and p_character not in ('flab','ivy','idora','marie','nurse','judge') then
    raise exception 'ハンターキャラクターが不正です';
  end if;
  if p_character is null or length(p_character)>80 then raise exception 'キャラクターが不正です'; end if;
  if p_outfit is not null and length(p_outfit)>80 then raise exception '衣装が不正です'; end if;
  if jsonb_typeof(persona_data) not in ('object','array') or octet_length(persona_data::text)>8000 then
    raise exception '人格構成が不正か、サイズ上限を超えています';
  end if;
  update public.sh_match_members set character_id=p_character,outfit_id=p_outfit,
    persona=persona_data,ready=coalesce(p_ready,false),last_seen_at=now()
    where room_id=p_room and user_id=me;
  perform sh_private.sh_rebalance_ai_survivors(p_room);
  select (select count(*) from public.sh_match_members where room_id=p_room)
       + (select count(*) from public.sh_match_ai_members where room_id=p_room),
         (select count(*) from public.sh_match_members where room_id=p_room and ready and character_id is not null)
       + (select count(*) from public.sh_match_ai_members where room_id=p_room and ready and character_id is not null)
    into n,ready_n;
  update public.sh_match_rooms set revision=revision+1,updated_at=now(),
    status=case when n=5 and ready_n=5 then 'loading' else status end,
    snapshot=snapshot||case when n=5 and ready_n=5
      then jsonb_build_object('phase','loading','all_picks_locked_at',now()) else '{}'::jsonb end
    where id=p_room returning revision into rev;
  return rev;
end
$$;
revoke all on function public.sh_match_pick(uuid,text,text,jsonb,boolean) from public,anon;
grant execute on function public.sh_match_pick(uuid,text,text,jsonb,boolean) to authenticated;
