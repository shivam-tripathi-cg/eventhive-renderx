create or replace function public.admin_list_users()
returns table(id uuid, full_name text, email text, phone text, account_type text, roll_number text, course text, department text, age int, gender text, created_at timestamptz, last_sign_in_at timestamptz, email_confirmed boolean, is_admin boolean, bookings_count bigint, wishlist_count bigint)
language plpgsql stable security definer set search_path to 'public','auth'
as $$
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'FORBIDDEN'; end if;
  return query
  select p.id, p.full_name, coalesce(p.email,u.email::text), p.phone, p.account_type, p.roll_number, p.course, p.department, p.age, p.gender,
    p.created_at, u.last_sign_in_at, u.email_confirmed_at is not null, public.has_role(p.id,'admin'),
    (select count(*) from public.bookings b where b.user_id=p.id),
    (select count(*) from public.wishlist w where w.user_id=p.id)
  from public.profiles p left join auth.users u on u.id=p.id
  order by u.last_sign_in_at desc nulls last;
end $$;
revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

create policy "admin update profiles" on public.profiles for update to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin read wishlist" on public.wishlist for select to authenticated
  using (public.has_role(auth.uid(),'admin'));
create policy "admin delete wishlist" on public.wishlist for delete to authenticated
  using (public.has_role(auth.uid(),'admin'));