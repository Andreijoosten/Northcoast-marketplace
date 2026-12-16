-- Admin moderation: lets an admin hide or delete any listing and suspend an agent.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- New columns
-- ---------------------------------------------------------------------------
-- A listing an admin has hidden. Only an admin can change this.
alter table public.listings add column if not exists admin_hidden boolean not null default false;
-- A suspended account: its listings disappear from the site and it cannot post or edit.
alter table public.profiles add column if not exists suspended boolean not null default false;

-- ---------------------------------------------------------------------------
-- Helper checks
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin' and not suspended
  );
$$;

create or replace function public.is_suspended(user_id uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select coalesce((select suspended from public.profiles where id = user_id), false);
$$;

-- ---------------------------------------------------------------------------
-- Only an admin (or the SQL editor) can change role, suspended and admin_hidden.
-- In the SQL editor there is no signed-in user, so auth.uid() is null.
-- ---------------------------------------------------------------------------
create or replace function public.protect_profile_admin_fields()
returns trigger
language plpgsql
as $$
begin
  if (select auth.uid()) is not null and not public.is_admin() then
    new.role = old.role;
    new.suspended = old.suspended;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_admin_fields on public.profiles;
create trigger profiles_protect_admin_fields before update on public.profiles
  for each row execute function public.protect_profile_admin_fields();

create or replace function public.protect_listing_admin_fields()
returns trigger
language plpgsql
as $$
begin
  if (select auth.uid()) is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.admin_hidden = false;
    else
      new.admin_hidden = old.admin_hidden;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists listings_protect_admin_fields on public.listings;
create trigger listings_protect_admin_fields before insert or update on public.listings
  for each row execute function public.protect_listing_admin_fields();

-- ---------------------------------------------------------------------------
-- Row-level security, replacing the rules from 0001
-- ---------------------------------------------------------------------------
drop policy if exists "Users update their own profile" on public.profiles;
drop policy if exists "Users update their own profile, admins update anyone" on public.profiles;
create policy "Users update their own profile, admins update anyone" on public.profiles
  for update using ((select auth.uid()) = id or public.is_admin())
  with check ((select auth.uid()) = id or public.is_admin());

drop policy if exists "Public listings are visible to everyone" on public.listings;
drop policy if exists "Agents create their own listings" on public.listings;
drop policy if exists "Agents update their own listings" on public.listings;
drop policy if exists "Agents delete their own listings" on public.listings;

create policy "Public listings are visible to everyone" on public.listings
  for select using (
    (status <> 'draft' and not admin_hidden and not public.is_suspended(owner_id))
    or (select auth.uid()) = owner_id
    or public.is_admin()
  );
create policy "Agents create their own listings" on public.listings
  for insert with check ((select auth.uid()) = owner_id and not public.is_suspended(owner_id));
create policy "Agents update their own listings" on public.listings
  for update using (
    ((select auth.uid()) = owner_id and not public.is_suspended(owner_id)) or public.is_admin()
  ) with check (
    ((select auth.uid()) = owner_id and not public.is_suspended(owner_id)) or public.is_admin()
  );
create policy "Agents delete their own listings" on public.listings
  for delete using ((select auth.uid()) = owner_id or public.is_admin());

-- Photos follow their listing: if you can see the listing, you can see its photos.
drop policy if exists "Photos of visible listings are visible" on public.listing_photos;
create policy "Photos of visible listings are visible" on public.listing_photos
  for select using (exists (select 1 from public.listings l where l.id = listing_id));

drop policy if exists "Admins manage all photos" on public.listing_photos;
create policy "Admins manage all photos" on public.listing_photos
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins delete any photo file" on storage.objects;
create policy "Admins delete any photo file" on storage.objects
  for delete to authenticated
  using (bucket_id = 'listing-photos' and public.is_admin());

-- ---------------------------------------------------------------------------
-- Accounts list for the admin screen (includes email, which is not public).
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_accounts()
returns table (
  id uuid,
  email text,
  full_name text,
  agency_name text,
  role text,
  suspended boolean,
  created_at timestamptz,
  listing_count bigint
)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only';
  end if;
  return query
    select p.id, u.email::text, p.full_name, p.agency_name, p.role, p.suspended, p.created_at,
           (select count(*) from public.listings l where l.owner_id = p.id)
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;

revoke all on function public.admin_list_accounts() from public, anon;
grant execute on function public.admin_list_accounts() to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_suspended(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Make yourself an admin: change the email below to the one you log in with,
-- then run just this line (or run the whole file again).
-- ---------------------------------------------------------------------------
update public.profiles set role = 'admin'
where id in (select id from auth.users where email = 'andreijoosten@gmail.com');
