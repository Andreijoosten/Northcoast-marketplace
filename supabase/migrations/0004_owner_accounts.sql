-- Private owner accounts: people who sell or rent out their own property
-- (not agents) can sign up as an "owner". Their listings show "Private owner".
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe to run more than once.

-- New accounts get the type chosen on the sign-up form (owner or agent).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, agency_name, whatsapp, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'agency_name',
    new.raw_user_meta_data ->> 'whatsapp',
    case when new.raw_user_meta_data ->> 'account_type' = 'owner' then 'owner' else 'agent' end
  );
  return new;
end;
$$;

-- People can switch their own account between owner and agent in "My profile".
-- Only an admin (or the SQL editor) can make someone an admin or suspend them.
create or replace function public.protect_profile_admin_fields()
returns trigger
language plpgsql
as $$
begin
  if (select auth.uid()) is not null and not public.is_admin() then
    if not (old.role in ('agent', 'owner') and new.role in ('agent', 'owner')) then
      new.role = old.role;
    end if;
    new.suspended = old.suspended;
  end if;
  return new;
end;
$$;
