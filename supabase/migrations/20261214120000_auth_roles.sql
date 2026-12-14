-- Roles de acceso (admin / official / visitor) y estado de partido "cancelled".
-- Aplicar desde el panel SQL de Supabase o con `supabase db push`.
-- Es idempotente: normaliza datos y reconstruye los CHECK sin importar su nombre.

-- 1) Normalizar roles existentes al dominio de la aplicación.
UPDATE public.profiles
SET role = 'official'
WHERE lower(role) IN ('referee', 'oficial', 'arbitro', 'árbitro');

UPDATE public.profiles
SET role = 'visitor'
WHERE role IS NULL
   OR lower(role) NOT IN ('admin', 'official', 'visitor');

-- 2) Reemplazar el CHECK de profiles.role (se busca por definición, no por nombre).
DO $roles$
DECLARE
  constraint_row record;
BEGIN
  FOR constraint_row IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE public.profiles DROP CONSTRAINT %I', constraint_row.conname);
  END LOOP;

  ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_role_check CHECK (role IN ('admin', 'official', 'visitor'));
END;
$roles$;

-- 3) Permitir el estado "cancelled" en los partidos.
DO $status$
DECLARE
  constraint_row record;
BEGIN
  FOR constraint_row IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.matches'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.matches DROP CONSTRAINT %I', constraint_row.conname);
  END LOOP;

  ALTER TABLE public.matches
    ADD CONSTRAINT matches_status_check CHECK (status IN ('scheduled', 'live', 'finished', 'cancelled'));
END;
$status$;

-- 4) Acelerar la consulta "mis partidos asignados".
CREATE INDEX IF NOT EXISTS match_officials_user_id_idx ON public.match_officials (user_id);

-- 5) Promover una cuenta existente a administrador (ejecutar a mano, una sola vez):
-- UPDATE public.profiles
-- SET role = 'admin', active = true
-- WHERE id = (SELECT id FROM auth.users WHERE email = 'tu-correo@ejemplo.com');
