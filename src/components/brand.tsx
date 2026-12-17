import Link from "next/link";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/constants";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-[1rem] bg-[var(--primary)] text-[var(--primary-foreground)] shadow-soft",
        className,
      )}
      aria-hidden="true"
    >
      {/* Outer circle badge */}
      <svg viewBox="0 0 32 32" fill="none" className="size-6">
        <circle cx="16" cy="16" r="13" stroke="currentColor" strokeWidth="2" opacity="0.9" />
        <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="1" opacity="0.4" />
        {/* Sparkle / AI burst */}
        <path
          d="M16 5 L17.2 8.3 L20.8 8.3 L18 10.7 L19.8 14.3 L16 12.8 L12.2 14.3 L14 10.7 L11.2 8.3 L14.8 8.3 L16 5 Z"
          fill="currentColor"
          opacity="1"
        />
        <path
          d="M16 11 L13 11 L13 13 L16 13 Z M16 19 L13 19 L13 21 L16 21 Z M11 16 L11 19 L13 19 L13 16 Z M19 16 L19 19 L21 19 L21 16 Z"
          fill="currentColor"
          opacity="0.8"
        />
      </svg>
    </span>
  );
}

export function Brand({
  href = "/",
  className,
  showTagline = false,
}: {
  href?: string;
  className?: string;
  showTagline?: boolean;
}) {
  const nameParts = APP_NAME.split(" ");
  const first = nameParts.slice(0, -1).join(" ");
  const last = nameParts[nameParts.length - 1];

  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-2.5 rounded-lg", className)}
      aria-label={`${APP_NAME} home`}
    >
      <BrandMark className="transition-transform duration-300 group-hover:-rotate-3" />
      <span className="flex flex-col leading-none">
        <span className="text-[0.98rem] font-semibold tracking-tight text-[var(--foreground)]">
          {first} <span className="text-[var(--primary)]">{last}</span>
        </span>
        {showTagline ? (
          <span className="mt-1 text-[0.66rem] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
            Everyday copilot
          </span>
        ) : null}
      </span>
    </Link>
  );
}
