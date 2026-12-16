-- Explicit table permissions for the website.
-- Newer Supabase projects no longer grant these automatically, which makes
-- saving a listing fail with "permission denied". Row-level security (in 0001)
-- still decides which rows each person can see or change.
-- Safe to run more than once.

grant usage on schema public to anon, authenticated;

grant select on public.profiles, public.listings, public.listing_photos to anon, authenticated;
grant insert, update, delete on public.listings, public.listing_photos to authenticated;
grant update on public.profiles to authenticated;

-- Create a profile for any account that is missing one.
insert into public.profiles (id, full_name, agency_name, whatsapp)
select u.id, u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'agency_name', u.raw_user_meta_data ->> 'whatsapp'
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);
