-- North coast property marketplace: initial database schema.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.

-- ---------------------------------------------------------------------------
-- Profiles: one row per agent or owner account (linked to Supabase Auth).
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  agency_name text,
  role text not null default 'agent' check (role in ('agent', 'owner', 'admin')),
  whatsapp text,
  languages text[] not null default '{es}',
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Create a profile automatically when someone signs up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, agency_name, whatsapp)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'agency_name',
    new.raw_user_meta_data ->> 'whatsapp'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Listings
-- ---------------------------------------------------------------------------
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'live'
    check (status in ('draft', 'live', 'under_offer', 'sold', 'rented')),
  deal_type text not null check (deal_type in ('sale', 'rent')),
  property_type text not null
    check (property_type in ('house', 'villa', 'apartment', 'condo', 'land', 'commercial', 'building', 'finca')),

  -- Price. price_usd is the price converted to US dollars, used for filters and sorting.
  price numeric(14, 2) not null check (price >= 0),
  currency text not null default 'USD' check (currency in ('USD', 'DOP')),
  price_usd numeric(14, 2) not null check (price_usd >= 0),
  price_negotiable boolean not null default false,

  -- Location
  town text not null,
  neighbourhood text,
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  location_approximate boolean not null default true,

  -- Size and rooms
  bedrooms smallint check (bedrooms >= 0),
  bathrooms numeric(4, 1) check (bathrooms >= 0),
  built_m2 numeric(10, 2) check (built_m2 >= 0),
  lot_m2 numeric(12, 2) check (lot_m2 >= 0),
  floors smallint check (floors >= 0),
  year_built smallint check (year_built between 1800 and 2100),
  kitchen_type text check (kitchen_type in ('open', 'closed', 'outdoor')),
  has_living_room boolean not null default false,
  has_dining_room boolean not null default false,
  furnished text check (furnished in ('furnished', 'semi', 'unfurnished')),

  -- Title and legal, stored as structured fields so buyers can filter on them.
  title_status text not null default 'unknown'
    check (title_status in ('certificate_deslinde', 'constancia_anotada', 'in_process', 'no_title', 'unknown')),
  title_in_seller_name boolean,
  confotur boolean not null default false,

  -- Costs
  hoa_monthly_usd numeric(10, 2) check (hoa_monthly_usd >= 0),
  rent_deposit numeric(12, 2) check (rent_deposit >= 0),
  rent_min_months smallint check (rent_min_months >= 0),

  -- Extras
  beach_distance_m integer check (beach_distance_m >= 0),
  amenities text[] not null default '{}',

  -- Text in both languages
  title_es text not null default '',
  title_en text not null default '',
  description_es text not null default '',
  description_en text not null default '',

  contact_whatsapp text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_confirmed_at timestamptz not null default now(),

  constraint listings_has_title check (length(title_es) > 0 or length(title_en) > 0)
);

create index listings_status_idx on public.listings (status);
create index listings_search_idx on public.listings (status, deal_type, town, price_usd);
create index listings_owner_idx on public.listings (owner_id);
create index listings_created_idx on public.listings (created_at desc);
create index listings_amenities_idx on public.listings using gin (amenities);

create table public.listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  storage_path text not null,
  sort smallint not null default 0,
  created_at timestamptz not null default now()
);

create index listing_photos_listing_idx on public.listing_photos (listing_id, sort);

-- Keep updated_at current.
create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger listings_updated_at before update on public.listings
  for each row execute function public.set_updated_at();
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security: anyone can read public listings; agents can only
-- change their own listings, photos and profile.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.listing_photos enable row level security;

create policy "Profiles are public" on public.profiles
  for select using (true);
-- The check stops anyone from making themselves an admin.
create policy "Users update their own profile" on public.profiles
  for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id and role <> 'admin');

create policy "Public listings are visible to everyone" on public.listings
  for select using (status <> 'draft' or (select auth.uid()) = owner_id);
create policy "Agents create their own listings" on public.listings
  for insert with check ((select auth.uid()) = owner_id);
create policy "Agents update their own listings" on public.listings
  for update using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Agents delete their own listings" on public.listings
  for delete using ((select auth.uid()) = owner_id);

create policy "Photos of visible listings are visible" on public.listing_photos
  for select using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and (l.status <> 'draft' or l.owner_id = (select auth.uid()))
    )
  );
create policy "Agents manage photos of their own listings" on public.listing_photos
  for all using (
    exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = (select auth.uid()))
  ) with check (
    exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = (select auth.uid()))
  );

-- ---------------------------------------------------------------------------
-- Photo storage: a public bucket. Each agent uploads into a folder named
-- after their user id, and can only add or delete files in that folder.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Agents upload photos to their own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Agents delete their own photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
