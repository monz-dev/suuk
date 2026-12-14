import { Navigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth-context";
import type { UserRole } from "@/lib/auth-shared";

export function FullPageLoader({ label = "Cargando..." }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-muted/50 text-muted-foreground">
      <Loader2 className="size-8 animate-spin text-orange" />
      <p className="font-display text-sm font-semibold uppercase tracking-wider">{label}</p>
    </div>
  );
}

/** Protege una zona completa según el rol autenticado. */
export function RequireRole({
  role,
  children,
}: {
  role: Exclude<UserRole, "visitor">;
  children: ReactNode;
}) {
  const { loading, role: current } = useAuth();

  if (loading) return <FullPageLoader />;
  if (current === "visitor") return <Navigate to="/login" />;
  if (current !== role) return <Navigate to={current === "admin" ? "/admin" : "/arbitro"} />;

  return <>{children}</>;
}
