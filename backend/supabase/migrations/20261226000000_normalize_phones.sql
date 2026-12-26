-- =============================================================================
-- One spelling per phone number
-- 0911223344, 251911223344 and +251911223344 are the same phone. They used to count as
-- different numbers, so a removed account could come back by writing its number differently.
--
-- If this stops with "duplicate key ... profiles_phone_unique_idx", two accounts already
-- share one phone. Nothing is changed; clear the phone of one of them and run it again.
-- =============================================================================

begin;

-- Same rules as backend/src/shared/phone.ts. Unknown formats are returned unchanged.
create or replace function public.normalize_phone(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when c ~ '^(\+?2510?|0)?[1-9][0-9]{8}$' then '+251' || right(c, 9)
    else c
  end
  from (select regexp_replace(regexp_replace(value, '[\s-]', '', 'g'), '^00', '+') as c) as compact;
$$;

create or replace function public.normalize_profile_phone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.phone := public.normalize_phone(new.phone);
  return new;
end;
$$;

drop trigger if exists profiles_normalize_phone on public.profiles;
create trigger profiles_normalize_phone
  before insert or update of phone on public.profiles
  for each row execute function public.normalize_profile_phone();

update public.profiles set phone = phone
  where phone is distinct from public.normalize_phone(phone);

-- Unchanged except for the normalize_phone call, so the removed-account check compares like with like.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
  raw_phone      text := public.normalize_phone(new.raw_user_meta_data ->> 'phone');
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

commit;
