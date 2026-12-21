-- Tests for set_item_prep_time() from
-- ../migrations/20260924004500_kitchen_prep_time.sql. Run with ../../scripts/test-sql.sh.

\pset tuples_only on
\pset format unaligned

\set REST  'cece0000-0000-0000-0000-0000000000b1'
\set OWNER 'cece1111-1111-1111-1111-1111111111b1'
\set COOK  'cece2222-2222-2222-2222-2222222222b2'
\set SOUP  'cfcf0000-0000-0000-0000-0000000000b1'
\set T1    'd0d00000-0000-0000-0000-0000000000b1'

-- 'ok' or "<sqlstate>: <message>", so a refusal can be asserted without the
-- failure path being swallowed by its own handler.
create or replace function pg_temp.attempt(stmt text) returns text language plpgsql as $f$
begin
  execute stmt;
  return 'ok';
exception when others then
  return sqlstate || ': ' || sqlerrm;
end
$f$;

\echo ''
\echo '=== setup: kitchen on, one approved order with a soup ==='
update public.test_flags set owns = true;
update public.test_auth set uid = :'COOK';
insert into public.restaurants (id, owner_id, name, slug, is_published, trial_status, currency, ordering_enabled, kds_enabled)
values (:'REST', :'OWNER', 'Soup Room', 'soup-room', true, 'active', 'INR', true, true);
insert into public.dishes (id, restaurant_id, name, price_cents) values (:'SOUP', :'REST', 'Tomato Soup', 18000);
insert into public.tables (id, restaurant_id, label, qr_token) values (:'T1', :'REST', 'Table 1', 'soup-1');

create temp table o1 as
select public.staff_create_order('cece0000-0000-0000-0000-0000000000b1',
  array['d0d00000-0000-0000-0000-0000000000b1']::uuid[], 'dine_in', null, null,
  '[{"dish_id": "cfcf0000-0000-0000-0000-0000000000b1", "quantity": 1}]'::jsonb) as res;
create temp table soup_item as
select id from public.order_items where order_id = (select (res ->> 'id')::uuid from o1);

\echo ''
\echo '=== setting a time ==='
select public.assert(
  (select prep_minutes is null and eta_at is null from public.order_items where id = (select id from soup_item)),
  'a new line has no time');
select public.set_item_prep_time((select id from soup_item), 12);
select public.assert(
  (select prep_minutes = 12
      and eta_at > now() + interval '11 minutes 50 seconds'
      and eta_at < now() + interval '12 minutes 10 seconds'
   from public.order_items where id = (select id from soup_item)),
  'the chef''s 12 minutes becomes a ready-by time 12 minutes from now');
select public.assert(
  (public.set_item_prep_time((select id from soup_item), 20) ->> 'prep_minutes')::int = 20,
  'setting it again answers with the new time');
select public.assert(
  (select prep_minutes from public.order_items where id = (select id from soup_item)) = 20,
  'and replaces the old one');
select public.assert(
  (select count(*) from public.order_events
    where kind = 'kds' and details ? 'prep_minutes' and order_id = (select (res ->> 'id')::uuid from o1)) = 2,
  'each change is logged');
select public.assert(
  (select kds_status from public.order_items where id = (select id from soup_item)) = 'queued',
  'a time does not move the line through its states');

select public.set_item_kds_status((select id from soup_item), 'preparing');
select public.assert(
  pg_temp.attempt(format('select public.set_item_prep_time(%L, 8)', (select id from soup_item))) = 'ok',
  'a line being cooked can still be re-timed');

\echo ''
\echo '=== clearing ==='
select public.set_item_prep_time((select id from soup_item), null);
select public.assert(
  (select prep_minutes is null and eta_at is null from public.order_items where id = (select id from soup_item)),
  'null clears both the time and the ready-by');

\echo ''
\echo '=== refusals ==='
select public.assert(
  pg_temp.attempt(format('select public.set_item_prep_time(%L, 0)', (select id from soup_item))) like '22023: Choose a time%',
  'zero minutes is refused');
select public.assert(
  pg_temp.attempt(format('select public.set_item_prep_time(%L, 241)', (select id from soup_item))) like '22023: Choose a time%',
  'more than 240 minutes is refused');
select public.assert(
  pg_temp.attempt(format('select public.set_item_prep_time(%L, -5)', (select id from soup_item))) like '22023: Choose a time%',
  'a negative time is refused');
select public.assert(
  pg_temp.attempt($q$select public.set_item_prep_time('00000000-0000-0000-0000-000000000000', 5)$q$) like '22023: Item not found',
  'an unknown line is refused');

select public.set_item_kds_status((select id from soup_item), 'ready');
select public.assert(
  pg_temp.attempt(format('select public.set_item_prep_time(%L, 5)', (select id from soup_item))) like '22023: "Tomato Soup" is already ready%',
  'a line that is already ready takes no time');
select public.set_item_kds_status((select id from soup_item), 'preparing');

update public.restaurants set kds_enabled = false where id = :'REST';
select public.assert(
  pg_temp.attempt(format('select public.set_item_prep_time(%L, 5)', (select id from soup_item))) like 'P0001: The kitchen screen is switched off',
  'nothing is timed while the kitchen screen is off');
update public.restaurants set kds_enabled = true where id = :'REST';

update public.orders set status = 'settled' where id = (select (res ->> 'id')::uuid from o1);
select public.assert(
  pg_temp.attempt(format('select public.set_item_prep_time(%L, 5)', (select id from soup_item))) like '22023: Only items on an approved order%',
  'only an approved order''s lines are timed');
update public.orders set status = 'approved' where id = (select (res ->> 'id')::uuid from o1);

update public.test_flags set owns = false;
select public.assert(
  pg_temp.attempt(format('select public.set_item_prep_time(%L, 5)', (select id from soup_item))) like '42501:%',
  'a user without a kitchen role is refused');
update public.test_flags set owns = true;

\echo ''
\echo '=== the table keeps time and ready-by together ==='
select public.assert(
  pg_temp.attempt(format('update public.order_items set prep_minutes = 5 where id = %L', (select id from soup_item))) like '23514:%',
  'a time without a ready-by cannot be stored');

delete from public.restaurants where id = :'REST';

\echo ''
\echo 'ALL PREP TIME ASSERTIONS PASSED'
