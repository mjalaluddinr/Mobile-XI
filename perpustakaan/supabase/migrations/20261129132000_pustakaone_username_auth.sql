-- ASVS 2.2.2 and 8.3.1: validate and uniquely identify usernames in PostgreSQL.
do $$
begin
  if exists (
    select 1
    from public.users
    where lower(btrim(username)) !~ '^[a-z0-9][a-z0-9._-]{1,38}[a-z0-9]$'
  ) then
    raise exception
      'Invalid usernames found. Normalize usernames to 3-40 lowercase letters, digits, dots, underscores, or hyphens before applying this migration.';
  end if;

  if exists (
    select 1
    from public.users
    group by lower(btrim(username))
    having count(*) > 1
  ) then
    raise exception
      'Duplicate usernames found. Resolve duplicate values in public.users before applying this migration.';
  end if;
end
$$;

update public.users
set username = lower(btrim(username))
where username is distinct from lower(btrim(username));

alter table public.users
  add constraint users_username_normalized_check
  check (
    username = lower(btrim(username))
    and username ~ '^[a-z0-9][a-z0-9._-]{1,38}[a-z0-9]$'
  ) not valid;

alter table public.users
  validate constraint users_username_normalized_check;

create unique index if not exists users_username_normalized_unique
  on public.users (lower(btrim(username)));

-- ASVS 2.2.2: reject unvalidated usernames at the trusted Auth-to-profile boundary.
create or replace function public.create_library_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_username text;
begin
  new_username := lower(btrim(coalesce(
    nullif(new.raw_user_meta_data ->> 'username', ''),
    split_part(new.email, '@', 1)
  )));

  if new_username !~ '^[a-z0-9][a-z0-9._-]{1,38}[a-z0-9]$' then
    raise exception 'Username must be 3 to 40 valid characters';
  end if;

  insert into public.users (users_id, firstname, lastname, username, email, isadmin)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'firstname'), ''), 'Pengguna'),
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'lastname'), ''), ''),
    new_username,
    lower(new.email),
    false
  )
  on conflict (users_id) do nothing;
  return new;
end;
$$;
