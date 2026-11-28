-- Owner account deletion with a live household.
--
-- 20261128000100 refused an owner whose household still had members, which in
-- practice meant every owner with real history: a linked patient account or a
-- caregiver is a member, so the RPC raised OWNER_HAS_MEMBERS and never reached
-- the delete. Roles are fixed and there is no ownership transfer, so an
-- ownerless household could never be managed again; deleting it with the owner
-- is the only coherent outcome. Everyone else's membership, patient records,
-- dose history and summaries in that household go with it — the Settings
-- confirmation says so before the account is removed.
--
-- The two per-user tables the app never writes directly are cleared explicitly
-- so an account delete does not depend on the ON DELETE action a constraint
-- happens to carry. Every other reference to a profile is audit attribution
-- (logged_by, actor, generated_by, created_by, patients.user_id) and is
-- detached by ON DELETE SET NULL.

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
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  -- A caller whose profile was removed out of band has no memberships, so this
  -- still ends with the auth row deleted: that broken state is the reason the
  -- escape hatch exists.
  select array_agg(hm.household_id) into v_owned
  from public.household_members hm
  where hm.user_id = v_uid
    and hm.role = 'owner';

  if v_owned is not null then
    delete from public.households where id = any (v_owned);
  end if;

  delete from public.ai_usage where user_id = v_uid;
  delete from public.join_attempts where user_id = v_uid;

  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
