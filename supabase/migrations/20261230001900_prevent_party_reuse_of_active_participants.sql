-- Prevent queued or active participants and AI accounts from being reused in other parties.
create or replace function public.sh_party_invite(target uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); pid uuid; iid uuid; n integer;
begin
  if me is null or target is null or target=me then raise exception '招待相手が不正です'; end if;
  select party_id into pid from public.sh_party_members where user_id=me;
  if pid is null then raise exception 'パーティに参加していません'; end if;
  perform 1 from public.sh_parties where id=pid and leader_id=me and status='open' for update;
  if not found then raise exception 'パーティリーダーのみ招待できます'; end if;
  select (select count(*) from public.sh_party_members where party_id=pid)
       +(select count(*) from public.sh_party_ai_members where party_id=pid) into n;
  if n>=4 then raise exception 'パーティは4枠までです'; end if;
  if not exists(select 1 from public.sh_friendships where status='accepted'
    and ((requester_id=me and addressee_id=target) or (requester_id=target and addressee_id=me))) then
    raise exception 'フレンドのみ招待できます';
  end if;
  if exists(select 1 from public.sh_party_members where user_id=target)
     or exists(select 1 from public.sh_match_queue_users where user_id=target)
     or exists(select 1 from public.sh_match_members m join public.sh_match_rooms r on r.id=m.room_id
       where m.user_id=target and r.status in('picking','loading','playing')) then
    raise exception '相手はすでにパーティ・マッチング・試合に参加しています';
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
  if exists(select 1 from public.sh_party_members where user_id=me)
     or exists(select 1 from public.sh_match_queue_users where user_id=me)
     or exists(select 1 from public.sh_match_members m join public.sh_match_rooms r on r.id=m.room_id
       where m.user_id=me and r.status in('picking','loading','playing')) then
    raise exception 'すでにパーティ・マッチング・試合に参加しています';
  end if;
  select (select count(*) from public.sh_party_members where party_id=inv.party_id)
       +(select count(*) from public.sh_party_ai_members where party_id=inv.party_id) into n;
  if n>=4 then raise exception 'パーティは4枠までです'; end if;
  insert into public.sh_party_members(party_id,user_id) values(inv.party_id,me);
  update public.sh_party_invites set status='accepted' where id=invite_id;
  return inv.party_id;
end
$$;

create or replace function public.sh_party_ai_add(p_ai text) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); pid uuid; n integer;
begin
  if me is null then raise exception 'ログインが必要です'; end if;
  select party_id into pid from public.sh_party_members where user_id=me;
  if pid is null then raise exception 'パーティに参加していません'; end if;
  perform 1 from public.sh_parties where id=pid and leader_id=me and status='open' for update;
  if not found then raise exception 'パーティリーダーのみAIを追加できます'; end if;
  if not exists(select 1 from public.sh_ai_friendships where user_id=me and ai_account_id=p_ai) then
    raise exception 'AIフレンドのみパーティに追加できます';
  end if;
  if exists(select 1 from public.sh_match_ai_members a join public.sh_match_rooms r on r.id=a.room_id
    where a.ai_account_id=p_ai and r.status in('picking','loading','playing')) then
    raise exception 'このAIは現在試合に参加しています';
  end if;
  select (select count(*) from public.sh_party_members where party_id=pid)
       +(select count(*) from public.sh_party_ai_members where party_id=pid) into n;
  if n>=4 then raise exception 'パーティはプレイヤーとAIを合わせて4枠までです'; end if;
  insert into public.sh_party_ai_members(party_id,ai_account_id) values(pid,p_ai);
  return true;
exception when unique_violation then
  raise exception 'このAIはすでに別のパーティに参加しています';
end
$$;
revoke all on function public.sh_party_invite(uuid),public.sh_party_respond(uuid,boolean),
 public.sh_party_ai_add(text) from public,anon;
grant execute on function public.sh_party_invite(uuid),public.sh_party_respond(uuid,boolean),
 public.sh_party_ai_add(text) to authenticated;
