-- Approval lifecycle and dates for borrower/admin history.
-- ASVS 2.2.2 and 8.3.1: transitions and stock changes are checked in SECURITY DEFINER RPCs.

alter table public.borrowings
  add column if not exists borrowing_created_at timestamptz not null default now(),
  add column if not exists borrowing_approved_at timestamptz,
  add column if not exists borrowing_status text not null default 'pending';

alter table public.borrowing_details
  add column if not exists detail_isreturned boolean not null default false,
  add column if not exists detail_borrowed_at timestamptz,
  add column if not exists detail_returned_at timestamptz;

-- Rows that existed before this approval flow were already treated as active loans.
update public.borrowings
set borrowing_status = case when borrowing_isreturned then 'returned' else 'borrowed' end,
    borrowing_approved_at = case
      when borrowing_isreturned then coalesce(borrowing_approved_at, borrowing_created_at)
      else coalesce(borrowing_approved_at, borrowing_created_at)
    end;

update public.borrowing_details as detail
set detail_isreturned = true
from public.borrowings as borrowing
where borrowing.borrowing_id = detail.detail_borrowing_id
  and borrowing.borrowing_isreturned = true
  and detail.detail_isreturned = false;

update public.borrowing_details as detail
set detail_borrowed_at = coalesce(detail.detail_borrowed_at, borrowing.borrowing_approved_at)
from public.borrowings as borrowing
where borrowing.borrowing_id = detail.detail_borrowing_id
  and borrowing.borrowing_status in ('borrowed', 'returned');

alter table public.borrowings alter column borrowing_status set default 'pending';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'borrowings_status_valid'
      and conrelid = 'public.borrowings'::regclass
  ) then
    alter table public.borrowings
      add constraint borrowings_status_valid
      check (borrowing_status in ('pending', 'borrowed', 'returned')) not valid;
  end if;
end
$$;

create or replace function public.create_borrowing_multi(
  p_items jsonb,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_borrowing_id uuid;
  item record;
  copy_index integer;
  total_copies integer;
begin
  if (select auth.uid()) is null then
    raise exception 'Login diperlukan';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) < 1 then
    raise exception 'Pilih minimal satu buku';
  end if;
  if p_notes is not null and length(p_notes) > 500 then
    raise exception 'Catatan maksimal 500 karakter';
  end if;

  select coalesce(sum((entry.value ->> 'quantity')::integer), 0)::integer
  into total_copies
  from jsonb_array_elements(p_items) as entry(value);
  if total_copies < 1 or total_copies > 10 then
    raise exception 'Total buku harus 1 sampai 10';
  end if;

  for item in
    select (entry.value ->> 'book_id')::uuid as book_id,
           sum((entry.value ->> 'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) as entry(value)
    group by (entry.value ->> 'book_id')::uuid
    order by (entry.value ->> 'book_id')::uuid
  loop
    if item.quantity < 1 or item.quantity > 10 then
      raise exception 'Jumlah setiap buku harus 1 sampai 10';
    end if;
    update public.books
    set book_stock = book_stock - item.quantity
    where book_id = item.book_id and book_stock >= item.quantity;
    if not found then
      raise exception 'Buku tidak ditemukan atau stok tidak mencukupi';
    end if;
  end loop;

  insert into public.borrowings
    (borrowing_user_id, borrowing_isreturned, borrowing_notes, borrowing_status)
  values ((select auth.uid()), false, nullif(trim(p_notes), ''), 'pending')
  returning borrowing_id into new_borrowing_id;

  for item in
    select (entry.value ->> 'book_id')::uuid as book_id,
           sum((entry.value ->> 'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) as entry(value)
    group by (entry.value ->> 'book_id')::uuid
  loop
    for copy_index in 1..item.quantity loop
      insert into public.borrowing_details
        (detail_book_id, detail_borrowing_id, detail_quantity)
      values (item.book_id, new_borrowing_id, 1);
    end loop;
  end loop;

  return new_borrowing_id;
end;
$$;

create or replace function public.approve_borrowing(p_borrowing_id uuid)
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
  set borrowing_status = 'borrowed',
      borrowing_approved_at = now()
  where borrowing_id = p_borrowing_id
    and borrowing_status = 'pending'
    and borrowing_isreturned = false;
  if not found then
    raise exception 'Pengajuan tidak ditemukan atau sudah diproses';
  end if;

  update public.borrowing_details
  set detail_borrowed_at = now()
  where detail_borrowing_id = p_borrowing_id
    and detail_isreturned = false;
end;
$$;

create or replace function public.return_borrowing_detail(p_detail_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  parent_id uuid;
  book_id uuid;
  quantity integer;
begin
  if not public.is_library_admin() then
    raise exception 'Akses admin diperlukan';
  end if;
  select detail_borrowing_id into parent_id
  from public.borrowing_details where detail_id = p_detail_id;
  if parent_id is null then
    raise exception 'Buku pinjaman tidak ditemukan';
  end if;
  perform 1 from public.borrowings
  where borrowing_id = parent_id and borrowing_status = 'borrowed'
  for update;
  if not found then
    raise exception 'Peminjaman belum dikonfirmasi atau sudah selesai';
  end if;
  select detail_book_id, detail_quantity into book_id, quantity
  from public.borrowing_details
  where detail_id = p_detail_id and detail_borrowing_id = parent_id
    and detail_isreturned = false
  for update;
  if not found then
    raise exception 'Buku ini sudah dikembalikan';
  end if;

  if book_id is not null then
    update public.books set book_stock = book_stock + quantity where public.books.book_id = book_id;
  end if;
  update public.borrowing_details
  set detail_isreturned = true, detail_returned_at = now()
  where detail_id = p_detail_id;
  update public.borrowings as borrowing
  set borrowing_isreturned = not exists (
        select 1 from public.borrowing_details as detail
        where detail.detail_borrowing_id = parent_id and detail.detail_isreturned = false
      ),
      borrowing_status = case when not exists (
        select 1 from public.borrowing_details as detail
        where detail.detail_borrowing_id = parent_id and detail.detail_isreturned = false
      ) then 'returned' else 'borrowed' end
  where borrowing.borrowing_id = parent_id;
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
  perform 1 from public.borrowings
  where borrowing_id = p_borrowing_id and borrowing_status = 'borrowed'
  for update;
  if not found then
    raise exception 'Peminjaman tidak ditemukan, belum dikonfirmasi, atau sudah selesai';
  end if;

  update public.books as book
  set book_stock = book.book_stock + totals.quantity
  from (
    select detail_book_id, sum(detail_quantity)::integer as quantity
    from public.borrowing_details
    where detail_borrowing_id = p_borrowing_id
      and detail_isreturned = false and detail_book_id is not null
    group by detail_book_id
  ) as totals
  where book.book_id = totals.detail_book_id;
  update public.borrowing_details
  set detail_isreturned = true, detail_returned_at = now()
  where detail_borrowing_id = p_borrowing_id and detail_isreturned = false;
  update public.borrowings
  set borrowing_isreturned = true, borrowing_status = 'returned'
  where borrowing_id = p_borrowing_id;
end;
$$;

revoke all on function public.create_borrowing_multi(jsonb, text) from public, anon;
revoke all on function public.approve_borrowing(uuid) from public, anon;
revoke all on function public.return_borrowing_detail(uuid) from public, anon;
revoke all on function public.return_borrowing(uuid) from public, anon;
grant execute on function public.create_borrowing_multi(jsonb, text) to authenticated;
grant execute on function public.approve_borrowing(uuid) to authenticated;
grant execute on function public.return_borrowing_detail(uuid) to authenticated;
grant execute on function public.return_borrowing(uuid) to authenticated;
