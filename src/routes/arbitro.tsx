import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { ExternalLink, LogOut, UserRound } from "lucide-react";
import { RequireRole } from "@/components/auth/RequireRole";
import { LeagueLogo } from "@/components/site/LeagueLogo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/arbitro")({
  head: () => ({
    meta: [
      { title: "Captura de árbitros · Liga Camargo" },
      {
        name: "description",
        content:
          "Área de árbitros para capturar marcadores, puntos y faltas de los partidos de la Liga Camargo.",
      },
      { property: "og:title", content: "Captura de árbitros · Liga Camargo" },
      { property: "og:description", content: "Captura en cancha de los partidos de la liga." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RefereeLayout,
});

function RefereeLayout() {
  return (
    <RequireRole role="official">
      <RefereeShell />
    </RequireRole>
  );
}

function RefereeShell() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const logout = async () => {
    await signOut();
    await navigate({ to: "/" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-muted/50">
      <header className="sticky top-0 z-30 bg-gradient-navy text-navy-foreground shadow-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
          <Link to="/arbitro" aria-label="Partidos asignados">
            <LeagueLogo />
          </Link>
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 sm:flex">
              <span className="flex size-8 items-center justify-center rounded-full bg-navy-foreground/10">
                <UserRound className="size-4" />
              </span>
              <span className="max-w-[12rem] truncate text-sm font-semibold">
                {profile?.full_name ?? "Árbitro"}
              </span>
            </div>
            <Button variant="onNavy" size="sm" asChild>
              <Link to="/">
                <ExternalLink /> <span className="hidden sm:inline">Sitio público</span>
              </Link>
            </Button>
            <Button variant="onNavy" size="sm" onClick={logout}>
              <LogOut /> <span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
