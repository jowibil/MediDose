-- Self-service account deletion (Settings → Delete account).
--
-- The auth row *is* the account: deleting it cascades public.profiles and every
-- household_members row, and detaches the rows that point at the profile
-- (patients.user_id, dose_logs.logged_by, stock_adjustments.actor). Supabase
-- grants `postgres` DELETE on auth.users, so this needs no service-role key in
-- the application — which this project forbids.
--
-- Roles are fixed and there is no ownership transfer, so an owner may delete
-- only when nobody else still relies on the household. Otherwise the household
-- would be left with patients and no one able to manage them. When the owner is
-- alone the household goes with the account: patients, medicines, dose logs,
-- stock movements, frozen weeks and summaries all cascade from it.

create or replace function public.delete_own_account()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_owned uuid[];
  v_shared uuid;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  -- Deletion must still work after someone removed the profile out of band;
  -- that broken state is exactly what this escape hatch is for.
  if exists (select 1 from public.profiles where id = v_uid) then
    select array_agg(hm.household_id) into v_owned
    from public.household_members hm
    where hm.user_id = v_uid
      and hm.role = 'owner';

    if v_owned is not null then
      select hm.household_id into v_shared
      from public.household_members hm
      where hm.household_id = any (v_owned)
        and hm.user_id <> v_uid
      limit 1;

      if v_shared is not null then
        raise exception 'OWNER_HAS_MEMBERS';
      end if;

      delete from public.households where id = any (v_owned);
    end if;
  end if;

  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
