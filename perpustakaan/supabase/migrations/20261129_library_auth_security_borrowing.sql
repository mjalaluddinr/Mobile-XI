-- Jalankan dari Supabase SQL Editor setelah membuat cadangan database.
-- Autentikasi kata sandi dikelola Supabase Auth; kolom password lama tidak digunakan.
alter table public.users drop column if exists password;
update public.users set isadmin = false where isadmin is null;
alter table public.users alter column isadmin set default false;
alter table public.users alter column isadmin set not null;
alter table public.borrowings
  add column if not exists borrowing_created_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'books_stock_nonnegative'
      and conrelid = 'public.books'::regclass
  ) then
    alter table public.books
      add constraint books_stock_nonnegative check (book_stock >= 0) not valid;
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

create or replace function public.create_library_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (users_id, firstname, lastname, username, email, isadmin)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'firstname'), ''), 'Pengguna'),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'lastname'), ''), ''),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'username'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    false
  )
  on conflict (users_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_library_profile on auth.users;
create trigger on_auth_user_created_library_profile
  after insert on auth.users
  for each row execute procedure public.create_library_user();

-- ASVS 2.2.2 and 8.3.1: business rules and permissions are enforced in PostgreSQL.
create or replace function public.create_borrowing(
  p_book_id uuid,
  p_quantity integer,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_borrowing_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Login diperlukan';
  end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 10 then
    raise exception 'Jumlah peminjaman harus 1 sampai 10';
  end if;
  if p_notes is not null and length(p_notes) > 500 then
    raise exception 'Catatan maksimal 500 karakter';
  end if;

  update public.books
  set book_stock = book_stock - p_quantity
  where book_id = p_book_id
    and book_stock >= p_quantity;

  if not found then
    raise exception 'Buku tidak ditemukan atau stok tidak mencukupi';
  end if;

  insert into public.borrowings (borrowing_user_id, borrowing_isreturned, borrowing_notes)
  values ((select auth.uid()), false, nullif(trim(p_notes), ''))
  returning borrowing_id into new_borrowing_id;

  insert into public.borrowing_details
    (detail_book_id, detail_borrowing_id, detail_quantity)
  values (p_book_id, new_borrowing_id, p_quantity);

  return new_borrowing_id;
end;
$$;

create or replace function public.return_borrowing(p_borrowing_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_library_admin() then
    raise exception 'Akses admin diperlukan';
  end if;

  update public.borrowings
  set borrowing_isreturned = true
  where borrowing_id = p_borrowing_id
    and borrowing_isreturned = false;

  if not found then
    raise exception 'Peminjaman tidak ditemukan atau sudah dikembalikan';
  end if;

  update public.books as book
  set book_stock = book.book_stock + detail.total_quantity
  from (
    select detail_book_id, sum(detail_quantity)::integer as total_quantity
    from public.borrowing_details
    where detail_borrowing_id = p_borrowing_id
      and detail_book_id is not null
    group by detail_book_id
  ) as detail
  where book.book_id = detail.detail_book_id;
end;
$$;

revoke all on function public.create_library_user() from public, anon, authenticated;
revoke all on function public.is_library_admin() from public, anon;
revoke all on function public.create_borrowing(uuid, integer, text) from public, anon;
revoke all on function public.return_borrowing(uuid) from public, anon;
grant execute on function public.is_library_admin() to authenticated;
grant execute on function public.create_borrowing(uuid, integer, text) to authenticated;
grant execute on function public.return_borrowing(uuid) to authenticated;

alter table public.users enable row level security;
alter table public.books enable row level security;
alter table public.categories enable row level security;
alter table public.authors enable row level security;
alter table public.publishers enable row level security;
alter table public.shelfs enable row level security;
alter table public.borrowings enable row level security;
alter table public.borrowing_details enable row level security;

-- ASVS 8.2.1, 8.2.2, and 8.2.3: restrict functions, rows, and profile fields by role.
revoke all on table public.users, public.books, public.categories, public.authors,
  public.publishers, public.shelfs, public.borrowings, public.borrowing_details
from anon, authenticated;

grant select on table public.books, public.categories, public.authors,
  public.publishers, public.shelfs to authenticated;
grant select on table public.users, public.borrowings, public.borrowing_details to authenticated;
grant update (firstname, lastname, username) on table public.users to authenticated;
grant insert, update, delete on table public.books, public.categories, public.authors,
  public.publishers, public.shelfs to authenticated;

drop policy if exists "users read own profile" on public.users;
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
  for all to authenticated
  using ((select public.is_library_admin()))
  with check ((select public.is_library_admin()));

drop policy if exists "categories admin manages" on public.categories;
create policy "categories admin manages" on public.categories
  for all to authenticated
  using ((select public.is_library_admin()))
  with check ((select public.is_library_admin()));

drop policy if exists "authors admin manages" on public.authors;
create policy "authors admin manages" on public.authors
  for all to authenticated
  using ((select public.is_library_admin()))
  with check ((select public.is_library_admin()));

drop policy if exists "publishers admin manages" on public.publishers;
create policy "publishers admin manages" on public.publishers
  for all to authenticated
  using ((select public.is_library_admin()))
  with check ((select public.is_library_admin()));

drop policy if exists "shelfs admin manages" on public.shelfs;
create policy "shelfs admin manages" on public.shelfs
  for all to authenticated
  using ((select public.is_library_admin()))
  with check ((select public.is_library_admin()));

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
