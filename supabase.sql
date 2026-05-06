-- Barber booking app schema for Supabase
-- Run in Supabase SQL editor.

-- Extensions
create extension if not exists "pgcrypto";

-- Enums
create type public.user_role as enum ('admin', 'barber', 'user');
create type public.barber_status as enum ('pending', 'approved', 'rejected');
create type public.reservation_status as enum ('pending', 'accepted', 'refused', 'canceled');

-- Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'user',
  barber_status public.barber_status not null default 'pending',
  display_name text,
  location text,
  price integer,
  rating numeric(2, 1) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  barber_id uuid references public.profiles(id) on delete set null,
  start_time timestamptz not null,
  status public.reservation_status not null default 'pending',
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_role_status on public.profiles(role, barber_status);
create index if not exists idx_reservations_user on public.reservations(user_id);
create index if not exists idx_reservations_barber on public.reservations(barber_id);
create index if not exists idx_reservations_start_time on public.reservations(start_time);

-- Helper functions
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, barber_status, display_name)
  values (new.id, 'user', 'pending', split_part(new.email, '@', 1));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Prevent role escalation and self-approval
create or replace function public.check_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;

  if new.role = 'admin' then
    raise exception 'role escalation not allowed';
  end if;

  if new.barber_status in ('approved', 'rejected') and new.barber_status <> old.barber_status then
    raise exception 'barber status can only be set by admin';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_check_update on public.profiles;
create trigger profiles_check_update
  before update on public.profiles
  for each row execute procedure public.check_profile_update();

-- Validate barber on reservation insert
create or replace function public.validate_reservation_barber()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = new.barber_id
      and p.role = 'barber'
      and p.barber_status = 'approved'
  ) then
    raise exception 'barber is not approved';
  end if;
  return new;
end;
$$;

drop trigger if exists reservations_validate_barber on public.reservations;
create trigger reservations_validate_barber
  before insert on public.reservations
  for each row execute procedure public.validate_reservation_barber();

-- RLS
alter table public.profiles enable row level security;
alter table public.reservations enable row level security;

-- Profiles policies
create policy "profiles_select_approved_or_self"
  on public.profiles
  for select
  using (
    (role = 'barber' and barber_status = 'approved')
    or id = auth.uid()
    or public.is_admin()
  );

create policy "profiles_insert_self"
  on public.profiles
  for insert
  with check (id = auth.uid());

create policy "profiles_update_self"
  on public.profiles
  for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles_admin_all"
  on public.profiles
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- Reservations policies
create policy "reservations_select_owner_barber_admin"
  on public.reservations
  for select
  using (
    user_id = auth.uid()
    or barber_id = auth.uid()
    or public.is_admin()
  );

create policy "reservations_insert_user"
  on public.reservations
  for insert
  with check (user_id = auth.uid());

create policy "reservations_update_user"
  on public.reservations
  for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "reservations_update_barber"
  on public.reservations
  for update
  using (barber_id = auth.uid())
  with check (barber_id = auth.uid());

create policy "reservations_admin_all"
  on public.reservations
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- Admin seed (run after you create the user in Supabase Auth)
-- The SQL editor runs without auth context, so the trigger blocks role escalation.
-- Use this block to promote an email to admin, then re-enable the trigger.
-- Example: replace admin@example.com with your email.
--
-- begin;
-- alter table public.profiles disable trigger profiles_check_update;
-- update public.profiles
-- set role = 'admin', barber_status = 'approved'
-- where id = (select id from auth.users where email = 'admin@example.com');
-- alter table public.profiles enable trigger profiles_check_update;
-- commit;
