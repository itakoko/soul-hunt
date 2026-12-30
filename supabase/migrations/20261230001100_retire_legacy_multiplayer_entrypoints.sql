-- Retire legacy room creation/join RPCs that bypass the faction queue and 4v1 roster.
revoke all on function public.sh_create_match_room(text,text,jsonb) from public,anon,authenticated;
revoke all on function public.sh_match_join(uuid,text,text,jsonb) from public,anon,authenticated;
