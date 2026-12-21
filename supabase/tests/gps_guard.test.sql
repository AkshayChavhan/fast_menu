-- Tests for GPS Guard in place_order() and distance_m() from
-- ../migrations/20260924004400_gps_guard.sql. Run with ../../scripts/test-sql.sh.

\pset tuples_only on
\pset format unaligned

\set REST  'cccccccc-0000-0000-0000-0000000000a1'
\set OWNER 'cccccccc-1111-1111-1111-1111111111a1'
\set CAT   'dddddddd-0000-0000-0000-0000000000a1'
\set CHAI  'dddddddd-0000-0000-0000-0000000000a2'

drop trigger if exists order_items_recalc on public.order_items;
create trigger order_items_recalc
  after insert or update or delete on public.order_items
  for each row execute function public.order_items_recalc();
drop trigger if exists orders_recalc_session on public.orders;
create trigger orders_recalc_session
  after insert or update of status, subtotal_cents, session_id or delete on public.orders
  for each row execute function public.orders_recalc_session();

\echo ''
\echo '=== distance_m ==='
select public.assert(public.distance_m(19.0, 73.0, 19.0, 73.0) = 0, 'the same point is 0 m apart');
-- One degree of latitude is about 111.2 km.
select public.assert(
  abs(public.distance_m(19.0, 73.0, 20.0, 73.0) - 111195) < 200,
  'a degree of latitude is about 111 km');
-- 0.0009 degrees of latitude is about 100 m.
select public.assert(
  abs(public.distance_m(19.0, 73.0, 19.0009, 73.0) - 100) < 1,
  'a short hop is measured in metres');
select public.assert(
  abs(public.distance_m(19.0, 73.0, 19.0, 73.0009) - public.distance_m(19.0, 73.0, 19.0009, 73.0)) > 3,
  'a degree of longitude is shorter than one of latitude away from the equator');
select public.assert(
  public.distance_m(10, 20, 30, 40) = public.distance_m(30, 40, 10, 20),
  'distance is symmetric');

\echo ''
\echo '=== setup: a restaurant at 19.0, 73.0 with the guard on at 50 m ==='
insert into public.restaurants
  (id, owner_id, name, slug, is_published, trial_status, currency, ordering_enabled, allow_takeaway,
   gps_guard_enabled, gps_radius_m, latitude, longitude)
values (:'REST', :'OWNER', 'Near Cafe', 'near-cafe', true, 'active', 'INR', true, true,
        true, 50, 19.0, 73.0);
insert into public.categories (id, restaurant_id, name) values (:'CAT', :'REST', 'All day');
insert into public.dishes (id, restaurant_id, category_id, name, price_cents, is_available)
values (:'CHAI', :'REST', :'CAT', 'Chai', 4000, true);

create temp table lines as
select '[{"dish_id": "dddddddd-0000-0000-0000-0000000000a2", "quantity": 1}]'::jsonb as j;

-- 0.0002 degrees of latitude is about 22 m; 0.0009 about 100 m.
-- Runs a statement and answers 'ok' or "<sqlstate>: <message>", so a test can
-- assert on a refusal without the failure path being swallowed by its own
-- handler.
create function pg_temp.attempt(stmt text) returns text language plpgsql as $f$
begin
  execute stmt;
  return 'ok';
exception when others then
  return sqlstate || ': ' || sqlerrm;
end
$f$;

-- Place a dine-in (or other) order from a given spot; 'ok' or the refusal.
create function pg_temp.order_at(device text, lat text, lng text, acc text, stype text default 'dine_in')
returns text language sql as $f$
  select pg_temp.attempt(format(
    $q$select public.place_order('near-cafe', null, %L, '', %L::jsonb, %L, 'en', %s, %s, %s)$q$,
    stype, (select j::text from lines), device, lat, lng, acc))
$f$;

-- 0.0002 degrees of latitude is about 22 m; 0.0009 about 100 m.
\echo ''
\echo '=== dine-in orders ==='
select public.assert(pg_temp.order_at('dev-1', '19.0002', '73.0', '5') = 'ok',
  'a guest 22 m away is inside a 50 m radius');
select public.assert(pg_temp.order_at('dev-2', '19.00045', '73.0', '5') = 'ok',
  'a guest about 50 m away is let in');
select public.assert(
  pg_temp.order_at('dev-3', '19.0009', '73.0', '5') like 'P0001: You need to be at the restaurant to order: within 50 m, and you look to be about 100 m away.',
  'a guest 100 m away is refused, with the distance in the message');
select public.assert(
  pg_temp.attempt($q$select public.place_order('near-cafe', null, 'dine_in', '', '[]'::jsonb, 'dev-4', 'en')$q$)
    like 'P0001: Turn on location access%',
  'no location at all is refused, with the way to fix it');
select public.assert(pg_temp.order_at('dev-5', '19.0', 'null', '5') like 'P0001: Turn on location access%',
  'a latitude without a longitude is refused');
select public.assert(pg_temp.order_at('dev-6', '''NaN''::float8', '73.0', '5') like 'P0001: Turn on location access%',
  'NaN is refused');
select public.assert(pg_temp.order_at('dev-6b', '''Infinity''::float8', '73.0', '5') like 'P0001: Turn on location access%',
  'infinity is refused');
select public.assert(pg_temp.order_at('dev-7', '91', '73.0', '5') like 'P0001: Turn on location access%',
  'a latitude outside -90..90 is refused');
select public.assert(pg_temp.order_at('dev-7b', '19.0', '181', '5') like 'P0001: Turn on location access%',
  'a longitude outside -180..180 is refused');
-- A huge claimed accuracy buys at most 20 m, not the whole map.
select public.assert(pg_temp.order_at('dev-8', '19.0009', '73.0', '100000') like 'P0001: You need to be at the restaurant%',
  'a claimed accuracy of 100 km adds at most 20 m of slack');
select public.assert(pg_temp.order_at('dev-9', '19.0006', '73.0', '20') = 'ok',
  'a guest 67 m away with 20 m of accuracy is inside 50 m + 20 m');
select public.assert(pg_temp.order_at('dev-9b', '19.0006', '73.0', '-50') like 'P0001: You need to be at the restaurant%',
  'a negative accuracy gives no slack');

\echo ''
\echo '=== a refused order changes nothing ==='
select pg_temp.order_at('dev-keep', '19.0', '73.0', '5');
select public.assert(pg_temp.order_at('dev-keep', '19.0009', '73.0', '5') like 'P0001:%', 'the second order is refused');
select public.assert(
  (select count(*) from public.orders where device_key = 'dev-keep' and status = 'placed') = 1,
  'a refused order does not cancel the guest''s earlier unapproved one');

\echo ''
\echo '=== takeaway and the switch ==='
select public.assert(
  (select (public.place_order('near-cafe', null, 'takeaway', '', j, 'dev-take', 'en')) ->> 'code' is not null from lines),
  'a takeaway order needs no location');

update public.restaurants set gps_guard_enabled = false where id = :'REST';
select public.assert(
  (select (public.place_order('near-cafe', null, 'dine_in', '', j, 'dev-off', 'en')) ->> 'code' is not null from lines),
  'with the guard off, no location is needed');
update public.restaurants set gps_guard_enabled = true where id = :'REST';

\echo ''
\echo '=== a smaller radius ==='
update public.restaurants set gps_radius_m = 10 where id = :'REST';
select public.assert(pg_temp.order_at('dev-10', '19.0002', '73.0', '3') like 'P0001: You need to be at the restaurant%within 10 m%',
  '22 m is outside a 10 m radius');
select public.assert(pg_temp.order_at('dev-11', '19.00005', '73.0', '3') = 'ok',
  'about 6 m is inside a 10 m radius');

\echo ''
\echo '=== the table keeps the settings consistent ==='
select public.assert(
  pg_temp.attempt($q$update public.restaurants set latitude = null, longitude = null where id = 'cccccccc-0000-0000-0000-0000000000a1'$q$) like '23514:%',
  'the guard cannot stay on without a location');
select public.assert(
  pg_temp.attempt($q$update public.restaurants set latitude = 10, longitude = null where id = 'cccccccc-0000-0000-0000-0000000000a1'$q$) like '23514:%',
  'latitude and longitude are set together');
select public.assert(
  pg_temp.attempt($q$update public.restaurants set gps_radius_m = 1 where id = 'cccccccc-0000-0000-0000-0000000000a1'$q$) like '23514:%',
  'the radius has a floor');
select public.assert(
  pg_temp.attempt($q$update public.restaurants set gps_radius_m = 5000 where id = 'cccccccc-0000-0000-0000-0000000000a1'$q$) like '23514:%',
  'the radius has a ceiling');
select public.assert(
  pg_temp.attempt($q$update public.restaurants set gps_guard_enabled = false, latitude = null, longitude = null where id = 'cccccccc-0000-0000-0000-0000000000a1'$q$) = 'ok',
  'with the guard off the location may be cleared');

delete from public.restaurants where id = :'REST';

\echo ''
\echo 'ALL GPS GUARD ASSERTIONS PASSED'
