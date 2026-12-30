-- Faction-first multiplayer queue. A party is queued as one indivisible survivor group.
create table if not exists public.sh_match_queue_groups(
 id uuid primary key default gen_random_uuid(),
 leader_id uuid not null references auth.users(id) on delete cascade,
 team text not null check(team in('survivor','hunter')),
 party_id uuid references public.sh_parties(id) on delete set null,
 member_ids uuid[] not null,
 member_count smallint not null check(member_count between 1 and 4),
 created_at timestamptz not null default now(),
 check(cardinality(member_ids)=member_count),
 check(team='survivor' or member_count=1)
);
create table if not exists public.sh_match_queue_users(
 user_id uuid primary key references auth.users(id) on delete cascade,
 group_id uuid not null references public.sh_match_queue_groups(id) on delete cascade,
 created_at timestamptz not null default now()
);
create index if not exists sh_match_queue_groups_team_created_idx on public.sh_match_queue_groups(team,created_at);
alter table public.sh_match_queue_groups enable row level security;
alter table public.sh_match_queue_users enable row level security;
revoke all on public.sh_match_queue_groups,public.sh_match_queue_users from public,anon,authenticated;

create or replace function public.sh_match_queue_status() returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); g public.sh_match_queue_groups%rowtype;
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 select qg.* into g from public.sh_match_queue_users qu join public.sh_match_queue_groups qg on qg.id=qu.group_id where qu.user_id=me;
 if not found then return jsonb_build_object('queued',false); end if;
 return jsonb_build_object('queued',true,'team',g.team,'group_id',g.id,'created_at',g.created_at);
end$$;

create or replace function public.sh_match_queue_leave() returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); gid uuid; party uuid;
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 select group_id into gid from public.sh_match_queue_users where user_id=me;
 if gid is null then return true; end if;
 select party_id into party from public.sh_match_queue_groups where id=gid;
 if party is not null then
   if not exists(select 1 from public.sh_parties where id=party and leader_id=me) then raise exception 'パーティリーダーがキャンセルしてください'; end if;
 end if;
 delete from public.sh_match_queue_groups where id=gid;
 return true;
end$$;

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
   'survivor_pick_seconds',90,'hunter_pick_seconds',105,
   'survivor_pick_deadline',now()+interval '90 seconds',
   'hunter_pick_deadline',now()+interval '105 seconds'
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

create or replace function public.sh_match_pick(p_room uuid,p_character text,p_outfit text,p_persona jsonb,p_ready boolean) returns bigint
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); rev bigint; n integer; ready_n integer; rstatus text;
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 if p_character is null or length(p_character)>80 then raise exception 'キャラクターが不正です'; end if;
 update public.sh_match_members set character_id=p_character,outfit_id=p_outfit,persona=coalesce(p_persona,'{}'::jsonb),ready=p_ready,last_seen_at=now()
 where room_id=p_room and user_id=me;
 if not found then raise exception '試合メンバーではありません'; end if;
 select status into rstatus from public.sh_match_rooms where id=p_room for update;
 if rstatus<>'picking' then raise exception 'キャラピックは終了しています'; end if;
 select count(*),count(*) filter(where ready and character_id is not null) into n,ready_n from public.sh_match_members where room_id=p_room;
 update public.sh_match_rooms set revision=revision+1,updated_at=now(),
   status=case when n=5 and ready_n=5 then 'loading' else status end,
   snapshot=snapshot||case when n=5 and ready_n=5 then jsonb_build_object('phase','loading','all_picks_locked_at',now()) else '{}'::jsonb end
 where id=p_room returning revision into rev;
 return rev;
end$$;

create or replace function public.sh_match_room_leave(p_room uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); n integer; rstatus text;
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 select status into rstatus from public.sh_match_rooms where id=p_room for update;
 if rstatus is distinct from 'picking' then raise exception 'ピック開始後は退出できません'; end if;
 delete from public.sh_match_members where room_id=p_room and user_id=me;
 if not found then raise exception '試合メンバーではありません'; end if;
 select count(*) into n from public.sh_match_members where room_id=p_room;
 if n=0 then update public.sh_match_rooms set status='cancelled',updated_at=now() where id=p_room; else update public.sh_match_rooms set revision=revision+1,updated_at=now() where id=p_room; end if;
 return true;
end$$;

revoke all on function public.sh_match_queue_status(),public.sh_match_queue_leave(),public.sh_match_queue_enter(text),public.sh_match_pick(uuid,text,text,jsonb,boolean),public.sh_match_room_leave(uuid) from public,anon;
grant execute on function public.sh_match_queue_status(),public.sh_match_queue_leave(),public.sh_match_queue_enter(text),public.sh_match_pick(uuid,text,text,jsonb,boolean),public.sh_match_room_leave(uuid) to authenticated;
do $$begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  begin alter publication supabase_realtime add table public.sh_match_queue_groups; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.sh_match_queue_users; exception when duplicate_object then null; end;
 end if;
end$$;
