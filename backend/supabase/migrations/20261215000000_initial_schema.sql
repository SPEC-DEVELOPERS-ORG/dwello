-- =============================================================================
-- Dwello — initial schema
--
-- Access model: all reads/writes go through the Express backend, which uses the
-- Supabase service role (bypasses RLS). RLS is ENABLED on every table with NO
-- policies, so the anon/authenticated keys cannot read or write these tables
-- directly via the Supabase REST API. Authorization lives in the backend.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type public.user_role as enum ('renter', 'owner', 'admin');

create type public.property_type as enum (
  'apartment', 'condominium', 'house', 'villa', 'studio', 'room'
);

create type public.property_status as enum (
  'draft',           -- owner is still editing
  'pending_review',  -- submitted, waiting for admin approval
  'active',          -- approved and publicly visible
  'rented',          -- no longer available
  'rejected',        -- rejected by admin (see rejection_reason)
  'archived'         -- hidden by owner
);

create type public.inquiry_status as enum ('new', 'read', 'closed');

create type public.report_reason as enum (
  'scam', 'fake_photos', 'wrong_price', 'not_available', 'duplicate', 'other'
);

create type public.report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- cities (reference data, keeps location filters consistent)
-- -----------------------------------------------------------------------------
create table public.cities (
  id         smallint generated always as identity primary key,
  name       text not null unique,
  region     text not null,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.cities (name, region) values
  ('Addis Ababa', 'Addis Ababa'),
  ('Adama',       'Oromia'),
  ('Jimma',       'Oromia'),
  ('Hawassa',     'Sidama'),
  ('Bahir Dar',   'Amhara'),
  ('Gondar',      'Amhara'),
  ('Dire Dawa',   'Dire Dawa'),
  ('Mekelle',     'Tigray');

-- -----------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- -----------------------------------------------------------------------------
-- Accounts are never hard-deleted: they are soft-deleted (deleted_at) so that
-- evidence (listings, reports) is kept and the same email/phone cannot be used
-- to sign up again. `on delete restrict` blocks accidental hard deletes.
create table public.profiles (
  id              uuid primary key references auth.users (id) on delete restrict,
  full_name       text not null default '' check (char_length(full_name) <= 120),
  phone           text check (phone is null or phone ~ '^\+?[0-9]{9,15}$'),
  role            public.user_role not null default 'renter',
  is_verified     boolean not null default false,  -- owner identity verified by an admin
  verified_at     timestamptz,
  avatar_path     text,                            -- Supabase Storage object path
  deleted_at      timestamptz,                     -- set = account removed / banned
  deletion_reason text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index profiles_role_idx on public.profiles (role) where deleted_at is null;
-- One account per phone number (including deleted accounts, so they can't return).
create unique index profiles_phone_unique_idx on public.profiles (phone) where phone is not null;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create a profile automatically when a user signs up.
-- Users may choose 'renter' or 'owner' at sign-up (raw_user_meta_data.role);
-- 'admin' can never be self-assigned.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
  raw_phone      text := new.raw_user_meta_data ->> 'phone';
  phone_owner    public.profiles%rowtype;
begin
  if raw_phone !~ '^\+?[0-9]{9,15}$' then
    raw_phone := null;  -- invalid phone must not block sign-up; it is simply not saved
  end if;

  if raw_phone is not null then
    select * into phone_owner from public.profiles where phone = raw_phone;
    if found and phone_owner.deleted_at is not null then
      -- A removed/banned account cannot come back with the same phone number.
      raise exception 'This phone number belongs to a removed account'
        using errcode = 'P0001';
    elsif found then
      raw_phone := null;  -- already used by an active account; user can add a phone later
    end if;
  end if;

  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    raw_phone,
    case when requested_role = 'owner'
         then 'owner'::public.user_role
         else 'renter'::public.user_role end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- A soft-deleted account can never be restored (deleted_at is permanent).
create or replace function public.protect_profile_deletion()
returns trigger
language plpgsql
as $$
begin
  if old.deleted_at is not null and new.deleted_at is distinct from old.deleted_at then
    raise exception 'A removed account cannot be restored';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_deletion
  before update of deleted_at on public.profiles
  for each row execute function public.protect_profile_deletion();

-- -----------------------------------------------------------------------------
-- properties
-- -----------------------------------------------------------------------------
create table public.properties (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null references public.profiles (id) on delete restrict,

  title            text not null check (char_length(title) between 5 and 120),
  description      text not null default '' check (char_length(description) <= 5000),
  property_type    public.property_type not null,

  -- Location
  city_id          smallint not null references public.cities (id),
  sub_city         text,      -- e.g. Bole, Kirkos, Yeka
  area             text,      -- woreda / neighbourhood / landmark
  latitude         numeric(9, 6) check (latitude between -90 and 90),
  longitude        numeric(9, 6) check (longitude between -180 and 180),

  -- Price (ETB per month)
  monthly_rent     numeric(12, 2) not null check (monthly_rent > 0),
  currency         char(3) not null default 'ETB',
  deposit_amount   numeric(12, 2) check (deposit_amount >= 0),

  -- Details
  bedrooms         smallint not null default 0 check (bedrooms between 0 and 50),
  bathrooms        smallint not null default 0 check (bathrooms between 0 and 50),
  area_sqm         numeric(8, 2) check (area_sqm > 0),
  is_furnished     boolean not null default false,
  amenities        text[] not null default '{}',  -- e.g. {water_tank, parking, wifi}
  available_from   date,

  -- Moderation: every listing must be approved by an admin before going live.
  status           public.property_status not null default 'draft',
  rejection_reason text,
  reviewed_by      uuid references public.profiles (id) on delete restrict,  -- admin
  reviewed_at      timestamptz,
  published_at     timestamptz,

  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  constraint properties_lat_lng_pair
    check ((latitude is null) = (longitude is null)),
  constraint properties_rejection_reason_required
    check (status <> 'rejected' or rejection_reason is not null),
  constraint properties_review_required
    check (status not in ('active', 'rejected') or (reviewed_by is not null and reviewed_at is not null)),
  constraint properties_published_at_required
    check (status <> 'active' or published_at is not null)
);

-- Public search: active listings filtered by city, then price.
create index properties_search_idx
  on public.properties (city_id, monthly_rent)
  where status = 'active';
create index properties_active_recent_idx
  on public.properties (published_at desc)
  where status = 'active';
create index properties_owner_idx on public.properties (owner_id);
create index properties_status_idx on public.properties (status);  -- admin review queue

create trigger properties_set_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

-- Moderation rules enforced in the database (defence in depth on top of the backend):
--  * only an admin can approve (active) or reject a listing
--  * a removed/banned owner cannot submit or publish listings
create or replace function public.enforce_property_moderation()
returns trigger
language plpgsql
as $$
begin
  if new.status in ('active', 'rejected')
     and (tg_op = 'INSERT' or new.status is distinct from old.status
          or new.reviewed_by is distinct from old.reviewed_by) then
    if not exists (
      select 1 from public.profiles
      where id = new.reviewed_by and role = 'admin' and deleted_at is null
    ) then
      raise exception 'Only an admin can approve or reject a listing';
    end if;
  end if;

  if new.status in ('pending_review', 'active') and exists (
    select 1 from public.profiles where id = new.owner_id and deleted_at is not null
  ) then
    raise exception 'Owner account has been removed';
  end if;

  return new;
end;
$$;

create trigger properties_enforce_moderation
  before insert or update on public.properties
  for each row execute function public.enforce_property_moderation();

-- When an account is soft-deleted, hide all of its listings immediately.
create or replace function public.archive_listings_of_deleted_owner()
returns trigger
language plpgsql
as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    update public.properties
       set status = 'archived'
     where owner_id = new.id
       and status in ('draft', 'pending_review', 'active');
  end if;
  return new;
end;
$$;

create trigger profiles_archive_listings_on_delete
  after update of deleted_at on public.profiles
  for each row execute function public.archive_listings_of_deleted_owner();

-- -----------------------------------------------------------------------------
-- property_images (files live in Supabase Storage)
-- -----------------------------------------------------------------------------
create table public.property_images (
  id           uuid primary key default gen_random_uuid(),
  property_id  uuid not null references public.properties (id) on delete cascade,
  storage_path text not null,
  position     smallint not null default 0 check (position >= 0),  -- 0 = cover photo
  created_at   timestamptz not null default now(),
  unique (property_id, position)
);

-- -----------------------------------------------------------------------------
-- inquiries (renter contacts owner about a listing)
-- -----------------------------------------------------------------------------
create table public.inquiries (
  id          uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  renter_id   uuid not null references public.profiles (id) on delete cascade,
  message     text not null check (char_length(message) between 1 and 2000),
  status      public.inquiry_status not null default 'new',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index inquiries_property_idx on public.inquiries (property_id, created_at desc);
create index inquiries_renter_idx on public.inquiries (renter_id, created_at desc);

create trigger inquiries_set_updated_at
  before update on public.inquiries
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- reports (anti-scam: users flag suspicious listings, admins review)
-- -----------------------------------------------------------------------------
create table public.reports (
  id              uuid primary key default gen_random_uuid(),
  property_id     uuid not null references public.properties (id) on delete restrict,  -- keep evidence
  reporter_id     uuid references public.profiles (id) on delete set null,
  reason          public.report_reason not null,
  details         text check (char_length(details) <= 2000),
  status          public.report_status not null default 'open',
  reviewed_by     uuid references public.profiles (id) on delete set null,
  reviewed_at     timestamptz,
  resolution_note text,
  created_at      timestamptz not null default now()
);

-- One open report per user per listing (prevents spam).
create unique index reports_one_open_per_user_idx
  on public.reports (property_id, reporter_id)
  where status in ('open', 'reviewing');
create index reports_queue_idx on public.reports (status, created_at);

-- -----------------------------------------------------------------------------
-- favorites (saved / compare list)
-- -----------------------------------------------------------------------------
create table public.favorites (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, property_id)
);

create index favorites_property_idx on public.favorites (property_id);

-- -----------------------------------------------------------------------------
-- Row Level Security: deny direct client access (backend uses service role)
-- -----------------------------------------------------------------------------
alter table public.cities          enable row level security;
alter table public.profiles        enable row level security;
alter table public.properties      enable row level security;
alter table public.property_images enable row level security;
alter table public.inquiries       enable row level security;
alter table public.reports         enable row level security;
alter table public.favorites       enable row level security;
