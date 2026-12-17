import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState, useSearch } from "@tanstack/react-router";
import { LayoutDashboard, LogIn, LogOut, Mail, MapPin, Menu, Trophy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth-context";
import type { PublicLeague } from "@/lib/public-data";
import { leaguesQuery } from "@/lib/public-queries";
import { withLeagueSearch } from "@/lib/public-search";
import { cn } from "@/lib/utils";
import { LeagueLogo } from "./LeagueLogo";

const nav = [
  { to: "/", label: "Inicio" },
  { to: "/resultados", label: "Resultados" },
  { to: "/calendario", label: "Calendario" },
  { to: "/estadisticas", label: "Estadísticas" },
  { to: "/equipos", label: "Equipos" },
  { to: "/jugadores", label: "Jugadores" },
] as const;

function LeagueSelect({
  leagues,
  activeSlug,
  className,
}: {
  leagues: PublicLeague[];
  activeSlug?: string | undefined;
  className?: string;
}) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  if (leagues.length === 0) return null;
  return (
    <label
      className={cn(
        "flex items-center gap-2 rounded-md border border-navy-foreground/20 bg-navy-foreground/5 px-2 py-1.5 text-navy-foreground",
        className,
      )}
    >
      <Trophy className="size-4 shrink-0 text-orange" aria-hidden="true" />
      <span className="sr-only">Seleccionar liga</span>
      <select
        aria-label="Seleccionar liga"
        value={activeSlug ?? ""}
        onChange={(event) => {
          const slug = event.target.value;
          if (!slug) return;
          // Team detail pages belong to a single league, so switching leagues
          // there goes back to the teams list of the selected league instead
          // of landing on a team that does not exist in it.
          if (pathname.startsWith("/equipos/")) {
            void navigate({
              to: "/equipos",
              search: (prev) => ({ ...prev, liga: slug }),
            });
            return;
          }
          void navigate({
            to: ".",
            search: (prev) => ({ ...prev, liga: slug }),
          });
        }}
        className="min-w-0 flex-1 bg-transparent font-display text-sm font-semibold uppercase tracking-wide text-navy-foreground outline-none [&>option]:text-navy"
      >
        {leagues.map((league) => (
          <option key={league.id} value={league.slug}>
            {league.shortName ?? league.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { role, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { liga?: string };
  const leagues = useQuery(leaguesQuery()).data ?? [];

  const requestedSlug = typeof search["liga"] === "string" ? search["liga"] : undefined;
  const activeLeague = leagues.find((league) => league.slug === requestedSlug) ?? leagues[0] ?? null;
  const activeSlug = activeLeague?.slug;
  const leagueSearch = withLeagueSearch(activeSlug);
  const brandName = activeLeague?.shortName ?? activeLeague?.name ?? null;
  const brandTagline = activeLeague?.city ?? null;

  const logout = async () => {
    setOpen(false);
    await signOut();
    await navigate({ to: "/" });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-navy-foreground/10 bg-navy-deep/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
          <Link to="/" search={leagueSearch} aria-label="Inicio">
            <LeagueLogo name={brandName} tagline={brandTagline} />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                search={leagueSearch}
                activeOptions={{ exact: item.to === "/" }}
                className="rounded-md px-3 py-2 font-display text-base font-semibold uppercase tracking-wide text-navy-foreground/75 transition-colors hover:text-navy-foreground data-[status=active]:text-orange"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <LeagueSelect leagues={leagues} activeSlug={activeSlug} />
            {!loading &&
              (role === "visitor" ? (
                <Button variant="orange" size="sm" asChild>
                  <Link to="/login">
                    <LogIn /> Iniciar sesión
                  </Link>
                </Button>
              ) : (
                <>
                  <Button variant="orange" size="sm" asChild>
                    <Link to={role === "admin" ? "/admin" : "/arbitro"}>
                      <LayoutDashboard /> {role === "admin" ? "Panel" : "Mis partidos"}
                    </Link>
                  </Button>
                  <Button variant="onNavy" size="sm" onClick={logout}>
                    <LogOut /> Salir
                  </Button>
                </>
              ))}
          </div>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="onNavy" size="icon" className="lg:hidden" aria-label="Abrir menú">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-72 overflow-y-auto border-navy-foreground/10 bg-navy-deep text-navy-foreground"
            >
              <SheetHeader>
                <SheetTitle className="text-left">
                  <LeagueLogo name={brandName} tagline={brandTagline} />
                </SheetTitle>
              </SheetHeader>
              <LeagueSelect
                leagues={leagues}
                activeSlug={activeSlug}
                className="mt-6 border-navy-foreground/20"
              />
              <nav className="mt-4 flex flex-col gap-1">
                {nav.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    search={leagueSearch}
                    onClick={() => setOpen(false)}
                    activeOptions={{ exact: item.to === "/" }}
                    className="rounded-md px-3 py-3 font-display text-xl font-semibold uppercase tracking-wide text-navy-foreground/80 hover:bg-navy-foreground/5 data-[status=active]:bg-navy-foreground/5 data-[status=active]:text-orange"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-8 flex flex-col gap-2">
                {!loading &&
                  (role === "visitor" ? (
                    <Button variant="orange" asChild>
                      <Link to="/login" onClick={() => setOpen(false)}>
                        <LogIn /> Iniciar sesión
                      </Link>
                    </Button>
                  ) : (
                    <>
                      <Button variant="orange" asChild>
                        <Link
                          to={role === "admin" ? "/admin" : "/arbitro"}
                          onClick={() => setOpen(false)}
                        >
                          <LayoutDashboard /> {role === "admin" ? "Panel" : "Mis partidos"}
                        </Link>
                      </Button>
                      <Button variant="onNavy" onClick={logout}>
                        <LogOut /> Salir
                      </Button>
                    </>
                  ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-navy-deep text-navy-foreground">
        <div className="h-1 bg-gradient-orange" />
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-3 md:px-6">
          <div>
            <LeagueLogo name={brandName} tagline={brandTagline} />
            <p className="mt-4 max-w-xs text-sm text-navy-foreground/65">
              Promoviendo el deporte y la convivencia en nuestra comunidad desde la cancha.
            </p>
          </div>
          <div>
            <h3 className="mb-3 text-lg font-bold uppercase text-orange">Secciones</h3>
            <ul className="grid grid-cols-2 gap-2 text-sm text-navy-foreground/75">
              {nav.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} search={leagueSearch} className="hover:text-orange">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-lg font-bold uppercase text-orange">Contacto</h3>
            <ul className="space-y-2 text-sm text-navy-foreground/75">
              <li className="flex items-center gap-2">
                <MapPin className="size-4 text-orange" /> Gimnasio Municipal
                {activeLeague?.city ? `, ${activeLeague.city}` : ""}
              </li>
              <li className="flex items-center gap-2">
                <Mail className="size-4 text-orange" /> contacto@{activeLeague?.slug ?? "liga"}.mx
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-navy-foreground/10 py-4 text-center text-xs text-navy-foreground/50">
          © 2026 {activeLeague?.name ?? "Liga de Básquetbol"}
        </div>
      </footer>
    </div>
  );
}
