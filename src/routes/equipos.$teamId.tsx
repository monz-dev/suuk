import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, UserRound } from "lucide-react";
import { GameCard } from "@/components/site/GameCard";
import { PublicShell } from "@/components/site/PublicShell";
import { SectionHeading } from "@/components/site/SectionHeading";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { games, getPlayersByTeam, getStandings, getTeam } from "@/lib/league-data";

export const Route = createFileRoute("/equipos/$teamId")({
  loader: ({ params }) => {
    const team = getTeam(params.teamId);
    if (!team) throw notFound();
    return { team };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.team.name} · Liga Municipal de Básquetbol Camargo` },
          { name: "description", content: `Plantilla, récord y partidos de ${loaderData.team.name} en la Liga Camargo.` },
          { property: "og:title", content: `${loaderData.team.name} · Liga Camargo` },
          { property: "og:description", content: `Plantilla, récord y partidos de ${loaderData.team.name}.` },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Equipo no disponible · Liga Camargo" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => (
    <PublicShell>
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-4xl font-extrabold uppercase text-navy">Equipo no encontrado</h1>
        <Link to="/equipos" className="mt-6 inline-block font-semibold text-orange hover:underline">
          Ver todos los equipos
        </Link>
      </div>
    </PublicShell>
  ),
  component: TeamPage,
});

function TeamPage() {
  const { team } = Route.useLoaderData();
  const roster = getPlayersByTeam(team.id);
  const standings = getStandings();
  const pos = standings.findIndex((r) => r.team.id === team.id);
  const row = standings[pos]!;
  const teamGames = games.filter((g) => g.homeId === team.id || g.awayId === team.id);

  return (
    <PublicShell>
      <section className="court-lines bg-gradient-navy text-navy-foreground">
        <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-14">
          <Link to="/equipos" className="inline-flex items-center gap-1.5 text-sm text-navy-foreground/70 hover:text-orange">
            <ArrowLeft className="size-4" /> Equipos
          </Link>
          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-center">
            <TeamBadge team={team} size="xl" />
            <div className="flex-1">
              <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-orange">{team.category}</p>
              <h1 className="text-5xl font-extrabold uppercase leading-none md:text-6xl">{team.name}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-navy-foreground/75">
                <UserRound className="size-4 text-orange" /> Entrenador: {team.coach} · Fundado en {team.founded}
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-6">
              {[
                { label: "Posición", value: `${pos + 1}°` },
                { label: "Récord", value: `${row.wins}-${row.losses}` },
                { label: "Dif", value: row.diff > 0 ? `+${row.diff}` : row.diff },
              ].map((s) => (
                <div key={s.label}>
                  <dt className="font-display text-xs font-semibold uppercase tracking-widest text-navy-foreground/60">{s.label}</dt>
                  <dd className="scoreboard text-4xl">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 md:px-6">
        <section>
          <SectionHeading eyebrow="Plantilla" title="Jugadores" />
          <div className="overflow-hidden rounded-xl border bg-card shadow-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-navy hover:bg-navy">
                  <TableHead className="w-14 text-navy-foreground/70">No.</TableHead>
                  <TableHead className="text-navy-foreground/70">Jugador</TableHead>
                  <TableHead className="hidden text-navy-foreground/70 sm:table-cell">Posición</TableHead>
                  <TableHead className="text-center text-navy-foreground/70">PPJ</TableHead>
                  <TableHead className="text-center text-navy-foreground/70">RPJ</TableHead>
                  <TableHead className="text-center text-navy-foreground/70">APJ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roster.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="scoreboard text-xl text-orange">{p.number}</TableCell>
                    <TableCell className="font-semibold text-navy">{p.name}</TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">{p.position}</TableCell>
                    <TableCell className="text-center tabular-nums">{(p.points / p.games).toFixed(1)}</TableCell>
                    <TableCell className="text-center tabular-nums">{(p.rebounds / p.games).toFixed(1)}</TableCell>
                    <TableCell className="text-center tabular-nums">{(p.assists / p.games).toFixed(1)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        <section>
          <SectionHeading eyebrow="Temporada" title="Partidos" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {teamGames.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
