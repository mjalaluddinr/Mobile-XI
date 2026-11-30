-- Fix ambiguous PL/pgSQL names in single-book return and keep each operation atomic.
-- ASVS 8.2.2: only admins can restore inventory and change return state.
create or replace function public.return_borrowing_detail(p_detail_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_borrowing_id uuid;
  v_book_id uuid;
  v_quantity integer;
begin
  if not public.is_library_admin() then
    raise exception 'Akses admin diperlukan';
  end if;

  select detail.detail_borrowing_id
  into v_borrowing_id
  from public.borrowing_details as detail
  where detail.detail_id = p_detail_id;

  if v_borrowing_id is null then
    raise exception 'Buku pinjaman tidak ditemukan';
  end if;

  perform 1
  from public.borrowings as borrowing
  where borrowing.borrowing_id = v_borrowing_id
    and borrowing.borrowing_status = 'borrowed'
    and borrowing.borrowing_isreturned = false
  for update;

  if not found then
    raise exception 'Peminjaman belum dikonfirmasi atau sudah selesai';
  end if;

  select detail.detail_book_id, detail.detail_quantity
  into v_book_id, v_quantity
  from public.borrowing_details as detail
  where detail.detail_id = p_detail_id
    and detail.detail_borrowing_id = v_borrowing_id
    and detail.detail_isreturned = false
  for update;

  if not found then
    raise exception 'Buku ini sudah dikembalikan';
  end if;

  if v_book_id is not null then
    update public.books as book
    set book_stock = book.book_stock + v_quantity
    where book.book_id = v_book_id;

    if not found then
      raise exception 'Data buku tidak ditemukan';
    end if;
  end if;

  update public.borrowing_details as detail
  set detail_isreturned = true,
      detail_returned_at = now()
  where detail.detail_id = p_detail_id;

  update public.borrowings as borrowing
  set borrowing_isreturned = not exists (
        select 1
        from public.borrowing_details as detail
        where detail.detail_borrowing_id = v_borrowing_id
          and detail.detail_isreturned = false
      ),
      borrowing_status = case when not exists (
        select 1
        from public.borrowing_details as detail
        where detail.detail_borrowing_id = v_borrowing_id
          and detail.detail_isreturned = false
      ) then 'returned' else 'borrowed' end
  where borrowing.borrowing_id = v_borrowing_id;
end;
$$;

revoke all on function public.return_borrowing_detail(uuid) from public, anon;
grant execute on function public.return_borrowing_detail(uuid) to authenticated;

notify pgrst, 'reload schema';
