// Shared building blocks for the admin panel, so every page uses the same
// type scale, spacing and controls.

import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { ripple } from "./ripple";

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`animate-spin ${className}`} aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`admin-skeleton ${className}`} aria-hidden />;
}

type Variant = "primary" | "secondary" | "share" | "ghost" | "danger" | "danger-soft" | "danger-ghost";
type Size = "sm" | "md" | "icon" | "touch" | "touch-icon";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-button text-white shadow-[0_1px_2px_rgba(1,18,60,0.12),inset_0_1px_0_rgba(255,255,255,0.15)] hover:bg-button-hover",
  secondary: "bg-white text-ink ring-1 ring-inset ring-line shadow-[0_1px_2px_rgba(1,18,60,0.06)] hover:bg-paper",
  // Share buttons: a light green, so sharing (mostly on WhatsApp) stands out.
  share: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100",
  ghost: "text-slate hover:bg-ink/[0.05] hover:text-ink",
  danger: "bg-red-600 text-white hover:bg-red-700",
  // A light red, for actions like Log out that leave but don't destroy anything.
  "danger-soft": "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-100",
  "danger-ghost": "text-red-600 hover:bg-red-50",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-2.5 text-xs",
  md: "h-10 gap-2 px-4 text-[13px]",
  icon: "h-10 w-10 text-[13px]",
  // Phones: a 44px touch target. From sm up: compact like "sm".
  touch: "h-11 gap-2 px-4 text-[13px] sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs",
  // Phones: a 44px square icon button. From sm up: a compact button with its label.
  "touch-icon": "h-11 w-11 text-[13px] sm:h-9 sm:w-auto sm:gap-1.5 sm:px-3 sm:text-xs",
};

export const buttonClass = (variant: Variant = "secondary", size: Size = "md", extra = "") =>
  `relative inline-flex shrink-0 items-center overflow-hidden [&_svg]:shrink-0 justify-center rounded-md font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-button/20 disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${extra}`;

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  className = "",
  children,
  disabled,
  type = "button",
  onPointerDown,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={buttonClass(variant, size, className)}
      onPointerDown={(e) => {
        ripple(e);
        onPointerDown?.(e);
      }}
      {...props}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "secondary",
  size = "md",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

type Tone = "success" | "neutral" | "brand" | "danger";

const TONES: Record<Tone, { badge: string; dot: string }> = {
  success: { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/15", dot: "bg-emerald-500" },
  neutral: { badge: "bg-ink/[0.04] text-slate ring-ink/10", dot: "bg-slate/60" },
  brand: { badge: "bg-tint text-[#c4501a] ring-primary/20", dot: "bg-primary" },
  danger: { badge: "bg-red-50 text-red-700 ring-red-600/15", dot: "bg-red-500" },
};

export function Badge({
  tone = "neutral",
  dot = false,
  size = "md",
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  /** "sm": 11px, for dense lists and tables. */
  size?: "sm" | "md";
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md font-semibold whitespace-nowrap ring-1 ring-inset ${
        size === "sm" ? "gap-1 px-1.5 py-px text-[10px]" : "gap-1.5 px-2 py-0.5 text-[11px]"
      } ${TONES[tone].badge}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${TONES[tone].dot}`} aria-hidden />}
      {children}
    </span>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-slate">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate/60" aria-hidden />}
            {item.href ? (
              <Link href={item.href} className="font-medium transition-colors hover:text-ink">
                {item.label}
              </Link>
            ) : (
              <span className="font-medium text-ink" aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {breadcrumbs && (
          <div className="mb-2">
            <Breadcrumbs items={breadcrumbs} />
          </div>
        )}
        <h1 className="text-2xl font-bold leading-tight tracking-[-0.025em] text-ink">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-slate">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

// Panel form fields (e.g. Store settings), built like the auth ones but compact from sm up.
// Phones keep a 44px field and 16px text, so iOS doesn't zoom in on focus.
// The input leaves room on the left for an icon with `panelInputIconClass`.
const panelFieldBase =
  "w-full rounded-md border border-line bg-white pl-10 pr-3 text-base text-ink transition-[border-color,box-shadow] placeholder:text-slate/55 hover:border-slate/35 focus:border-primary focus:outline-none focus-visible:outline-none! focus:ring-[3px] focus:ring-primary/15 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-500/15 sm:pl-9 sm:text-xs";
export const panelInputClass = `h-11 sm:h-9 ${panelFieldBase}`;
export const panelTextareaClass = `resize-y py-2.5 leading-snug sm:py-2 ${panelFieldBase}`;
/** Icon inside a panel input or textarea, without the vertical position. */
export const panelIconBaseClass = "pointer-events-none absolute left-3.5 h-4 w-4 text-slate/55 sm:left-3";
/** Icon inside a panel input, centred. */
export const panelInputIconClass = `${panelIconBaseClass} top-1/2 -translate-y-1/2`;
export const panelLabelClass = "mb-1 block text-[11px] font-medium text-ink/75";
export const panelHintClass = "mt-1 text-[10px] leading-snug text-slate";
export const panelFieldErrorClass = "admin-fade-in mt-1 text-[11px] font-medium text-red-600";

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-lg border border-line bg-white shadow-[0_1px_2px_rgba(1,18,60,0.04)] ${className}`}>
      {children}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">{children}</h2>;
}

export function formatRelative(iso: string | null): string {
  if (!iso) return "—";
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (abs < 60) return "Just now";
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), "day");
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
