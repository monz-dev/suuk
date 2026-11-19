DO $tests$
DECLARE
  v_admin uuid := '429c73ef-1d74-451f-be1a-5fe44afc7fc4';
  v_ordinary uuid := '00000000-0000-4000-8000-000000000019';
  v_match uuid := '5c37eda2-edf9-4d9b-8293-3bb3a9655171';
  v_player uuid := 'ef02ca0b-214b-4a4b-85c9-30a0c054383f';
  v_home uuid := '7b47cc93-d028-4e87-913a-a32476b8a92c';
  v_away uuid := '8086e65b-caf2-4b74-a655-eb08aeb6dcc8';
  v_count integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=v_admin AND role='admin' AND active) THEN
    RAISE EXCEPTION 'FAIL: administrator fixture no longer valid';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id=v_ordinary) THEN
    RAISE EXCEPTION 'FAIL: ordinary test subject is not unused';
  END IF;
  IF NOT public.player_belongs_to_team_on_date(v_player,v_home,'2026-11-13') THEN
    RAISE EXCEPTION 'FAIL: owner cannot run helper for correct team';
  END IF;
  IF public.player_belongs_to_team_on_date(v_player,v_away,'2026-11-13') THEN
    RAISE EXCEPTION 'FAIL: helper accepted incorrect team';
  END IF;
  BEGIN
    EXECUTE 'SET LOCAL ROLE anon';
    PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);
    PERFORM set_config('request.jwt.claim.sub','',true);
    IF auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'FAIL: anonymous subject'; END IF;
    BEGIN PERFORM public.rls_auto_enable(); RAISE EXCEPTION 'FAIL: anonymous auto allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    BEGIN PERFORM public.player_belongs_to_team_on_date(v_player,v_home,'2026-11-13'); RAISE EXCEPTION 'FAIL: anonymous helper allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    BEGIN PERFORM 1 FROM public.match_reports; RAISE EXCEPTION 'FAIL: anonymous reports allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    BEGIN PERFORM public.record_match_event(v_match,v_home,'points','player',v_player,NULL,1,1); RAISE EXCEPTION 'FAIL: anonymous recording allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    BEGIN PERFORM public.register_player_participation(v_match,v_player,v_home); RAISE EXCEPTION 'FAIL: anonymous participation allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    RAISE EXCEPTION USING ERRCODE='ZT001', MESSAGE='Revert anonymous context';
  EXCEPTION WHEN SQLSTATE 'ZT001' THEN NULL; END;
  BEGIN
    EXECUTE 'SET LOCAL ROLE authenticated';
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',v_ordinary,'role','authenticated')::text,true);
    PERFORM set_config('request.jwt.claim.sub',v_ordinary::text,true);
    IF auth.uid() IS DISTINCT FROM v_ordinary OR public.is_admin() OR public.is_assigned_official(v_match) THEN
      RAISE EXCEPTION 'FAIL: ordinary caller context';
    END IF;
    BEGIN PERFORM public.rls_auto_enable(); RAISE EXCEPTION 'FAIL: ordinary auto allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    BEGIN PERFORM public.player_belongs_to_team_on_date(v_player,v_home,'2026-11-13'); RAISE EXCEPTION 'FAIL: ordinary helper allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    SELECT count(*) INTO v_count FROM public.match_reports;
    IF v_count<>0 THEN RAISE EXCEPTION 'FAIL: ordinary caller read reports'; END IF;
    BEGIN PERFORM public.record_match_event(v_match,v_home,'points','player',v_player,NULL,1,1); RAISE EXCEPTION 'FAIL: ordinary recording allowed';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'No tienes permiso para registrar eventos en este partido' THEN RAISE; END IF;
    END;
    BEGIN PERFORM public.register_player_participation(v_match,v_player,v_home); RAISE EXCEPTION 'FAIL: ordinary participation allowed';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'No tienes permiso para registrar participación' THEN RAISE; END IF;
    END;
    RAISE EXCEPTION USING ERRCODE='ZT001', MESSAGE='Revert ordinary context';
  EXCEPTION WHEN SQLSTATE 'ZT001' THEN NULL; END;
  BEGIN
    EXECUTE 'SET LOCAL ROLE authenticated';
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',v_admin,'role','authenticated')::text,true);
    PERFORM set_config('request.jwt.claim.sub',v_admin::text,true);
    IF auth.uid() IS DISTINCT FROM v_admin OR NOT public.is_admin() THEN RAISE EXCEPTION 'FAIL: administrator context'; END IF;
    BEGIN PERFORM public.rls_auto_enable(); RAISE EXCEPTION 'FAIL: app admin auto allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    BEGIN PERFORM public.player_belongs_to_team_on_date(v_player,v_home,'2026-11-13'); RAISE EXCEPTION 'FAIL: app admin direct helper allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    SELECT count(*) INTO v_count FROM public.match_reports;
    -- No reports currently exist: successful SELECT checks availability, not row visibility.
    BEGIN PERFORM public.record_match_event(v_match,v_away,'points','player',v_player,NULL,1,1); RAISE EXCEPTION 'FAIL: recording accepted wrong-team player';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'El jugador no pertenece a ese equipo en la fecha del partido' THEN RAISE; END IF;
    END;
    BEGIN PERFORM public.register_player_participation(v_match,v_player,v_away); RAISE EXCEPTION 'FAIL: participation accepted wrong-team player';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'El jugador no pertenece a ese equipo en la fecha del partido' THEN RAISE; END IF;
    END;
    RAISE EXCEPTION USING ERRCODE='ZT001', MESSAGE='Revert administrator context';
  EXCEPTION WHEN SQLSTATE 'ZT001' THEN NULL; END;
  IF current_user <> 'postgres' THEN RAISE EXCEPTION 'FAIL: caller role not restored'; END IF;
END;
$tests$;