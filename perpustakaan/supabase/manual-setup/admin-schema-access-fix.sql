-- Jalankan di Supabase SQL Editor untuk skema users_id yang dipakai aplikasi.
-- Skrip ini hanya menyiapkan pembacaan profil admin dan akses CRUD katalog admin.

begin;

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
alter table public.books enable row level security;
alter table public.categories enable row level security;
alter table public.authors enable row level security;
alter table public.publishers enable row level security;
alter table public.shelfs enable row level security;
alter table public.borrowings enable row level security;
alter table public.borrowing_details enable row level security;

revoke all on table public.users, public.books, public.categories, public.authors,
  public.publishers, public.shelfs, public.borrowings, public.borrowing_details
from anon, authenticated;

grant usage on schema public to authenticated;

grant select on table public.books, public.categories, public.authors,
  public.publishers, public.shelfs to authenticated;
grant select (users_id, firstname, lastname, username, email, isadmin)
  on table public.users to authenticated;
grant select on table public.borrowings, public.borrowing_details to authenticated;
grant update (firstname, lastname, username) on table public.users to authenticated;
grant insert, update, delete on table public.books, public.categories, public.authors,
  public.publishers, public.shelfs to authenticated;

drop policy if exists "users read own profile" on public.users;
drop policy if exists users_read_own_profile on public.users;
drop policy if exists "admins read all profiles" on public.users;
drop policy if exists "users update own basic profile" on public.users;
create policy "users read own profile" on public.users
  for select to authenticated using (users_id = (select auth.uid()));
create policy "admins read all profiles" on public.users
  for select to authenticated using ((select public.is_library_admin()));
create policy "users update own basic profile" on public.users
  for update to authenticated using (users_id = (select auth.uid()))
  with check (users_id = (select auth.uid()));

drop policy if exists "books admin manages" on public.books;
create policy "books admin manages" on public.books
  for all to authenticated using ((select public.is_library_admin()))
  with check ((select public.is_library_admin()));
drop policy if exists "categories admin manages" on public.categories;
create policy "categories admin manages" on public.categories
  for all to authenticated using ((select public.is_library_admin()))
  with check ((select public.is_library_admin()));
drop policy if exists "authors admin manages" on public.authors;
create policy "authors admin manages" on public.authors
  for all to authenticated using ((select public.is_library_admin()))
  with check ((select public.is_library_admin()));
drop policy if exists "publishers admin manages" on public.publishers;
create policy "publishers admin manages" on public.publishers
  for all to authenticated using ((select public.is_library_admin()))
  with check ((select public.is_library_admin()));
drop policy if exists "shelfs admin manages" on public.shelfs;
create policy "shelfs admin manages" on public.shelfs
  for all to authenticated using ((select public.is_library_admin()))
  with check ((select public.is_library_admin()));

-- Signed-in members need read access to the same catalog used by admin pages.
drop policy if exists "authenticated users read books" on public.books;
create policy "authenticated users read books" on public.books
  for select to authenticated using (true);
drop policy if exists "authenticated users read categories" on public.categories;
create policy "authenticated users read categories" on public.categories
  for select to authenticated using (true);
drop policy if exists "authenticated users read authors" on public.authors;
create policy "authenticated users read authors" on public.authors
  for select to authenticated using (true);
drop policy if exists "authenticated users read publishers" on public.publishers;
create policy "authenticated users read publishers" on public.publishers
  for select to authenticated using (true);
drop policy if exists "authenticated users read shelfs" on public.shelfs;
create policy "authenticated users read shelfs" on public.shelfs
  for select to authenticated using (true);

drop policy if exists "users read own borrowings" on public.borrowings;
drop policy if exists "admins read all borrowings" on public.borrowings;
create policy "users read own borrowings" on public.borrowings
  for select to authenticated using (borrowing_user_id = (select auth.uid()));
create policy "admins read all borrowings" on public.borrowings
  for select to authenticated using ((select public.is_library_admin()));

drop policy if exists "users read own borrowing details" on public.borrowing_details;
drop policy if exists "admins read all borrowing details" on public.borrowing_details;
create policy "users read own borrowing details" on public.borrowing_details
  for select to authenticated using (
    exists (
      select 1 from public.borrowings as borrowing
      where borrowing.borrowing_id = detail_borrowing_id
        and borrowing.borrowing_user_id = (select auth.uid())
    )
  );
create policy "admins read all borrowing details" on public.borrowing_details
  for select to authenticated using ((select public.is_library_admin()));

commit;
