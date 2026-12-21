-- ============================================================================
-- Kitchen: the chef says how long a dish will take.
--
-- On the kitchen screen the chef taps a line and picks a time (5, 10, 15
-- minutes or their own number). The screen then counts down on that line and
-- shows when the whole ticket should be ready.
--
--   prep_minutes   what the chef said, in minutes
--   eta_at         when the dish should be ready: the moment the chef set the
--                  time plus prep_minutes. Stored as a time rather than
--                  counted down, so every screen agrees and a reload keeps it.
--
-- Setting the time again replaces it; null clears it. Only a line that is
-- still queued or being cooked takes a time: once it is ready there is
-- nothing left to estimate. The time is an estimate for the kitchen; it does
-- not move the line through its states.
-- ============================================================================

alter table public.order_items
  add column if not exists prep_minutes smallint,
  add column if not exists eta_at       timestamptz;

do $checks$
begin
  if not exists (select 1 from pg_constraint where conname = 'order_items_prep_minutes_check') then
    alter table public.order_items add constraint order_items_prep_minutes_check
      check (prep_minutes between 1 and 240);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'order_items_prep_pair_check') then
    alter table public.order_items add constraint order_items_prep_pair_check
      check ((prep_minutes is null) = (eta_at is null));
  end if;
end
$checks$;

create or replace function public.set_item_prep_time(p_item_id uuid, p_minutes integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  it public.order_items%rowtype;
  r  public.restaurants%rowtype;
  o  public.orders%rowtype;
  at_time timestamptz;
begin
  select * into it from public.order_items where id = p_item_id;
  if it.id is null then raise exception 'Item not found' using errcode = '22023'; end if;
  if not public.has_role(it.restaurant_id, array['owner', 'manager', 'waiter', 'kitchen']) then
    raise exception 'Not authorised for restaurant %', it.restaurant_id using errcode = '42501';
  end if;
  select * into r from public.restaurants where id = it.restaurant_id;
  if not r.kds_enabled then
    raise exception 'The kitchen screen is switched off' using errcode = 'P0001';
  end if;
  select * into o from public.orders where id = it.order_id;
  if o.status <> 'approved' then
    raise exception 'Only items on an approved order can be timed' using errcode = '22023';
  end if;
  if coalesce(it.kds_status, 'queued') not in ('queued', 'preparing') then
    raise exception '"%" is already ready, so it needs no time', it.name using errcode = '22023';
  end if;
  if p_minutes is not null and p_minutes not between 1 and 240 then
    raise exception 'Choose a time from 1 to 240 minutes' using errcode = '22023';
  end if;

  at_time := case when p_minutes is null then null else now() + make_interval(mins => p_minutes) end;
  update public.order_items
     set prep_minutes = p_minutes,
         eta_at       = at_time
   where id = it.id;

  insert into public.order_events (order_id, restaurant_id, actor_id, kind, details)
  values (it.order_id, it.restaurant_id, auth.uid(), 'kds',
          jsonb_build_object('item_id', it.id, 'name', it.name, 'prep_minutes', p_minutes));

  return jsonb_build_object('item_id', it.id, 'prep_minutes', p_minutes, 'eta_at', at_time);
end;
$$;
revoke all on function public.set_item_prep_time(uuid, integer) from public, anon;
grant execute on function public.set_item_prep_time(uuid, integer) to authenticated;
