# Correcciones de seguridad — 19 de noviembre de 2026

## Cambios aplicados

Proyecto Supabase existente: `twjiwoyqtnxxoqyfehfm` (PostgreSQL 17.11).

```sql
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()
  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION
  public.player_belongs_to_team_on_date(uuid, uuid, date)
  FROM authenticated;
ALTER POLICY "public read reports" ON public.match_reports
  TO authenticated
  USING (public.is_admin() OR public.is_assigned_official(match_id));
```

Se conservó el nombre de la política para modificar únicamente su alcance y condición. La política `admin manage reports` permanece intacta. Un administrador debe tener perfil activo; un árbitro debe tener perfil activo con rol `referee` y asignación al partido del reporte. Los permisos de tabla no cambiaron. No se concedieron privilegios adicionales a visitantes, usuarios ni servicios.

## Resultados de las pruebas

Las pruebas SQL se ejecutaron con el rol real de PostgreSQL `anon` o `authenticated`, estableciendo localmente el contexto de `auth.uid()`. No fueron inicios de sesión mediante la aplicación ni solicitudes con tokens reales. Todos los contextos locales se revirtieron.

| Prueba | Resultado observado |
| --- | --- |
| Visitante: ejecutar `rls_auto_enable()` | Denegado, SQLSTATE `42501`. |
| Visitante: ejecutar el helper de pertenencia | Denegado, SQLSTATE `42501`. |
| Visitante: consultar `match_reports` | Denegado, SQLSTATE `42501`; no tiene permiso de tabla. |
| Visitante: llamar captura y participación | Ambas denegadas, SQLSTATE `42501`. |
| Usuario común: ejecutar las dos funciones restringidas | Ambas denegadas, SQLSTATE `42501`. |
| Usuario común: controles de rol | `is_admin()` y `is_assigned_official()` devuelven falso. Se usó un identificador sin perfil existente, equivalente a un usuario autenticado sin privilegios; no se creó una cuenta. |
| Usuario común: consultar reportes | Consulta permitida por el permiso de tabla, devuelve 0 filas. Como no hay reportes, esto no demuestra por sí solo el filtrado de una fila existente. |
| Usuario común: captura | Rechazada: `No tienes permiso para registrar eventos en este partido`. |
| Usuario común: participación | Rechazada: `No tienes permiso para registrar participación`. |
| Administrador existente: controles de rol | `auth.uid()` coincide con el administrador existente y `is_admin()` devuelve verdadero. |
| Administrador: ejecutar directamente las dos funciones restringidas | Ambas denegadas, SQLSTATE `42501`. Un administrador de la aplicación sigue usando el rol PostgreSQL `authenticated`. |
| Administrador: consultar reportes | Consulta ejecutada sin error; 0 filas porque no existen reportes. La lectura positiva de un reporte real queda pendiente. |
| Administrador: captura con jugador del equipo contrario | Rechazada con `El jugador no pertenece a ese equipo en la fecha del partido`. La ejecución llegó al helper interno después de pasar sesión y rol; no se insertó ningún evento. |
| Administrador: participación con jugador del equipo contrario | Mismo rechazo de pertenencia. Confirma que esta función también puede ejecutar el helper internamente; no se registró participación. |
| Dueño `postgres`: helper, equipo correcto | Devuelve verdadero. |
| Dueño `postgres`: helper, equipo incorrecto | Devuelve falso. |
| Trigger automático `ensure_rls` tras revocar permisos | Sigue habilitado y activó RLS automáticamente en la tabla de prueba. No se habilitó RLS manualmente. |
| Reversión de tabla de prueba | Confirmada: `to_regclass('public.__security_rls_probe_20261119')` devuelve NULL. |
| Definiciones de las 10 funciones públicas | Los hashes de sus definiciones son idénticos antes y después. Solo cambiaron los dos permisos autorizados. |
| Privilegios de `match_reports` | Idénticos antes y después. |
| Pruebas existentes de la aplicación | 4 pruebas aprobadas en 2 archivos; último registro de compilación: `build OK`. |

El trigger fue probado mediante un bloque de subtransacción: se creó únicamente una tabla vacía de prueba, se comprobó su RLS y se lanzó una excepción controlada para revertir su creación. El permiso explícito al dueño `postgres` de esa tabla no amplió sus privilegios, ya inherentes por ser propietario. No quedó ninguna tabla de prueba ni se escribieron datos en tablas existentes.

## Límites y pendientes

- No existen árbitros asignados ni reportes, y autorizaste usar únicamente datos existentes. No se crearon reportes, asignaciones ni perfiles temporales.
- No se pudo ejecutar el caso de árbitro asignado, ni comprobar que un árbitro de otro partido reciba cero filas ante un reporte existente.
- Tampoco se pudo probar lectura positiva de reportes del administrador ni ocultación de reportes reales al usuario común. La condición RLS quedó comprobada en el catálogo, pero esos casos requieren datos reales.
- No se ejecutaron capturas exitosas, cierre, corrección ni transferencia: hacerlo escribiría datos, fuera de tu autorización. Las dos llamadas de captura llegaron al helper y fallaron en su validación antes de escribir, demostrando que la revocación no bloquea su uso interno.
- RLS suele ocultar filas devolviendo `[]`, no un error de permiso. Los errores `42501` anteriores corresponden a funciones o tablas sin privilegio de acceso.
- La comprobación final encontró 1 perfil, 0 asignaciones, 0 reportes, 0 eventos, 0 participaciones, 1 partido y 4 jugadores. No hubo escrituras de datos.
- Supabase conserva 11 avisos fuera de este alcance: 2 de funciones accesibles a visitantes, 8 de funciones accesibles a usuarios autenticados y 1 de protección de contraseñas filtradas desactivada. No se modificaron.

## SQL completo

El archivo adjunto `SQL-seguridad-Camargo-20261119.sql` contiene los dos bloques completos ejecutados: la corrección con prueba revertida del trigger y las pruebas de permisos con sus comprobaciones y reversión de contexto. Ambos terminaron correctamente; cualquier comprobación fallida habría abortado el bloque con un error.