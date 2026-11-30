-- Allow signed-in library members to see the same catalog data as administrators.
-- ASVS 8.2.2: the read scope is limited to catalog tables; borrower and profile
-- access remains controlled by their existing row-level security policies.

grant usage on schema public to authenticated;
grant select on table public.books, public.categories, public.authors,
  public.publishers, public.shelfs to authenticated;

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
