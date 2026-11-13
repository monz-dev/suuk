import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && (
          <p className="mb-1 font-display text-sm font-semibold uppercase tracking-[0.2em] text-orange">{eyebrow}</p>
        )}
        <h2 className="text-3xl font-extrabold uppercase text-navy md:text-4xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <section className="court-lines bg-gradient-navy text-navy-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 md:px-6 md:py-16">
        <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-orange">{eyebrow}</p>
        <h1 className="mt-2 text-5xl font-extrabold uppercase leading-none md:text-6xl">{title}</h1>
        {description && <p className="mt-4 max-w-2xl text-navy-foreground/75">{description}</p>}
        <div className="mt-6 h-1 w-20 rounded-full bg-gradient-orange" />
      </div>
    </section>
  );
}
