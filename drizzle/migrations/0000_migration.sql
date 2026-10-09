
create extension if not exists pgcrypto with schema extensions;

-- roles
create type public.app_role as enum ('admin','user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique(user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "read own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  account_type text not null default 'student' check (account_type in ('student','faculty','guest')),
  roll_number text,
  course text default '',
  department text default '',
  age int,
  gender text,
  avatar text default '',
  phone_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_email_uniq on public.profiles (lower(email)) where email is not null;
create unique index profiles_phone_uniq on public.profiles (phone) where phone is not null;
create unique index profiles_roll_uniq on public.profiles (upper(roll_number)) where roll_number is not null and roll_number <> '';
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select to authenticated using (auth.uid() = id or public.has_role(auth.uid(),'admin'));
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- protect server-controlled columns
create or replace function public.protect_profile_cols()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') then
    new.phone_verified := old.phone_verified;
    new.email := old.email;
    if new.phone is distinct from old.phone then
      new.phone_verified := false;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_protect before update on public.profiles for each row execute function public.protect_profile_cols();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, full_name, email, phone, account_type, roll_number, course, department)
  values (
    new.id,
    coalesce(m->>'full_name',''),
    lower(new.email),
    nullif(m->>'phone',''),
    case when m->>'account_type' in ('student','faculty','guest') then m->>'account_type' else 'student' end,
    nullif(m->>'roll_number',''),
    coalesce(m->>'course',''),
    coalesce(m->>'department','')
  );
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.is_verified(_uid uuid)
returns boolean language sql stable security definer set search_path = public, auth as $$
  select public.has_role(_uid,'admin') or exists(
    select 1 from public.profiles p join auth.users u on u.id = p.id
    where p.id = _uid and p.phone_verified and u.email_confirmed_at is not null)
$$;

-- events
create table public.events (
  id text primary key,
  data jsonb not null,
  is_free boolean not null default true,
  ticket_price int not null default 0,
  capacity int not null default 500,
  status text not null default 'active' check (status in ('active','draft','archived')),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;
grant all on public.events to service_role;
alter table public.events enable row level security;
create policy "public read active" on public.events for select to anon, authenticated using (status = 'active' or public.has_role(auth.uid(),'admin'));
create policy "admin insert" on public.events for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "admin update" on public.events for update to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admin delete" on public.events for delete to authenticated using (public.has_role(auth.uid(),'admin'));

-- bookings / passes
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  pass_id text not null unique,
  user_id uuid not null,
  event_id text not null references public.events(id) on delete cascade,
  pass jsonb not null,
  holder_name text not null default '',
  holder_roll text default '',
  holder_course text default '',
  holder_email text default '',
  holder_phone text default '',
  is_checked_in boolean not null default false,
  checked_in_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, event_id)
);
grant select, update on public.bookings to authenticated;
grant all on public.bookings to service_role;
alter table public.bookings enable row level security;
create policy "own or admin read" on public.bookings for select to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(),'admin'));
create policy "admin update" on public.bookings for update to authenticated using (public.has_role(auth.uid(),'admin'));

create or replace function public.book_event(_event_id text, _seat_zone text default null)
returns public.bookings language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  ev public.events;
  pr public.profiles;
  taken int;
  pid text;
  rec public.bookings;
begin
  if uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if not public.is_verified(uid) then raise exception 'VERIFICATION_REQUIRED'; end if;
  select * into ev from public.events where id = _event_id and status = 'active' for update;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if not ev.is_free or ev.ticket_price > 0 then raise exception 'PAID_BOOKING_DISABLED'; end if;
  if exists(select 1 from public.bookings where user_id = uid and event_id = _event_id) then raise exception 'ALREADY_BOOKED'; end if;
  select count(*) into taken from public.bookings where event_id = _event_id;
  if taken >= ev.capacity then raise exception 'SOLD_OUT'; end if;
  select * into pr from public.profiles where id = uid;
  pid := 'EH-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
  insert into public.bookings (pass_id, user_id, event_id, holder_name, holder_roll, holder_course, holder_email, holder_phone, pass)
  values (pid, uid, _event_id, coalesce(pr.full_name,''), coalesce(pr.roll_number,''), coalesce(pr.course,''), coalesce(pr.email,''), coalesce(pr.phone,''),
    jsonb_build_object(
      'id', pid, 'passId', pid,
      'eventTitle', ev.data->>'title',
      'eventSubtitle', coalesce(ev.data->>'subtitle', ev.data->>'categoryLabel'),
      'category', ev.data->>'categoryLabel',
      'dateStr', ev.data->>'dateStr',
      'timeStr', ev.data->>'time',
      'venue', ev.data->>'venue',
      'gateInfo', 'Main Gate A',
      'turnstileInfo', 'Turnstile ' || (1 + floor(random()*8))::int,
      'status', 'active',
      'badge', coalesce(ev.data->>'badge', 'Confirmed'),
      'passType', 'General Admission',
      'qrCodeSeed', pid,
      'seatZone', coalesce(_seat_zone, 'General Zone')))
  returning * into rec;
  insert into public.activity_logs (user_id, type, title, description, event_id, pass_id)
  values (uid, 'pass_claimed', 'Pass Claimed', 'Booked a free pass for ' || (ev.data->>'title'), _event_id, pid);
  return rec;
end $$;

-- public QR verification (minimal data)
create or replace function public.verify_pass(_pass_id text)
returns table(pass_id text, event_title text, holder_name text, is_checked_in boolean, valid boolean)
language sql stable security definer set search_path = public as $$
  select b.pass_id, e.data->>'title', regexp_replace(b.holder_name, '(\S)\S*$', '\1.'), b.is_checked_in, true
  from public.bookings b join public.events e on e.id = b.event_id where b.pass_id = _pass_id
$$;

-- wishlist
create table public.wishlist (
  user_id uuid not null,
  event_id text not null references public.events(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
grant select, insert, delete on public.wishlist to authenticated;
grant all on public.wishlist to service_role;
alter table public.wishlist enable row level security;
create policy "own wishlist read" on public.wishlist for select to authenticated using (auth.uid() = user_id);
create policy "own wishlist insert" on public.wishlist for insert to authenticated with check (auth.uid() = user_id and public.is_verified(auth.uid()));
create policy "own wishlist delete" on public.wishlist for delete to authenticated using (auth.uid() = user_id);

-- activity logs
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  type text not null,
  title text not null,
  description text not null default '',
  event_id text,
  pass_id text,
  created_at timestamptz not null default now()
);
grant select, insert on public.activity_logs to authenticated;
grant all on public.activity_logs to service_role;
alter table public.activity_logs enable row level security;
create policy "own logs read" on public.activity_logs for select to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(),'admin'));
create policy "own logs insert" on public.activity_logs for insert to authenticated with check (auth.uid() = user_id and type in ('view_event','wishlist_add','wishlist_remove','profile_updated','feedback_submitted','login','logout'));

-- feedback
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  event_id text,
  event_title text default '',
  student_name text default '',
  student_roll text default '',
  rating int not null check (rating between 1 and 5),
  category text not null default 'General',
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);
grant select, insert on public.feedback to authenticated;
grant all on public.feedback to service_role;
alter table public.feedback enable row level security;
create policy "insert own feedback" on public.feedback for insert to authenticated with check (auth.uid() = user_id);
create policy "read own or admin" on public.feedback for select to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(),'admin'));

-- admin passcode
create table public.admin_settings (
  id int primary key default 1 check (id = 1),
  passcode_hash text not null,
  updated_at timestamptz not null default now()
);
grant all on public.admin_settings to service_role;
alter table public.admin_settings enable row level security;
insert into public.admin_settings (id, passcode_hash) values (1, extensions.crypt('trident1593', extensions.gen_salt('bf')));

create or replace function public.claim_admin(_passcode text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  select passcode_hash into h from public.admin_settings where id = 1;
  if h is null or extensions.crypt(_passcode, h) <> h then return false; end if;
  insert into public.user_roles (user_id, role) values (auth.uid(), 'admin') on conflict do nothing;
  return true;
end $$;

create or replace function public.change_admin_passcode(_current text, _new text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'FORBIDDEN'; end if;
  if char_length(_new) < 8 then raise exception 'PASSCODE_TOO_SHORT'; end if;
  select passcode_hash into h from public.admin_settings where id = 1;
  if extensions.crypt(_current, h) <> h then return false; end if;
  update public.admin_settings set passcode_hash = extensions.crypt(_new, extensions.gen_salt('bf')), updated_at = now() where id = 1;
  return true;
end $$;

-- phone OTP (server only)
create table public.phone_otps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  phone text not null,
  code_hash text not null,
  attempts int not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
grant all on public.phone_otps to service_role;
alter table public.phone_otps enable row level security;

revoke execute on function public.claim_admin(text) from anon;
revoke execute on function public.change_admin_passcode(text,text) from anon;
revoke execute on function public.book_event(text,text) from anon;
