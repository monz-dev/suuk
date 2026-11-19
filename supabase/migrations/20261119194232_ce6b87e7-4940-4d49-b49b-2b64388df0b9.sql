REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.player_belongs_to_team_on_date(uuid, uuid, date) FROM authenticated;
ALTER POLICY "public read reports" ON public.match_reports
  TO authenticated
  USING (public.is_admin() OR public.is_assigned_official(match_id));

DO $security_test$
BEGIN
  IF has_function_privilege('anon', 'public.rls_auto_enable()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.rls_auto_enable()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: automatic RLS function remains publicly executable';
  END IF;
  IF has_function_privilege('authenticated', 'public.player_belongs_to_team_on_date(uuid,uuid,date)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: authenticated can directly execute the internal helper';
  END IF;
  IF NOT has_function_privilege('postgres', 'public.player_belongs_to_team_on_date(uuid,uuid,date)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: security-definer owner cannot execute the internal helper';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_event_trigger WHERE evtname='ensure_rls' AND evtfoid='public.rls_auto_enable()'::regprocedure AND evtenabled IN ('O','A')) THEN
    RAISE EXCEPTION 'FAIL: automatic RLS event trigger is not enabled';
  END IF;
  IF to_regclass('public.__security_rls_probe_20261119') IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL: probe name already exists; refusing to modify it';
  END IF;
  BEGIN
    CREATE TABLE public.__security_rls_probe_20261119 (id integer);
    GRANT ALL ON TABLE public.__security_rls_probe_20261119 TO postgres;
    -- postgres already owns this table: this adds no privileges to any caller.
    -- Do NOT enable RLS manually: the event trigger must do it.
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.__security_rls_probe_20261119'::regclass) THEN
      RAISE EXCEPTION 'FAIL: event trigger did not automatically enable RLS';
    END IF;
    RAISE EXCEPTION USING ERRCODE='ZT001', MESSAGE='Successful probe; roll back this subtransaction';
  EXCEPTION WHEN SQLSTATE 'ZT001' THEN
    NULL;
  END;
  IF to_regclass('public.__security_rls_probe_20261119') IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL: probe was not rolled back';
  END IF;
END;
$security_test$;