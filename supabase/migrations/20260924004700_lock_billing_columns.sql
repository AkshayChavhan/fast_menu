-- ============================================================================
-- Owners cannot set their own plan.
--
-- restaurants_owner_all lets an owner write every column of their row with the
-- anon key, including the ones that say what they have paid for. This refuses
-- those writes from the API roles. Everything that is meant to change them
-- still can: set_restaurant_plan(), apply_paid_term() and review_trial() are
-- SECURITY DEFINER, and the service role is not an API role here.
--
-- The function must stay SECURITY INVOKER: current_user is how it tells a
-- direct write from one of those functions.
-- ============================================================================

create or replace function public.protect_restaurant_billing()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  -- A row written straight from the client starts unpaid and unpublished,
  -- whatever it asked for. The publish trigger only watches updates.
  if tg_op = 'INSERT' then
    new.plan            := 'starter';
    new.plan_expires_at := null;
    new.trial_status    := 'pending';
    new.trial_ends_at   := now();
    new.is_published    := false;
    return new;
  end if;

  if new.plan            is distinct from old.plan
  or new.plan_expires_at is distinct from old.plan_expires_at
  or new.trial_status    is distinct from old.trial_status
  or new.trial_ends_at   is distinct from old.trial_ends_at then
    raise exception 'Plan and trial fields cannot be changed directly'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists restaurants_protect_billing on public.restaurants;
create trigger restaurants_protect_billing
  before insert or update on public.restaurants
  for each row execute function public.protect_restaurant_billing();
