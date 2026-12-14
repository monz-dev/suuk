import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Power } from "lucide-react";
import { toast } from "sonner";
import { AdminFormDialog } from "@/components/admin/AdminFormDialog";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  adminCreateReferee,
  adminListReferees,
  adminSetRefereeActive,
} from "@/lib/admin.functions";
import type { AdminReferee } from "@/lib/admin-types";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/admin/arbitros")({
  head: () => ({
    meta: [
      { title: "Árbitros · Administración Liga Camargo" },
      {
        name: "description",
        content: "Registro de árbitros y partidos asignados en la temporada.",
      },
      { property: "og:title", content: "Árbitros · Administración Liga Camargo" },
      { property: "og:description", content: "Gestión del cuerpo arbitral de la liga." },
    ],
  }),
  component: AdminReferees,
});

function AdminReferees() {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();

  const referees = useQuery({
    queryKey: ["admin", "referees"],
    queryFn: () => adminListReferees({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const rows = referees.data ?? [];

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin", "referees"] });

  const toggle = async (referee: AdminReferee) => {
    try {
      await adminSetRefereeActive({
        data: { accessToken: accessToken!, profileId: referee.id, active: !referee.active },
      });
      await refresh();
      toast.success(referee.active ? "Árbitro desactivado" : "Árbitro activado");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo actualizar el árbitro.");
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Árbitros"
        description={`${rows.length} cuentas de árbitro registradas.`}
        actions={
          <AdminFormDialog
            triggerLabel="Nuevo árbitro"
            title="Registrar árbitro"
            description="Crea la cuenta con la que el árbitro entrará a capturar sus partidos."
            submitLabel="Crear cuenta"
            fields={[
              { name: "fullName", label: "Nombre completo", type: "text", required: true },
              { name: "email", label: "Correo electrónico", type: "email", required: true },
              {
                name: "password",
                label: "Contraseña temporal",
                type: "password",
                required: true,
                placeholder: "Mínimo 8 caracteres",
              },
            ]}
            onSubmit={async (values) => {
              await adminCreateReferee({
                data: {
                  accessToken: accessToken!,
                  fullName: values.fullName,
                  email: values.email,
                  password: values.password,
                },
              });
              await refresh();
              toast.success("Cuenta de árbitro creada");
            }}
          />
        }
      />
      <Panel>
        {referees.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Cargando árbitros...
          </div>
        ) : referees.isError ? (
          <p className="p-6 text-sm text-destructive">
            {referees.error instanceof Error
              ? referees.error.message
              : "No se pudieron cargar los árbitros."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Árbitro</TableHead>
                <TableHead className="hidden md:table-cell">Correo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((referee) => (
                <TableRow key={referee.id}>
                  <TableCell className="font-semibold text-navy">{referee.fullName}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {referee.email ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={referee.active ? "orange" : "muted"} className="uppercase">
                      {referee.active ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => toggle(referee)}>
                        <Power /> {referee.active ? "Desactivar" : "Activar"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                    Aún no hay árbitros registrados.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
