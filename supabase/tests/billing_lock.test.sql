-- protect_restaurant_billing(): an API role cannot give itself a plan.
-- Run with ../../scripts/test-sql.sh.

\pset tuples_only on
\pset format unaligned

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated;
  end if;
end $$;
grant usage on schema public to authenticated;
grant select, insert, update on public.restaurants to authenticated;

drop trigger if exists restaurants_protect_billing on public.restaurants;
create trigger restaurants_protect_billing
  before insert or update on public.restaurants
  for each row execute function public.protect_restaurant_billing();

-- The fixture defaults plan to 'pro'; start on 'starter' so upgrading is a change.
insert into public.restaurants (id, owner_id, name, slug, plan)
values ('99999999-9999-9999-9999-999999999999',
        'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Lock Test', 'lock-test', 'starter');

set role authenticated;

do $$
declare
  change text;
begin
  foreach change in array array[
    $c$plan = 'pro'$c$,
    $c$plan_expires_at = now() + interval '1 year'$c$,
    $c$trial_status = 'active'$c$,
    $c$trial_ends_at = now() + interval '1 year'$c$
  ] loop
    begin
      execute 'update public.restaurants set ' || change || ' where slug = ''lock-test''';
      raise exception 'FAIL  an API role changed: %', change;
    exception when insufficient_privilege then
      raise notice 'PASS  refused: %', change;
    end;
  end loop;
end $$;

-- Ordinary settings still save.
update public.restaurants set name = 'Renamed' where slug = 'lock-test';

insert into public.restaurants (owner_id, name, slug, plan, plan_expires_at, trial_status, is_published)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Sneaky', 'sneaky',
        'pro', now() + interval '1 year', 'active', true);

reset role;

select public.assert(
  (select name = 'Renamed' from public.restaurants where slug = 'lock-test'),
  'an owner can still change ordinary settings');
select public.assert(
  (select plan = 'starter' and plan_expires_at is null and trial_status = 'pending'
          and not is_published
     from public.restaurants where slug = 'sneaky'),
  'a client insert starts unpaid and unpublished');

-- A SECURITY DEFINER function or the service role is unaffected.
update public.restaurants set plan = 'pro' where slug = 'lock-test';
select public.assert(
  (select plan = 'pro' from public.restaurants where slug = 'lock-test'),
  'the database owner can still set a plan');

delete from public.restaurants where slug in ('lock-test', 'sneaky');
drop trigger restaurants_protect_billing on public.restaurants;
