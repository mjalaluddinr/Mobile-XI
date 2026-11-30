-- Keep the public profile email aligned only after Supabase Auth accepts an email change.
-- ASVS 8.2.2 and 8.3.1: clients cannot directly change public.users.email.
create or replace function public.sync_verified_library_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.users
  set email = lower(new.email)
  where users_id = new.id
    and email is distinct from lower(new.email);
  return new;
end;
$$;

alter function public.sync_verified_library_user_email() owner to postgres;
revoke all on function public.sync_verified_library_user_email() from public, anon, authenticated;

drop trigger if exists sync_verified_library_user_email on auth.users;
create trigger sync_verified_library_user_email
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.sync_verified_library_user_email();
