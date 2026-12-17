import { cn } from "@/lib/utils";

export function BallMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18" className="fill-orange" />
      <g className="stroke-navy-deep" strokeWidth="1.8" fill="none" strokeLinecap="round">
        <circle cx="20" cy="20" r="18" />
        <path d="M2 20h36M20 2v36" />
        <path d="M7.5 7.5c5 4 5 21 0 25M32.5 7.5c-5 4-5 21 0 25" />
      </g>
    </svg>
  );
}

export function LeagueLogo({
  className,
  light = true,
  name,
  tagline,
}: {
  className?: string;
  light?: boolean;
  name?: string | null;
  tagline?: string | null;
}) {
  const title = name?.trim() || "Liga de Básquetbol";
  const subtitle = tagline?.trim() || "Básquetbol Municipal";
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <BallMark className="size-9 shrink-0" />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-xl font-extrabold uppercase tracking-wide",
            light ? "text-navy-foreground" : "text-navy",
          )}
        >
          {title}
        </span>
        <span className="font-display text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-orange">
          {subtitle}
        </span>
      </span>
    </span>
  );
}
