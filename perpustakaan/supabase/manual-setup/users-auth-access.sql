-- Run manually in the Supabase SQL Editor only after reviewing this script.
-- It is not a migration and is not executed by the mobile app.
-- It enables RLS on public.users. Confirm any web app sharing this table uses an intended server role first.

begin;

do $$
begin
  if exists (
    select 1
    from pg_class as rel
    join pg_namespace as nsp on nsp.oid = rel.relnamespace
    cross join lateral aclexplode(coalesce(rel.relacl, acldefault('r', rel.relowner))) as acl
    where nsp.nspname = 'public'
      and rel.relname = 'users'
      and acl.grantee = 0
  ) or exists (
    select 1
    from pg_class as rel
    join pg_namespace as nsp on nsp.oid = rel.relnamespace
    join pg_attribute as attr on attr.attrelid = rel.oid
    cross join lateral aclexplode(coalesce(attr.attacl, array[]::aclitem[])) as acl
    where nsp.nspname = 'public'
      and rel.relname = 'users'
      and not attr.attisdropped
      and acl.grantee = 0
  ) then
    raise exception
      'PUBLIC has privileges on public.users. Review grants first to preserve any server-side web access.';
  end if;

  if exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'users'
      and cmd in ('SELECT', 'UPDATE', 'ALL')
      and roles && array['anon', 'authenticated', 'public']::name[]
      and policyname not in (
        'users_read_own_profile',
        'users read own profile',
        'admins read all profiles',
        'users update own basic profile'
      )
  ) then
    raise exception
      'Unexpected public.users SELECT/UPDATE policy found. Review existing policies before applying this script.';
  end if;
end
$$;

create or replace function public.is_library_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.users as library_user
    where library_user.users_id = (select auth.uid())
      and library_user.isadmin = true
  );
$$;

alter function public.is_library_admin() owner to postgres;
revoke all on function public.is_library_admin() from public, anon;
grant execute on function public.is_library_admin() to authenticated;

alter table public.users enable row level security;

drop policy if exists "users read own profile" on public.users;
drop policy if exists users_read_own_profile on public.users;
drop policy if exists "admins read all profiles" on public.users;
drop policy if exists "users update own basic profile" on public.users;

-- ASVS V8.2: limit profile access to the signed-in user and trusted admin role.
create policy "users read own profile" on public.users
  for select to authenticated
  using (users_id = (select auth.uid()));

create policy "admins read all profiles" on public.users
  for select to authenticated
  using ((select public.is_library_admin()));

create policy "users update own basic profile" on public.users
  for update to authenticated
  using (users_id = (select auth.uid()))
  with check (users_id = (select auth.uid()));

revoke select (users_id, firstname, lastname, username, email, password, isadmin)
  on table public.users from anon, authenticated;
revoke insert (users_id, firstname, lastname, username, email, password, isadmin)
  on table public.users from anon, authenticated;
revoke update (users_id, firstname, lastname, username, email, password, isadmin)
  on table public.users from anon, authenticated;
revoke all on table public.users from anon, authenticated;

grant select (users_id, firstname, lastname, username, email, isadmin)
  on table public.users to authenticated;
grant update (firstname, lastname, username)
  on table public.users to authenticated;
grant all on table public.users to service_role;

commit;
