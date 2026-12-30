-- Internal AI helpers are only callable by their owning SECURITY DEFINER RPCs.
revoke all on function sh_private.sh_ai_choose_character(text,text,text[]) from public,anon,authenticated;
revoke all on function sh_private.sh_create_ai_match_member(uuid,text,text,smallint,text[]) from public,anon,authenticated;
revoke all on function sh_private.sh_rebalance_ai_survivors(uuid) from public,anon,authenticated;
