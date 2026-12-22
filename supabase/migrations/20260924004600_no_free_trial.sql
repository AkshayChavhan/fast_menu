-- ============================================================================
-- No more free trial.
--
-- A new restaurant stays 'pending': Starter rules, and the publish trigger
-- refuses it until a term is paid or granted. claim_trial() was the way an
-- owner turned that into 15 days of Pro. The app no longer calls it, but any
-- signed-in owner could still call it with the anon key, so take the grant
-- away. The function stays, so this is undone with one GRANT.
--
-- Trials already running are left to finish: no row is changed.
-- ============================================================================

revoke execute on function public.claim_trial(uuid, text, text, text, text)
  from public, anon, authenticated;
