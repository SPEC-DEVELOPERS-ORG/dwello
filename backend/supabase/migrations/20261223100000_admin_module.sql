-- =============================================================================
-- Dwello — admin module
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Review queue: when a listing was last sent to review (oldest first)
-- -----------------------------------------------------------------------------
alter table public.properties add column submitted_at timestamptz;

update public.properties set submitted_at = updated_at where status = 'pending_review';

create or replace function public.set_property_submitted_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'pending_review'
     and (tg_op = 'INSERT' or old.status is distinct from 'pending_review') then
    new.submitted_at = now();
  end if;
  return new;
end;
$$;

create trigger properties_set_submitted_at
  before insert or update on public.properties
  for each row execute function public.set_property_submitted_at();

create index properties_review_queue_idx
  on public.properties (submitted_at)
  where status = 'pending_review';

-- A photo change now also touches listings that are already waiting for review
-- (updated_at changes), so an admin cannot approve photos they have not seen.
create or replace function public.review_listing_on_photo_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.properties
     set status = 'pending_review'
   where id = coalesce(new.property_id, old.property_id)
     and status in ('active', 'pending_review');
  return null;
end;
$$;

-- -----------------------------------------------------------------------------
-- Accountability: which admin verified or removed an account
-- -----------------------------------------------------------------------------
alter table public.profiles
  add column verified_by uuid references public.profiles (id) on delete restrict,
  add column deleted_by  uuid references public.profiles (id) on delete restrict;

-- -----------------------------------------------------------------------------
-- Admin search
-- -----------------------------------------------------------------------------
-- Text searched by GET /admin/properties. PostgREST exposes it as a computed column.
create or replace function public.admin_search_text(p public.properties)
returns text
language sql
stable
set search_path = ''
as $$
  select concat_ws(' ', p.title, p.sub_city, p.area,
    (select c.name from public.cities c where c.id = p.city_id),
    (select o.full_name from public.profiles o where o.id = p.owner_id));
$$;

-- Profiles with the email from Supabase Auth, for the admin user directory.
create view public.admin_users as
  select p.id, u.email, p.full_name, p.phone, p.role, p.is_verified, p.verified_at,
         p.deleted_at, p.deletion_reason, p.created_at,
         concat_ws(' ', p.full_name, u.email, p.phone) as search_text
    from public.profiles p
    join auth.users u on u.id = p.id;

-- Contains personal data: backend (service role) only.
revoke all on public.admin_users from public, anon, authenticated;
grant select on public.admin_users to service_role;
revoke execute on function public.admin_search_text(public.properties) from public, anon, authenticated;
grant execute on function public.admin_search_text(public.properties) to service_role;
