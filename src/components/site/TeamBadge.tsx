import type { Team } from "@/lib/league-data";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "size-8 text-[0.65rem]",
  md: "size-11 text-xs",
  lg: "size-16 text-base",
  xl: "size-24 text-2xl",
};

/** Escudo simple del equipo; el color viene del dato del equipo (hue). */
export function TeamBadge({ team, size = "md", className }: { team: Team; size?: keyof typeof sizes; className?: string }) {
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
