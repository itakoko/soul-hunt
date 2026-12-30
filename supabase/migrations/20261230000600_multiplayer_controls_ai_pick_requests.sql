-- Allow a player to leave the pick/loading phase without abandoning the room for everyone.
create or replace function public.sh_match_room_leave(p_room uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); n integer; rstatus text;
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 select status into rstatus from public.sh_match_rooms where id=p_room for update;
 if rstatus not in ('picking','loading') then raise exception '試合開始後は退出できません'; end if;
 delete from public.sh_match_members where room_id=p_room and user_id=me;
 if not found then raise exception '試合メンバーではありません'; end if;
 select count(*) into n from public.sh_match_members where room_id=p_room;
 if n=0 then
   update public.sh_match_rooms set status='cancelled',updated_at=now() where id=p_room;
 else
   update public.sh_match_rooms set revision=revision+1,updated_at=now() where id=p_room;
 end if;
 return true;
end$$;
revoke all on function public.sh_match_room_leave(uuid) from public,anon;
grant execute on function public.sh_match_room_leave(uuid) to authenticated;

-- Resolve any AI pick that was left empty and keep AI readiness explicit.
create or replace function public.sh_match_pick_timeout(p_room uuid) returns bigint
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); r public.sh_match_rooms%rowtype; rev bigint; now_at timestamptz:=clock_timestamp();
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 select * into r from public.sh_match_rooms where id=p_room for update;
 if not found or not exists(select 1 from public.sh_match_members where room_id=p_room and user_id=me) then raise exception '試合メンバーではありません'; end if;
 if r.status<>'picking' then return r.revision; end if;
 update public.sh_match_members m
 set character_id=coalesce(m.character_id,case when m.team='hunter' then 'flab' else 'itako' end),
     persona=coalesce(m.persona,'{}'::jsonb),last_seen_at=now_at
 where m.room_id=p_room and not m.ready
 and now_at >= (case when m.team='hunter' then (r.snapshot->>'hunter_pick_deadline')::timestamptz else (r.snapshot->>'survivor_pick_deadline')::timestamptz end);
 update public.sh_match_ai_members m
 set character_id=coalesce(m.character_id,sh_private.sh_ai_choose_character(m.ai_account_id,m.team,
   coalesce((select array_agg(x.character_id) from public.sh_match_members x where x.room_id=p_room and x.team=m.team and x.character_id is not null),array[]::text[]))),
     ready=true
 where m.room_id=p_room and (not m.ready or m.character_id is null)
 and now_at >= (case when m.team='hunter' then (r.snapshot->>'hunter_pick_deadline')::timestamptz else (r.snapshot->>'survivor_pick_deadline')::timestamptz end);
 update public.sh_match_rooms set revision=revision+1,updated_at=now_at where id=p_room returning revision into rev;
 return rev;
end$$;
revoke all on function public.sh_match_pick_timeout(uuid) from public,anon;
grant execute on function public.sh_match_pick_timeout(uuid) to authenticated;

-- AI survivors may accept or decline character/role requests according to their profile.
create or replace function public.sh_match_ai_pick_request(
 p_room uuid,p_ai_account_id text,p_request_type text,p_character text default null
) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); rstatus text; member_team text; ai_row public.sh_match_ai_members%rowtype;
 traits jsonb; personality text; teamwork numeric; adaptability numeric; egoist boolean;
 chance numeric; accepted boolean; picked text; used text[];
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 select r.status,m.team into rstatus,member_team
 from public.sh_match_rooms r join public.sh_match_members m on m.room_id=r.id and m.user_id=me
 where r.id=p_room for update of r;
 if not found or member_team<>'survivor' then raise exception 'サバイバーの参加者のみ希望を伝えられます'; end if;
 if rstatus<>'picking' then raise exception 'キャラピック中のみ希望を伝えられます'; end if;
 select * into ai_row from public.sh_match_ai_members
 where room_id=p_room and ai_account_id=p_ai_account_id and team='survivor' for update;
 if not found then raise exception '対象のAIサバイバーが見つかりません'; end if;
 if p_request_type not in ('character','rescue') then raise exception '希望内容が不正です'; end if;
 if p_request_type='character' and (p_character is null or p_character not in
   ('itako','gambler','doctor','mercenary','traveler','magician','collector','offense','farmer','dopagagi','knight','prisoner')) then
   raise exception '希望キャラクターが不正です';
 end if;
 traits:=coalesce(ai_row.profile->'traits','{}'::jsonb);
 personality:=coalesce(ai_row.profile->>'personality',ai_row.persona->>'name','マイペース');
 teamwork:=coalesce(nullif(traits->>'teamwork','')::numeric,.5);
 adaptability:=coalesce(nullif(traits->>'adaptability','')::numeric,.5);
 egoist:=coalesce((ai_row.persona->>'egoist')::boolean,false) or personality in ('エゴイスト','自己中心的');
 chance:=greatest(.08,least(.93,.20+teamwork*.48+adaptability*.22+
   case when personality in ('協力的','協力型','救助優先') then .18
        when personality in ('慎重','慎重派','冷静沈着') then .05
        when personality in ('積極的','積極派','勝負師','奇襲好き') then -.04 else 0 end-
   case when egoist then .34 else 0 end));
 accepted:=random()<chance;
 picked:=ai_row.character_id;
 if accepted then
   if p_request_type='character' then picked:=p_character;
   else
     select c into picked from unnest(array['mercenary','offense','knight']) c
     order by case c
       when 'mercenary' then teamwork*1.1+coalesce(nullif(traits->>'rescueSense','')::numeric,.5)*1.3
       when 'offense' then coalesce(nullif(traits->>'aggression','')::numeric,.5)*1.2+coalesce(nullif(traits->>'rescueSense','')::numeric,.5)
       else teamwork*.8+coalesce(nullif(traits->>'skillUse','')::numeric,.5)*.8 end desc,random() limit 1;
   end if;
   update public.sh_match_ai_members set character_id=picked,ready=true
   where room_id=p_room and ai_account_id=p_ai_account_id;
 end if;
 update public.sh_match_rooms set revision=revision+1,updated_at=now() where id=p_room;
 return jsonb_build_object('accepted',accepted,'character_id',picked,'personality',personality);
end$$;
revoke all on function public.sh_match_ai_pick_request(uuid,text,text,text) from public,anon;
grant execute on function public.sh_match_ai_pick_request(uuid,text,text,text) to authenticated;
