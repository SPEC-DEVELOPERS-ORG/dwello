-- =============================================================================
-- Dwello — inquiries and reports
-- =============================================================================

-- One open inquiry per renter per listing (prevents spam). After the owner
-- closes it, the renter can write again.
create unique index inquiries_one_open_per_renter_idx
  on public.inquiries (property_id, renter_id)
  where status in ('new', 'read');

-- Text searched by GET /admin/reports. PostgREST exposes it as a computed column.
create or replace function public.report_search_text(r public.reports)
returns text
language sql
stable
set search_path = ''
as $$
  select concat_ws(' ', r.details,
    (select p.title from public.properties p where p.id = r.property_id));
$$;

-- Backend (service role) only.
revoke execute on function public.report_search_text(public.reports) from public, anon, authenticated;
grant execute on function public.report_search_text(public.reports) to service_role;
