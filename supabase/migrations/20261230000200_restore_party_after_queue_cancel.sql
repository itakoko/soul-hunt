create or replace function public.sh_match_queue_leave() returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); gid uuid; party uuid;
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 select group_id into gid from public.sh_match_queue_users where user_id=me;
 if gid is null then return true; end if;
 select party_id into party from public.sh_match_queue_groups where id=gid;
 if party is not null and not exists(select 1 from public.sh_parties where id=party and leader_id=me) then
   raise exception 'パーティリーダーがキャンセルしてください';
 end if;
 delete from public.sh_match_queue_groups where id=gid;
 if party is not null then update public.sh_parties set status='open',updated_at=now() where id=party; end if;
 return true;
end$$;
revoke all on function public.sh_match_queue_leave() from public,anon;
grant execute on function public.sh_match_queue_leave() to authenticated;