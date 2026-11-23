-- 021: "Finished" events and campaigns.
--
-- A finished event or campaign is hidden from the public lists and left out of
-- the Overview numbers (it can be included again with a toggle). Nothing is
-- deleted: orders, tickets and attendees stay exactly as they were.
--
-- Finishing happens two ways:
--   * by hand: the "Mark as finished" button in the admin
--   * automatically: public.finish_past_events() finishes
--       - events once their date has passed (until 6am the next morning, Nairobi,
--         so late night shows are not cut off)
--       - campaigns once their end date has passed, or once every event in
--         them is finished
--     It runs every hour when pg_cron is available, and the site also runs it
--     whenever the home page loads, so it works even without pg_cron.
--
-- Safe to run more than once.

alter table public.events    add column if not exists finished_at timestamptz;
alter table public.campaigns add column if not exists finished_at timestamptz;
alter table public.campaigns add column if not exists end_date date;

create index if not exists events_finished_idx    on public.events (finished_at);
create index if not exists campaigns_finished_idx on public.campaigns (finished_at);

create or replace function public.finish_past_events()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  now_ke timestamp := (now() at time zone 'Africa/Nairobi');
  n_events int := 0;
  n_campaigns int := 0;
begin
  -- Events: finished once the day after the event has reached 6am.
  with done as (
    update public.events
       set finished_at = now(), sales_override = 'closed'
     where finished_at is null
       and status = 'published'
       and event_date is not null
       and (event_date + 1)::timestamp + interval '6 hours' <= now_ke
    returning 1
  ) select count(*) into n_events from done;

  -- Campaigns past their end date.
  with done as (
    update public.campaigns
       set finished_at = now()
     where finished_at is null
       and status = 'published'
       and end_date is not null
       and (end_date + 1)::timestamp + interval '6 hours' <= now_ke
    returning id
  ) select count(*) into n_campaigns from done;

  -- Their events finish with them.
  update public.events e
     set finished_at = now(), sales_override = 'closed'
    from public.campaigns c
   where e.campaign_id = c.id and c.finished_at is not null and e.finished_at is null;

  -- Campaigns whose events are all finished.
  update public.campaigns c
     set finished_at = now()
   where c.finished_at is null
     and c.status = 'published'
     and exists (select 1 from public.events e where e.campaign_id = c.id)
     and not exists (select 1 from public.events e where e.campaign_id = c.id and e.finished_at is null);

  return jsonb_build_object('events', n_events, 'campaigns', n_campaigns);
end;
$$;

grant execute on function public.finish_past_events() to anon, authenticated, service_role;

-- Run it once now so anything already past is finished straight away.
select public.finish_past_events();

-- Hourly, if pg_cron is switched on (Database > Extensions). Skipped otherwise.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('finish-past-events') where exists (select 1 from cron.job where jobname = 'finish-past-events');
    perform cron.schedule('finish-past-events', '7 * * * *', 'select public.finish_past_events()');
  end if;
exception when others then
  raise notice 'pg_cron not scheduled: %', sqlerrm;
end $$;
