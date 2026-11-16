import { cn } from "@/lib/utils";

const sizes = {
  sm: "size-8 text-[0.65rem]",
  md: "size-11 text-xs",
  lg: "size-16 text-base",
  xl: "size-24 text-2xl",
};

/** Lo mínimo que necesita el escudo; sirve para equipos reales y de ejemplo. */
export interface BadgeTeam {
  short: string;
  hue: number;
  logoUrl?: string | null;
}

/** Escudo del equipo: logo real si existe; si no, iniciales sobre el color del equipo. */
export function TeamBadge({ team, size = "md", className }: { team: BadgeTeam; size?: keyof typeof sizes; className?: string }) {
  if (team.logoUrl) {
    return (
      <img
        src={team.logoUrl}
        alt=""
        aria-hidden="true"
        className={cn("inline-block shrink-0 rounded-full bg-card object-cover ring-2 ring-navy-foreground/80", sizes[size], className)}
      />
    );
  }
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-display font-extrabold tracking-wider text-navy-foreground ring-2 ring-navy-foreground/80",
        sizes[size],
        className,
      )}
      style={{
        backgroundImage: `linear-gradient(145deg, oklch(0.6 0.16 ${team.hue}), oklch(0.36 0.12 ${team.hue}))`,
      }}
      aria-hidden="true"
    >
      {team.short}
    </span>
  );
}
