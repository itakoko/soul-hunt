create or replace function public.sh_match_queue_enter(p_team text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); pid uuid; leader uuid; ids uuid[]; n integer; gid uuid;
 hunter_group uuid; survivor_group uuid; survivor_ids uuid[]:=array[]::uuid[];
 survivor_count integer:=0; room_id uuid; member_id uuid; slot_no integer:=0; grp record; party_ids uuid[]:=array[]::uuid[];
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 if p_team not in('survivor','hunter') then raise exception '陣営が不正です'; end if;
 perform pg_advisory_xact_lock(hashtext('soul-hunt-multiplayer-matchmaker'));
 if exists(select 1 from public.sh_match_queue_users where user_id=me) or exists(select 1 from public.sh_match_members where user_id=me) then raise exception 'すでにマッチング中または試合参加中です'; end if;
 select party_id into pid from public.sh_party_members where user_id=me;
 if pid is not null then
   select leader_id into leader from public.sh_parties where id=pid and status='open' for update;
   if leader is distinct from me then raise exception 'パーティリーダーがマッチングを開始してください'; end if;
   if p_team<>'survivor' then raise exception 'パーティはサバイバー側で参加してください'; end if;
   if exists(select 1 from public.sh_party_members where party_id=pid and ready=false) then raise exception 'パーティ全員が準備完了してから参加してください'; end if;
   select array_agg(user_id order by joined_at),count(*) into ids,n from public.sh_party_members where party_id=pid;
   if n<1 or n>4 then raise exception 'パーティ人数が不正です'; end if;
   if exists(select 1 from public.sh_match_queue_users where user_id=any(ids)) or exists(select 1 from public.sh_match_members where user_id=any(ids)) then raise exception 'パーティメンバーがすでにマッチング中です'; end if;
 else
   ids:=array[me]; n:=1;
 end if;
 insert into public.sh_match_queue_groups(leader_id,team,party_id,member_ids,member_count) values(me,p_team,pid,ids,n) returning id into gid;
 insert into public.sh_match_queue_users(user_id,group_id) select unnest(ids),gid;
 if pid is not null then update public.sh_parties set status='queued',updated_at=now() where id=pid; end if;

 -- Reserve one hunter and survivor groups whose combined size is exactly four.
 select id into hunter_group from public.sh_match_queue_groups where team='hunter' and member_count=1 order by created_at,id limit 1 for update skip locked;
 if hunter_group is null then return jsonb_build_object('queued',true,'group_id',gid); end if;
 for grp in select id,member_ids,member_count from public.sh_match_queue_groups where team='survivor' order by created_at,id for update skip locked loop
   if survivor_count+grp.member_count<=4 then
     survivor_ids:=survivor_ids||grp.member_ids;
     survivor_count:=survivor_count+grp.member_count;
     if survivor_count=4 then exit; end if;
   end if;
 end loop;
 if survivor_count<>4 then return jsonb_build_object('queued',true,'group_id',gid); end if;
 select array_agg(party_id) filter(where party_id is not null) into party_ids from public.sh_match_queue_groups where team='survivor' and member_ids <@ survivor_ids;
 -- The selected four can span several parties; room membership is copied from the queue user rows.
 insert into public.sh_match_rooms(host_id,status,snapshot)
 select leader_id,'picking',jsonb_build_object(
   'mode','multiplayer','phase','character_pick','duplicate_characters_allowed',true,
   'caravan',false,'spawn_selection',false,'sync_protocol',2,
   'survivor_pick_seconds',40,'hunter_pick_seconds',55,
   'survivor_pick_deadline',now()+interval '40 seconds',
   'hunter_pick_deadline',now()+interval '55 seconds'
 ) from public.sh_match_queue_groups where id=hunter_group returning id into room_id;
 select qg.leader_id into member_id from public.sh_match_queue_groups qg where qg.id=hunter_group;
 insert into public.sh_match_members(room_id,user_id,team,slot,character_id,persona)
 values(room_id,member_id,'hunter',1,null,'{}'::jsonb);
 foreach member_id in array survivor_ids loop
   slot_no:=slot_no+1;
   insert into public.sh_match_members(room_id,user_id,team,slot,character_id,persona)
   values(room_id,member_id,'survivor',slot_no,null,'{}'::jsonb);
 end loop;
 delete from public.sh_match_queue_groups where id=hunter_group or (team='survivor' and member_ids <@ survivor_ids);
 if party_ids is not null then update public.sh_parties set status='open',updated_at=now() where id=any(party_ids); end if;
 return jsonb_build_object('queued',false,'matched',true,'room_id',room_id);
end$$;
;

create or replace function public.sh_match_pick_timeout(p_room uuid) returns bigint
language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); r public.sh_match_rooms%rowtype; rev bigint; now_at timestamptz:=clock_timestamp();
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 select * into r from public.sh_match_rooms where id=p_room for update;
 if not found or not exists(select 1 from public.sh_match_members where room_id=p_room and user_id=me) then raise exception '試合メンバーではありません'; end if;
 if r.status<>'picking' then return r.revision; end if;
 -- Each side receives its own deadline. Only the expired side is auto-locked.
 update public.sh_match_members m
 set character_id=coalesce(m.character_id,case when m.team='hunter' then 'flab' else 'itako' end),
     persona=coalesce(m.persona,'{}'::jsonb),ready=true,last_seen_at=now_at
 where m.room_id=p_room and not m.ready
 and now_at >= (case when m.team='hunter' then (r.snapshot->>'hunter_pick_deadline')::timestamptz else (r.snapshot->>'survivor_pick_deadline')::timestamptz end);
 if (select count(*) from public.sh_match_members where room_id=p_room)=5
 and (select count(*) from public.sh_match_members where room_id=p_room and ready and character_id is not null)=5 then
   update public.sh_match_rooms set status='loading',revision=revision+1,updated_at=now_at,
     snapshot=snapshot||jsonb_build_object('phase','loading','all_picks_locked_at',now_at)
   where id=p_room returning revision into rev;
 else
   update public.sh_match_rooms set revision=revision+1,updated_at=now_at where id=p_room returning revision into rev;
 end if;
 return rev;
end$$;
revoke all on function public.sh_match_pick_timeout(uuid) from public,anon;
grant execute on function public.sh_match_pick_timeout(uuid) to authenticated;
