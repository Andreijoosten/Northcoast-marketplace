-- Automatic listing import: agents connect their CRM (AlterEstate, EasyBroker,
-- Wasi), an XML feed, or their own website, and their listings are copied here
-- and kept in sync every day.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- Import sources: one row per connection an agent sets up.
-- ---------------------------------------------------------------------------
create table if not exists public.listing_sources (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('alterestate', 'easybroker', 'wasi', 'xml_feed', 'website')),
  label text,
  -- Feed or website address (xml_feed, website).
  url text,
  -- CRM token or API key (alterestate, easybroker, wasi). Only the owner can read it.
  api_key text,
  -- Wasi company id.
  account_id text,
  -- Imported listings go live straight away, or wait as drafts for the agent to check.
  publish_mode text not null default 'live' check (publish_mode in ('live', 'draft')),
  active boolean not null default true,
  last_run_at timestamptz,
  last_success_at timestamptz,
  last_status text check (last_status in ('ok', 'error', 'partial')),
  last_message text,
  last_counts jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists listing_sources_owner_idx on public.listing_sources (owner_id);

drop trigger if exists listing_sources_updated_at on public.listing_sources;
create trigger listing_sources_updated_at before update on public.listing_sources
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Listings remember where they were imported from.
-- ---------------------------------------------------------------------------
alter table public.listings add column if not exists source_id uuid references public.listing_sources (id) on delete set null;
alter table public.listings add column if not exists external_id text;
alter table public.listings add column if not exists external_url text;
alter table public.listings add column if not exists import_hash text;
-- Imported without a price, town or deal type: kept as a draft until the agent fills it in.
alter table public.listings add column if not exists needs_review boolean not null default false;
-- The agent edited an imported listing here, so the import no longer changes it.
alter table public.listings add column if not exists import_locked boolean not null default false;

create unique index if not exists listings_source_external_idx
  on public.listings (source_id, external_id);

-- ---------------------------------------------------------------------------
-- Row-level security: agents see and manage only their own sources.
-- ---------------------------------------------------------------------------
alter table public.listing_sources enable row level security;

drop policy if exists "Owners read their sources" on public.listing_sources;
create policy "Owners read their sources" on public.listing_sources
  for select using ((select auth.uid()) = owner_id or public.is_admin());

drop policy if exists "Owners add sources" on public.listing_sources;
create policy "Owners add sources" on public.listing_sources
  for insert with check ((select auth.uid()) = owner_id and not public.is_suspended(owner_id));

drop policy if exists "Owners change their sources" on public.listing_sources;
create policy "Owners change their sources" on public.listing_sources
  for update using ((select auth.uid()) = owner_id and not public.is_suspended(owner_id))
  with check ((select auth.uid()) = owner_id and not public.is_suspended(owner_id));

drop policy if exists "Owners remove their sources" on public.listing_sources;
create policy "Owners remove their sources" on public.listing_sources
  for delete using ((select auth.uid()) = owner_id or public.is_admin());

-- ---------------------------------------------------------------------------
-- Permissions. The daily import runs with the secret key (service_role), which
-- new Supabase projects also no longer grant automatically.
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.listing_sources to authenticated;
grant usage on schema public to service_role;
grant all on public.profiles, public.listings, public.listing_photos, public.listing_sources to service_role;
