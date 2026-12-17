import { createFileRoute, Link, Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { ArrowLeft, LockKeyhole, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { LeagueLogo } from "@/components/site/LeagueLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { roleFromProfile } from "@/lib/auth-shared";
import { FullPageLoader } from "@/components/auth/RequireRole";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Iniciar sesión · Liga de Básquetbol" },
      {
        name: "description",
        content: "Acceso para administradores y árbitros de la liga.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { role, loading, signIn, signOut } = useAuth();
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { liga?: string };
  const liga = typeof search["liga"] === "string" ? search["liga"] : undefined;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <FullPageLoader label="Verificando sesión..." />;
  if (role === "admin") return <Navigate to="/admin" />;
  if (role === "official") return <Navigate to="/arbitro" />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const profile = await signIn(email.trim(), password);
      const nextRole = roleFromProfile(profile);
      if (nextRole === "admin") {
        await navigate({ to: "/admin" });
      } else if (nextRole === "official") {
        await navigate({ to: "/arbitro" });
      } else {
        await signOut();
        setError("Tu cuenta no tiene acceso al panel. Pide al administrador que active tu perfil.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo iniciar sesión.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-muted/50">
      <header className="bg-gradient-navy text-navy-foreground shadow-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
          <Link to="/" search={liga ? { liga } : {}} aria-label="Volver al inicio">
            <LeagueLogo />
          </Link>
          <Button variant="onNavy" size="sm" asChild>
            <Link to="/" search={liga ? { liga } : {}}>
              <ArrowLeft /> Sitio público
            </Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-card md:p-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.25em] text-orange">
            Acceso interno
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold uppercase leading-none text-navy">
            Iniciar sesión
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Entra con tu correo y contraseña. Administradores gestionan la liga; árbitros ven
            únicamente sus partidos asignados.
          </p>

          <form className="mt-6 space-y-4" onSubmit={submit}>
            <div className="space-y-1.5">
              <Label htmlFor="email">Correo electrónico</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="correo@ejemplo.com"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  className="pl-9"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" variant="orange" size="lg" className="w-full" disabled={busy}>
              {busy ? "Entrando..." : "Entrar"}
            </Button>
          </form>

          <p className="mt-6 border-t pt-4 text-center text-xs text-muted-foreground">
            ¿No tienes cuenta? El administrador de la liga crea las cuentas de árbitro desde el
            panel.
          </p>
        </section>
      </main>
    </div>
  );
}
