import type { ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { AlertTriangle, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicShell } from "./PublicShell";

/** Aviso cuando la base de datos todavía no tiene registros para una sección. */
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed bg-card px-6 py-12 text-center shadow-card">
      <Inbox className="mx-auto size-8 text-orange" />
      <p className="mt-3 font-display text-xl font-bold uppercase text-navy">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{children}</p>}
    </div>
  );
}

/** Pantalla de error de consulta: muestra el mensaje real para poder diagnosticarlo. */
export function PublicQueryError({ error }: { error: unknown }) {
  const router = useRouter();
  const { reset } = useQueryErrorResetBoundary();
  const message = error instanceof Error ? error.message : String(error);
  return (
    <PublicShell>
      <div className="mx-auto max-w-xl px-4 py-24 text-center" role="alert">
        <AlertTriangle className="mx-auto size-10 text-orange" />
        <h1 className="mt-4 text-3xl font-extrabold uppercase text-navy">No se pudieron cargar los datos</h1>
        <p className="mt-3 break-words text-sm text-muted-foreground">{message}</p>
        <Button
          variant="orange"
          className="mt-6"
          onClick={() => {
            reset();
            void router.invalidate();
          }}
        >
          Reintentar
        </Button>
      </div>
    </PublicShell>
  );
}
