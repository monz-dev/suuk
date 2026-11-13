import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "shrink-0 rounded-full border px-4 py-1.5 font-display text-sm font-semibold uppercase tracking-wider transition-colors",
        active ? "border-navy bg-navy text-navy-foreground" : "bg-card text-muted-foreground hover:border-orange hover:text-orange",
      )}
    >
      {children}
    </button>
  );
}
