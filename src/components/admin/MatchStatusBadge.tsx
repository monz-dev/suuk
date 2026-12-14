import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/site/GameCard";
import { mapStatus } from "@/lib/public-data";

/** Estado de un partido leído de Supabase, incluido el estado "cancelado". */
export function MatchStatusBadge({ status }: { status: string }) {
  if (status === "cancelled") {
    return (
      <Badge variant="muted" className="uppercase">
        Cancelado
      </Badge>
    );
  }
  return <StatusBadge status={mapStatus(status)} />;
}
