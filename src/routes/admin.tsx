import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import {
  Building2,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Trophy,
  Users,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { RequireRole } from "@/components/auth/RequireRole";
import { LeagueLogo } from "@/components/site/LeagueLogo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Panel de administración · Administración" },
      {
        name: "description",
        content: "Administra la liga, sus torneos, equipos, jugadores, partidos y árbitros.",
      },
      { property: "og:title", content: "Panel de administración · Administración" },
      { property: "og:description", content: "Gestión interna de la liga." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});

const baseLinks = [
  { to: "/admin", label: "Resumen", icon: LayoutDashboard, exact: true },
  { to: "/admin/partidos", label: "Partidos", icon: CalendarDays, exact: false },
  { to: "/admin/equipos", label: "Equipos", icon: Shield, exact: false },
  { to: "/admin/jugadores", label: "Jugadores", icon: Users, exact: false },
  { to: "/admin/arbitros", label: "Árbitros", icon: ClipboardList, exact: false },
  { to: "/admin/torneos", label: "Torneos", icon: Trophy, exact: true },
  { to: "/admin/liga", label: "Mi liga", icon: Building2, exact: true },
] as const;

const leagueLink = { to: "/admin/liga", label: "Mi liga", icon: Building2, exact: true } as const;

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { profile } = useAuth();
  const hasLeague = Boolean(profile?.leagueId);
  const links = hasLeague ? baseLinks : [leagueLink];
  const leagueName = profile?.league?.shortName ?? profile?.league?.name ?? null;
  const leagueSearch = profile?.league?.slug ? { liga: profile.league.slug } : {};

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <LeagueLogo name={leagueName} tagline={profile?.league?.city ?? null} />
      </div>
      <p className="px-5 pb-2 font-display text-xs font-semibold uppercase tracking-[0.2em] text-sidebar-foreground/50">
        Administración
      </p>
      <nav className="flex flex-col gap-1 px-3">
        {links.map(({ to, label, icon: Icon, exact }) => (
          <Link
            key={to}
            to={to}
            onClick={onNavigate}
            activeOptions={{ exact }}
            className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground"
          >
            <Icon className="size-4" /> {label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto space-y-1 border-t border-sidebar-border p-3">
        <Link
          to="/"
          search={leagueSearch}
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent"
        >
          <ExternalLink className="size-4" /> Ver sitio público
        </Link>
      </div>
    </div>
  );
}

function AdminLayout() {
  return (
    <RequireRole role="admin">
      <AdminShell />
    </RequireRole>
  );
}

function AdminShell() {
  const [open, setOpen] = useState(false);
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const logout = async () => {
    await signOut();
    await navigate({ to: "/" });
  };

  return (
    <div className="flex min-h-screen bg-muted/50">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 bg-sidebar lg:block">
        <SideNav />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-card/95 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="lg:hidden" aria-label="Abrir menú">
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-64 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
              >
                <SheetHeader className="sr-only">
                  <SheetTitle>Menú de administración</SheetTitle>
                </SheetHeader>
                <SideNav onNavigate={() => setOpen(false)} />
              </SheetContent>
            </Sheet>
            <div>
              <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-orange">
                Administración
              </p>
              <p className="hidden font-display text-lg font-bold uppercase leading-none text-navy sm:block">
                {profile?.league?.name ?? "Sin liga"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-navy">
                {profile?.full_name ?? "Administrador"}
              </p>
              <p className="text-xs text-muted-foreground">Comité de la liga</p>
            </div>
            <span className="flex size-9 items-center justify-center rounded-full bg-navy text-navy-foreground">
              <UserRound className="size-4" />
            </span>
            <Button variant="ghost" size="icon" aria-label="Cerrar sesión" onClick={logout}>
              <LogOut />
            </Button>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
