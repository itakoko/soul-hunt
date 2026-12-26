alter table private.soul_hunt_clue_events
  drop constraint if exists soul_hunt_clue_events_amount_check;
alter table private.soul_hunt_clue_events
  add constraint soul_hunt_clue_events_amount_check check (amount between 0 and 60);

do $$
declare
  definition text;
begin
  select pg_get_functiondef('private.award_soul_hunt_clues(text,text)'::regprocedure)
    into definition;
  definition := replace(definition,'greatest(1,reward)','reward');
  execute definition;
end;
$$;
