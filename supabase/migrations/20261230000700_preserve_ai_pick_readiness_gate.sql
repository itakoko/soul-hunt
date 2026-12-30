-- A timeout may complete an AI character choice, but it must never manufacture AI readiness.
create or replace function public.sh_match_pick_timeout(p_room uuid) returns bigint
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); r public.sh_match_rooms%rowtype; rev bigint; now_at timestamptz:=clock_timestamp();
begin
 if me is null then raise exception 'ログインが必要です'; end if;
 select * into r from public.sh_match_rooms where id=p_room for update;
 if not found or not exists(select 1 from public.sh_match_members where room_id=p_room and user_id=me) then raise exception '試合メンバーではありません'; end if;
 if r.status<>'picking' then return r.revision; end if;
 -- Human character defaults never change the human's explicit ready flag.
 update public.sh_match_members m
 set character_id=coalesce(m.character_id,case when m.team='hunter' then 'flab' else 'itako' end),
     persona=coalesce(m.persona,'{}'::jsonb),last_seen_at=now_at
 where m.room_id=p_room and not m.ready
 and now_at >= (case when m.team='hunter' then (r.snapshot->>'hunter_pick_deadline')::timestamptz else (r.snapshot->>'survivor_pick_deadline')::timestamptz end);
 -- AI may fill a missing character, but ready is intentionally not changed.
 update public.sh_match_ai_members m
 set character_id=coalesce(m.character_id,sh_private.sh_ai_choose_character(m.ai_account_id,m.team,
   coalesce((select array_agg(x.character_id) from public.sh_match_members x where x.room_id=p_room and x.team=m.team and x.character_id is not null),array[]::text[])))
 where m.room_id=p_room and m.character_id is null
 and now_at >= (case when m.team='hunter' then (r.snapshot->>'hunter_pick_deadline')::timestamptz else (r.snapshot->>'survivor_pick_deadline')::timestamptz end);
 update public.sh_match_rooms set revision=revision+1,updated_at=now_at where id=p_room returning revision into rev;
 return rev;
end$$;
revoke all on function public.sh_match_pick_timeout(uuid) from public,anon;
grant execute on function public.sh_match_pick_timeout(uuid) to authenticated;
