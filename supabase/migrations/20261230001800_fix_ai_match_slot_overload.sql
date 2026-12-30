-- Bridge integer loop counters to the canonical smallint AI roster slot helper.
create or replace function sh_private.sh_create_ai_match_member(
  p_room uuid,p_ai text,p_team text,p_slot integer,p_used text[] default '{}'::text[]
) returns void
language plpgsql security definer set search_path='' as $fn$
begin
  if p_slot is null or p_slot<1 or p_slot>4 then
    raise exception 'AI参加枠が不正です';
  end if;
  perform sh_private.sh_create_ai_match_member(p_room,p_ai,p_team,p_slot::smallint,p_used);
end
$fn$;
revoke all on function sh_private.sh_create_ai_match_member(uuid,text,text,integer,text[]) from public,anon,authenticated;
