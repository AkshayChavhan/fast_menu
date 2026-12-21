-- ============================================================================
-- GPS Guard: dine-in orders only from near the restaurant.
--
-- An owner marks where the restaurant is (latitude / longitude), switches the
-- guard on and picks how far from that point an order may be placed: 10 m,
-- 50 m, 100 m and so on. A guest's phone reports where it is when they place
-- a dine-in order; place_order() measures the distance and refuses an order
-- from further away. Takeaway orders are not checked (they are placed from
-- anywhere on purpose), and neither are orders a waiter takes for a guest.
--
--   gps_guard_enabled   the switch. Needs a location: a restaurant cannot
--                       turn it on without latitude and longitude.
--   gps_radius_m        how far from the restaurant an order may be placed,
--                       in metres.
--   latitude, longitude where the restaurant is. Not in restaurants_public:
--                       a guest's phone is told whether the guard is on and
--                       the radius, never the coordinates.
--
-- The check lives in place_order() rather than in the app, because guests call
-- the database with the public key and could skip the app. It still trusts
-- the position the phone reports, so it stops ordering from the sofa, not a
-- guest who deliberately fakes their location. The position is measured and
-- discarded: it is never stored.
--
-- Phone GPS is good to a few metres outdoors and 10-30 m indoors. The phone
-- also reports how accurate its fix is; up to 20 m of that is allowed on top
-- of the radius, so a guest sitting inside a 10 m guard is not turned away by
-- ordinary GPS wobble. Very small radii will still turn some guests away.
-- ============================================================================

alter table public.restaurants
  add column if not exists gps_guard_enabled boolean          not null default false,
  add column if not exists gps_radius_m      integer          not null default 50,
  add column if not exists latitude          double precision,
  add column if not exists longitude         double precision;

do $checks$
begin
  if not exists (select 1 from pg_constraint where conname = 'restaurants_gps_radius_m_check') then
    alter table public.restaurants add constraint restaurants_gps_radius_m_check
      check (gps_radius_m between 5 and 2000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'restaurants_latitude_check') then
    alter table public.restaurants add constraint restaurants_latitude_check
      check (latitude between -90 and 90);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'restaurants_longitude_check') then
    alter table public.restaurants add constraint restaurants_longitude_check
      check (longitude between -180 and 180);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'restaurants_location_pair_check') then
    alter table public.restaurants add constraint restaurants_location_pair_check
      check ((latitude is null) = (longitude is null));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'restaurants_gps_guard_needs_location_check') then
    alter table public.restaurants add constraint restaurants_gps_guard_needs_location_check
      check (not gps_guard_enabled or latitude is not null);
  end if;
end
$checks$;

-- The menu tells a guest's phone whether to ask for their location, and how
-- far they may be. Added at the end, the one change CREATE OR REPLACE VIEW
-- allows without dropping it. The coordinates are deliberately left out.
create or replace view public.restaurants_public as
  select id, name, slug, description, logo_url, currency, default_locale, locales,
         timezone, ordering_enabled, ordering_paused, pause_message,
         table_qr_enabled, kds_enabled, allow_takeaway, google_review_url,
         created_at, updated_at,
         public.restaurant_plan(id) = 'pro' as hide_branding,
         hero_video_url,
         gps_guard_enabled,
         gps_radius_m
    from public.restaurants
   where public.restaurant_is_live(id);

grant select on public.restaurants_public to anon, authenticated;

-- Great-circle distance in metres between two points (haversine).
create or replace function public.distance_m(
  lat1 double precision, lng1 double precision,
  lat2 double precision, lng2 double precision
)
returns double precision language sql immutable parallel safe as $$
  select 2 * 6371000 * asin(least(1, sqrt(
           power(sin(radians(lat2 - lat1) / 2), 2)
         + cos(radians(lat1)) * cos(radians(lat2))
           * power(sin(radians(lng2 - lng1) / 2), 2)
         )))
$$;

-- place_order() gains the guest's position. The old seven-argument version is
-- dropped, not left beside it: it would be callable with the public key and
-- would skip the guard.
drop function if exists public.place_order(text, text, text, text, jsonb, text, text);

create or replace function public.place_order(
  p_slug text, p_table_token text, p_service_type text, p_note text,
  p_items jsonb, p_device_key text, p_locale text,
  p_lat double precision default null,
  p_lng double precision default null,
  p_accuracy_m double precision default null
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r      public.restaurants%rowtype;
  t      public.tables%rowtype;
  oid    uuid;
  v_code text;
  stype  text;
  n      int;
  recent int;
  dist   double precision;
  slack  double precision;
begin
  select * into r from public.restaurants where slug = p_slug;
  if r.id is null or not public.restaurant_is_live(r.id) then
    raise exception 'This menu is not taking orders' using errcode = 'P0001';
  end if;
  -- Plan gate. Same wording as the switched-off case: a guest should not be
  -- told about the restaurant's billing.
  if public.restaurant_plan(r.id) <> 'pro' then
    raise exception 'Ordering is not available at this restaurant' using errcode = 'P0001';
  end if;
  if not r.ordering_enabled then
    raise exception 'Ordering is not available at this restaurant' using errcode = 'P0001';
  end if;
  if r.ordering_paused then
    raise exception '%', coalesce(r.pause_message, 'Ordering is paused right now. Please ask a member of staff.')
      using errcode = 'P0001';
  end if;

  stype := coalesce(nullif(p_service_type, ''), 'dine_in');
  if stype not in ('dine_in', 'takeaway') then
    raise exception 'Unknown service type' using errcode = '22023';
  end if;
  if stype = 'takeaway' and not r.allow_takeaway then
    raise exception 'Takeaway orders are not available here' using errcode = '22023';
  end if;

  -- GPS Guard. Before anything is written, so a refused order changes nothing
  -- (including the guest's previous unapproved order). A NaN or infinite
  -- coordinate fails the range test, as NaN sorts above every number.
  if r.gps_guard_enabled and stype = 'dine_in' then
    if p_lat is null or p_lng is null
       or not (p_lat between -90 and 90) or not (p_lng between -180 and 180) then
      raise exception 'Turn on location access so we can confirm you are at the restaurant, then try again.'
        using errcode = 'P0001';
    end if;
    dist  := public.distance_m(r.latitude, r.longitude, p_lat, p_lng);
    slack := least(greatest(coalesce(p_accuracy_m, 0), 0), 20);
    if dist > r.gps_radius_m + slack then
      raise exception 'You need to be at the restaurant to order: within % m, and you look to be about % m away.',
        r.gps_radius_m, round(dist)
        using errcode = 'P0001';
    end if;
  end if;

  -- An unknown or retired table token is not fatal: the waiter sets the table.
  if nullif(p_table_token, '') is not null then
    select * into t from public.tables
     where restaurant_id = r.id and qr_token = p_table_token and is_active;
  end if;

  -- Flood control per restaurant.
  select count(*) into recent from public.orders
   where restaurant_id = r.id and status = 'placed' and created_at > now() - interval '1 hour';
  if recent >= 200 then
    raise exception 'The restaurant is receiving too many orders right now. Please ask a member of staff.'
      using errcode = 'P0001';
  end if;

  -- One unapproved order per browser: a new one replaces the old.
  if nullif(p_device_key, '') is not null then
    update public.orders set status = 'cancelled'
     where restaurant_id = r.id and device_key = p_device_key and status = 'placed';
  end if;

  v_code := public.generate_order_code(r.id);
  insert into public.orders
    (restaurant_id, code, status, source, service_type, table_id, note, currency, locale, device_key)
  values
    (r.id, v_code, 'placed', 'customer', stype, t.id,
     nullif(left(trim(coalesce(p_note, '')), 300), ''), r.currency,
     nullif(left(p_locale, 10), ''), nullif(left(p_device_key, 80), ''))
  returning id into oid;

  n := public.insert_order_items(r.id, oid, p_items);

  insert into public.order_events (order_id, restaurant_id, actor_id, kind, details)
  values (oid, r.id, null, 'placed', jsonb_build_object('items', n, 'source', 'customer'));

  return jsonb_build_object('id', oid, 'code', v_code, 'restaurant_id', r.id, 'table_label', t.label);
end;
$$;

revoke all on function public.distance_m(double precision, double precision, double precision, double precision) from public;
grant execute on function public.distance_m(double precision, double precision, double precision, double precision) to anon, authenticated;
revoke all on function public.place_order(text, text, text, text, jsonb, text, text, double precision, double precision, double precision) from public;
grant execute on function public.place_order(text, text, text, text, jsonb, text, text, double precision, double precision, double precision) to anon, authenticated;
