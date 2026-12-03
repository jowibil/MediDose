-- A small, shared rolling quota for the public landing-page contact form.
-- The caller must prove it is the app server before it can read or spend quota.
create extension if not exists supabase_vault with schema vault;

create table public.contact_rate_attempts (
  attempted_at timestamptz not null,
  ip_key text not null,
  email_key text not null
);

alter table public.contact_rate_attempts enable row level security;
revoke all on table public.contact_rate_attempts from public, anon, authenticated;

create function public.reserve_contact_send(
  p_token text,
  p_ip_key text,
  p_email_key text
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_secret text;
  v_now timestamptz;
  v_total bigint;
  v_ip bigint;
  v_email bigint;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$'
    or p_ip_key is null or p_ip_key !~ '^[0-9a-f]{64}$'
    or p_email_key is null or p_email_key !~ '^[0-9a-f]{64}$' then
    return 'unavailable';
  end if;

  select decrypted_secret into v_secret
  from vault.decrypted_secrets where name = 'contact_rate_limit_secret';

  if v_secret is null or extensions.digest(v_secret, 'sha256') <> extensions.digest(p_token, 'sha256') then
    return 'unavailable';
  end if;

  -- Serialize count + reservation across all app instances. This table holds
  -- at most 40 live rows, and the next check prunes entries older than a day.
  perform pg_catalog.pg_advisory_xact_lock(621009, 1);
  v_now := pg_catalog.clock_timestamp();
  delete from public.contact_rate_attempts where attempted_at <= v_now - interval '24 hours';

  select count(*),
    count(*) filter (where ip_key = p_ip_key and attempted_at > v_now - interval '1 hour'),
    count(*) filter (where email_key = p_email_key)
  into v_total, v_ip, v_email
  from public.contact_rate_attempts;

  if v_total >= 40 or v_ip >= 5 or v_email >= 2 then
    return 'limited';
  end if;

  insert into public.contact_rate_attempts (attempted_at, ip_key, email_key)
  values (v_now, p_ip_key, p_email_key);
  return 'ok';
end;
$$;

revoke all on function public.reserve_contact_send(text, text, text) from public, anon, authenticated;
grant execute on function public.reserve_contact_send(text, text, text) to anon;
