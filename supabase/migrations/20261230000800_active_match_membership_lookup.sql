-- Return only an authenticated user's currently active match membership.
create or replace function public.sh_match_current_member()
returns setof public.sh_match_members
language sql stable security definer set search_path='' as $$
  select m.*
  from public.sh_match_members m
  join public.sh_match_rooms r on r.id=m.room_id
  where m.user_id=auth.uid()
    and r.status in('picking','loading','playing')
  order by r.created_at desc
  limit 1
$$;
revoke all on function public.sh_match_current_member() from public,anon;
grant execute on function public.sh_match_current_member() to authenticated;
