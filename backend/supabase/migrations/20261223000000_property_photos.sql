-- =============================================================================
-- Dwello — listing photos
--
-- Files live in the public Storage bucket `property-images`; rows in
-- public.property_images keep the path and order (position 0 = cover photo).
-- The bucket is public for READS by URL only. There are no storage policies, so
-- uploads and deletes are possible only through the backend (service role).
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-images', 'property-images', true, 5242880, array['image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- A deferrable constraint is checked at the end of the statement instead of row
-- by row, so photos can swap positions in a single UPDATE.
alter table public.property_images
  drop constraint property_images_property_id_position_key,
  add constraint property_images_property_id_position_key
    unique (property_id, position) deferrable initially immediate;

-- -----------------------------------------------------------------------------
-- Anti-scam rule: adding or removing a photo of an approved listing sends it back
-- to admin review. Reordering photos that were already approved does not.
-- -----------------------------------------------------------------------------
create or replace function public.review_listing_on_photo_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.properties
     set status = 'pending_review'
   where id = coalesce(new.property_id, old.property_id)
     and status = 'active';
  return null;
end;
$$;

create trigger property_images_review_on_change
  after insert or delete on public.property_images
  for each row execute function public.review_listing_on_photo_change();

-- -----------------------------------------------------------------------------
-- Photo operations. Each one locks the listing row first, so simultaneous
-- requests cannot exceed the limit or produce gaps/duplicates in the order.
--   DW001 = photo limit reached
--   DW002 = the given ids are not exactly the listing's photos
-- -----------------------------------------------------------------------------
create or replace function public.add_property_image(p_property_id uuid, p_storage_path text)
returns setof public.property_images
language plpgsql
set search_path = ''
as $$
declare
  photo_count integer;
begin
  perform 1 from public.properties where id = p_property_id for update;

  select count(*) into photo_count from public.property_images where property_id = p_property_id;
  if photo_count >= 10 then
    raise exception 'A listing can have at most 10 photos' using errcode = 'DW001';
  end if;

  return query
    insert into public.property_images (property_id, storage_path, position)
    select p_property_id, p_storage_path, coalesce(max(i.position) + 1, 0)
      from public.property_images i
     where i.property_id = p_property_id
    returning *;
end;
$$;

-- Returns the storage path of the deleted photo, or null if it does not exist.
create or replace function public.delete_property_image(p_property_id uuid, p_image_id uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  deleted public.property_images%rowtype;
begin
  perform 1 from public.properties where id = p_property_id for update;

  delete from public.property_images
   where id = p_image_id and property_id = p_property_id
  returning * into deleted;
  if not found then
    return null;
  end if;

  -- Close the gap; if the cover was deleted, the next photo becomes the cover.
  update public.property_images
     set position = position - 1
   where property_id = p_property_id and position > deleted.position;

  return deleted.storage_path;
end;
$$;

create or replace function public.reorder_property_images(p_property_id uuid, p_image_ids uuid[])
returns void
language plpgsql
set search_path = ''
as $$
begin
  perform 1 from public.properties where id = p_property_id for update;

  if (select array_agg(i.id order by i.id) from public.property_images i where i.property_id = p_property_id)
     is distinct from
     (select array_agg(x.id order by x.id) from unnest(p_image_ids) as x(id)) then
    raise exception 'Send every photo id of the listing exactly once' using errcode = 'DW002';
  end if;

  update public.property_images i
     set position = x.ord - 1
    from unnest(p_image_ids) with ordinality as x(id, ord)
   where i.id = x.id and i.property_id = p_property_id;
end;
$$;

-- Functions are callable through the Supabase REST API by default: backend only.
revoke execute on function public.add_property_image(uuid, text)         from public, anon, authenticated;
revoke execute on function public.delete_property_image(uuid, uuid)      from public, anon, authenticated;
revoke execute on function public.reorder_property_images(uuid, uuid[])  from public, anon, authenticated;
grant execute on function public.add_property_image(uuid, text)          to service_role;
grant execute on function public.delete_property_image(uuid, uuid)       to service_role;
grant execute on function public.reorder_property_images(uuid, uuid[])   to service_role;
