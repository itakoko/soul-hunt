-- All party/match mutations go through validated RPCs. Prevent direct-table bypasses.
drop policy if exists sh_parties_create on public.sh_parties;
drop policy if exists sh_parties_leader_update on public.sh_parties;
drop policy if exists sh_party_members_join on public.sh_party_members;
drop policy if exists sh_party_members_self_update on public.sh_party_members;
drop policy if exists sh_party_members_self_delete on public.sh_party_members;
drop policy if exists sh_party_invites_create on public.sh_party_invites;
drop policy if exists sh_party_invites_respond on public.sh_party_invites;
drop policy if exists sh_match_rooms_create on public.sh_match_rooms;
drop policy if exists sh_match_rooms_update_host on public.sh_match_rooms;
drop policy if exists sh_match_members_create_self on public.sh_match_members;
drop policy if exists sh_match_members_update_self on public.sh_match_members;
drop policy if exists sh_match_members_self_delete on public.sh_match_members;

revoke insert,update,delete on public.sh_parties,public.sh_party_members,public.sh_party_invites,
  public.sh_match_rooms,public.sh_match_members from public,anon,authenticated;

create or replace function public.sh_create_party() returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); pid uuid;
begin
  if me is null then raise exception 'ログインが必要です'; end if;
  if exists(select 1 from public.sh_party_members where user_id=me) then
    raise exception 'すでにパーティに参加しています';
  end if;
  insert into public.sh_parties(leader_id) values(me) returning id into pid;
  insert into public.sh_party_members(party_id,user_id) values(pid,me);
  return pid;
end
$$;

create or replace function public.sh_party_invite(target uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); pid uuid; iid uuid; n integer;
begin
  if me is null or target is null or target=me then raise exception '招待相手が不正です'; end if;
  select party_id into pid from public.sh_party_members where user_id=me;
  if pid is null or not exists(select 1 from public.sh_parties where id=pid and leader_id=me and status='open') then
    raise exception 'パーティリーダーのみ招待できます';
  end if;
  select (select count(*) from public.sh_party_members where party_id=pid)
       +(select count(*) from public.sh_party_ai_members where party_id=pid) into n;
  if n>=4 then raise exception 'パーティは4枠までです'; end if;
  if not exists(select 1 from public.sh_friendships where status='accepted'
    and ((requester_id=me and addressee_id=target) or (requester_id=target and addressee_id=me))) then
    raise exception 'フレンドのみ招待できます';
  end if;
  if exists(select 1 from public.sh_party_members where user_id=target) then
    raise exception '相手はすでにパーティに参加しています';
  end if;
  insert into public.sh_party_invites(party_id,inviter_id,invitee_id)
    values(pid,me,target) returning id into iid;
  return iid;
exception when unique_violation then
  raise exception 'このプレイヤーにはすでに招待を送っています';
end
$$;

create or replace function public.sh_party_respond(invite_id uuid,accept boolean) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); inv public.sh_party_invites%rowtype; n integer;
begin
  if me is null then raise exception 'ログインが必要です'; end if;
  select * into inv from public.sh_party_invites
    where id=invite_id and invitee_id=me and status='pending' for update;
  if not found then raise exception '招待が見つからないか、処理済みです'; end if;
  if not accept then
    update public.sh_party_invites set status='declined' where id=invite_id;
    return null;
  end if;
  perform 1 from public.sh_parties where id=inv.party_id and status='open' for update;
  if not found then raise exception 'このパーティには参加できません'; end if;
  if exists(select 1 from public.sh_party_members where user_id=me) then
    raise exception 'すでにパーティに参加しています';
  end if;
  select (select count(*) from public.sh_party_members where party_id=inv.party_id)
       +(select count(*) from public.sh_party_ai_members where party_id=inv.party_id) into n;
  if n>=4 then raise exception 'パーティは4枠までです'; end if;
  insert into public.sh_party_members(party_id,user_id) values(inv.party_id,me);
  update public.sh_party_invites set status='accepted' where id=invite_id;
  return inv.party_id;
end
$$;

create or replace function public.sh_party_ready(is_ready boolean) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'ログインが必要です'; end if;
  update public.sh_party_members set ready=is_ready where user_id=auth.uid();
  if not found then raise exception 'パーティに参加していません'; end if;
  return true;
end
$$;

create or replace function public.sh_party_leave() returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); pid uuid; leader uuid; next_leader uuid; party_status text;
begin
  if me is null then raise exception 'ログインが必要です'; end if;
  select party_id into pid from public.sh_party_members where user_id=me;
  if pid is null then return true; end if;
  select leader_id,status into leader,party_status from public.sh_parties where id=pid for update;
  if party_status='queued' then raise exception 'マッチング中はパーティを退出できません'; end if;
  delete from public.sh_party_members where party_id=pid and user_id=me;
  if leader=me then
    select user_id into next_leader from public.sh_party_members where party_id=pid order by joined_at limit 1;
    if next_leader is null then
      delete from public.sh_party_ai_members where party_id=pid;
      update public.sh_parties set status='closed',updated_at=now() where id=pid;
    else
      update public.sh_parties set leader_id=next_leader,updated_at=now() where id=pid;
    end if;
  end if;
  return true;
end
$$;

revoke all on function public.sh_create_party(),public.sh_party_invite(uuid),
  public.sh_party_respond(uuid,boolean),public.sh_party_ready(boolean),public.sh_party_leave()
  from public,anon;
grant execute on function public.sh_create_party(),public.sh_party_invite(uuid),
  public.sh_party_respond(uuid,boolean),public.sh_party_ready(boolean),public.sh_party_leave()
  to authenticated;
