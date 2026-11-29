-- save_weekly_summary() was the one place that read the calendar in UTC: it
-- allowed dates up to `date_trunc('week', now())::date + 1`, so a household in
-- UTC+8 writing the summary for the week that had just begun locally was
-- rejected with OUT_OF_WINDOW for the first eight hours of its Monday. Freezing
-- the same week succeeded (freeze_week() already uses the household timezone),
-- so the page showed a frozen week whose summary could never be written.
--
-- Week boundaries are a household fact. This reads the timezone freeze_week()
-- stored and falls back to the caller's, then UTC, so the guard and the frozen
-- plan can never disagree about which week is in progress.

create or replace function public.save_weekly_summary(
  p_patient_id uuid,
  p_week_start date,
  p_payload jsonb
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_household uuid;
  v_week_end date;
  v_id uuid;
  v_tz text;
  v_this_week date;
begin
  if (select auth.uid()) is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select household_id into v_household
  from public.patients
  where id = p_patient_id;

  if v_household is null then
    raise exception 'NOT_FOUND';
  end if;

  if not public.is_household_staff(v_household) then
    raise exception 'NOT_AUTHORIZED';
  end if;

  select timezone into v_tz
  from public.households
  where id = v_household;

  v_tz := coalesce(
    nullif(btrim(v_tz), ''),
    nullif(btrim(p_payload->>'timezone'), ''),
    'UTC'
  );
  if not exists (
    select 1 from pg_catalog.pg_timezone_names where name = v_tz
  ) then
    v_tz := 'UTC';
  end if;

  v_this_week := date_trunc('week', (now() at time zone v_tz))::date;

  -- The week in progress and earlier ones. A future week has no frozen plan,
  -- and its doses have not been taken.
  if p_week_start > v_this_week then
    raise exception 'OUT_OF_WINDOW';
  end if;

  v_week_end := coalesce(
    nullif(p_payload->>'week_end', '')::date,
    p_week_start + 6
  );

  insert into public.weekly_summaries (
    patient_id,
    household_id,
    week_start,
    week_end,
    timezone,
    plan_tracked,
    expected_count,
    taken_count,
    skipped_count,
    unscheduled_count,
    adherence_rate,
    skipped_by_reason,
    low_stock,
    expiring,
    removed_midweek,
    summary_en,
    summary_fil,
    model,
    generated_by,
    generated_at,
    is_reviewed,
    reviewed_by,
    reviewed_at
  )
  values (
    p_patient_id,
    v_household,
    p_week_start,
    v_week_end,
    coalesce(nullif(p_payload->>'timezone', ''), 'UTC'),
    coalesce((p_payload->>'plan_tracked')::boolean, false),
    coalesce((p_payload->>'expected_count')::integer, 0),
    coalesce((p_payload->>'taken_count')::integer, 0),
    coalesce((p_payload->>'skipped_count')::integer, 0),
    coalesce((p_payload->>'unscheduled_count')::integer, 0),
    nullif(p_payload->>'adherence_rate', '')::numeric,
    coalesce(p_payload->'skipped_by_reason', '{}'::jsonb),
    coalesce(p_payload->'low_stock', '[]'::jsonb),
    coalesce(p_payload->'expiring', '[]'::jsonb),
    coalesce(p_payload->'removed_midweek', '[]'::jsonb),
    p_payload->>'summary_en',
    p_payload->>'summary_fil',
    p_payload->>'model',
    (select auth.uid()),
    now(),
    false,
    null,
    null
  )
  on conflict (patient_id, week_start) do update set
    week_end = excluded.week_end,
    timezone = excluded.timezone,
    plan_tracked = excluded.plan_tracked,
    expected_count = excluded.expected_count,
    taken_count = excluded.taken_count,
    skipped_count = excluded.skipped_count,
    unscheduled_count = excluded.unscheduled_count,
    adherence_rate = excluded.adherence_rate,
    skipped_by_reason = excluded.skipped_by_reason,
    low_stock = excluded.low_stock,
    expiring = excluded.expiring,
    removed_midweek = excluded.removed_midweek,
    summary_en = excluded.summary_en,
    summary_fil = excluded.summary_fil,
    model = excluded.model,
    generated_by = excluded.generated_by,
    generated_at = now(),
    is_reviewed = false,
    reviewed_by = null,
    reviewed_at = null
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.save_weekly_summary(uuid, date, jsonb) from public, anon;
grant execute on function public.save_weekly_summary(uuid, date, jsonb) to authenticated;
