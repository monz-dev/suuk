import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2, Save } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminGetMyLeague, adminSaveLeague } from "@/lib/admin.functions";
import type { AdminLeague } from "@/lib/admin-types";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/admin/liga")({
  head: () => ({
    meta: [
      { title: "Mi liga · Administración" },
      {
        name: "description",
        content: "Configura el nombre, identificador y ciudad de tu liga.",
      },
      { property: "og:title", content: "Mi liga · Administración" },
      { property: "og:description", content: "Configuración de la liga." },
    ],
  }),
  component: AdminLeaguePage,
});

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

function AdminLeaguePage() {
  const { accessToken } = useAuth();

  const leagueQuery = useQuery({
    queryKey: ["admin", "league"],
    queryFn: () => adminGetMyLeague({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  return (
    <>
      <AdminPageHeader
        title="Mi liga"
        description="Nombre, identificador público y ciudad de tu liga."
      />
      {leagueQuery.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Cargando configuración de la liga...
        </div>
      ) : leagueQuery.isError ? (
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {leagueQuery.error instanceof Error
            ? leagueQuery.error.message
            : "No se pudo cargar la configuración de la liga."}
        </p>
      ) : (
        <LeagueForm
          key={leagueQuery.data?.id ?? "new"}
          league={leagueQuery.data ?? null}
        />
      )}
    </>
  );
}

function LeagueForm({ league }: { league: AdminLeague | null }) {
  const { accessToken, refreshProfile } = useAuth();
  const queryClient = useQueryClient();

  const [name, setName] = useState(league?.name ?? "");
  const [shortName, setShortName] = useState(league?.shortName ?? "");
  const [slug, setSlug] = useState(league?.slug ?? "");
  const [city, setCity] = useState(league?.city ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(league));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const publicSlug = slug || "tu-liga";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    if (!trimmedName) {
      setError("El nombre de la liga es obligatorio.");
      return;
    }
    if (!trimmedSlug) {
      setError("El identificador de la liga es obligatorio.");
      return;
    }
    setBusy(true);
    try {
      await adminSaveLeague({
        data: {
          accessToken: accessToken!,
          name: trimmedName,
          shortName: shortName.trim() || null,
          slug: trimmedSlug,
          city: city.trim() || null,
        },
      });
      await refreshProfile();
      await queryClient.invalidateQueries({ queryKey: ["admin", "league"] });
      toast.success(league ? "Liga actualizada" : "Liga creada");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar la liga.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {!league && (
        <Panel title="Primeros pasos">
          <p className="px-5 py-4 text-sm text-muted-foreground">
            Aún no tienes una liga configurada. Crea tu liga para empezar a administrar equipos,
            jugadores, árbitros y torneos. El identificador es el que se usa en la dirección
            pública (por ejemplo, <code className="font-semibold">liga-camargo</code>).
          </p>
        </Panel>
      )}

      <Panel title={league ? "Datos de la liga" : "Crear liga"}>
        <form onSubmit={submit} className="grid gap-5 p-5 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="league-name">Nombre de la liga</Label>
            <Input
              id="league-name"
              required
              value={name}
              placeholder="Liga Municipal de Básquetbol"
              onChange={(event) => {
                const next = event.target.value;
                setName(next);
                if (!slugEdited) setSlug(slugify(next));
              }}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="league-short-name">Nombre corto</Label>
            <Input
              id="league-short-name"
              value={shortName}
              placeholder="Liga Municipal"
              onChange={(event) => setShortName(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Se muestra en el encabezado y el menú cuando el nombre completo es muy largo.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="league-slug">Identificador público</Label>
            <Input
              id="league-slug"
              required
              value={slug}
              placeholder="liga-camargo"
              onChange={(event) => {
                setSlugEdited(true);
                setSlug(slugify(event.target.value));
              }}
            />
            <p className="text-xs text-muted-foreground">
              Solo minúsculas, números y guiones simples. Debe ser único entre todas las ligas.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="league-city">Ciudad</Label>
            <Input
              id="league-city"
              value={city}
              placeholder="Chihuahua"
              onChange={(event) => setCity(event.target.value)}
            />
          </div>

          <div className="rounded-lg border bg-muted/40 px-4 py-3 md:col-span-2">
            <p className="font-display text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Enlace público
            </p>
            <p className="mt-1 break-all font-mono text-sm text-navy">
              {origin}/?liga={publicSlug}
            </p>
          </div>

          {error && (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive md:col-span-2">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 md:col-span-2">
            <Button type="submit" variant="orange" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <Save />}
              {league ? "Guardar cambios" : "Crear liga"}
            </Button>
            {league && (
              <Button variant="outline" asChild>
                <Link to="/" search={{ liga: league.slug }}>
                  <ExternalLink /> Ver página pública
                </Link>
              </Button>
            )}
          </div>
        </form>
      </Panel>
    </div>
  );
}
