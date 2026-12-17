"use client";

import type { FormEvent, ReactNode } from "react";
import { TriangleAlert, X } from "lucide-react";
import { authButtonClass, authSecondaryButtonClass } from "./AuthLayout";
import { useOverlay } from "./ecatalog/useOverlay";
import { ripple } from "./ripple";
import { Spinner } from "./ui";

// The screen an "edit" action opens, so pages can show details read-only and change one
// thing at a time: a bottom sheet on phones (rides above the keyboard), a centred card on
// desktop. With `onSubmit` the body is a form with Cancel and Save pinned at the bottom;
// without it the body brings its own controls (e.g. the WhatsApp request form).
export default function EditSheet({
  title,
  subtitle,
  onClose,
  onSubmit,
  saving = false,
  saveLabel = "Save",
  error,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  onSubmit?: () => void;
  saving?: boolean;
  saveLabel?: string;
  /** A problem saving, shown above the buttons. */
  error?: string | null;
  children: ReactNode;
}) {
  const panelRef = useOverlay<HTMLDivElement>(onClose, saving);
  const close = () => !saving && onClose();

  const body = <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-1 sm:px-6">{children}</div>;
  const footer = onSubmit && (
    <div className="shrink-0 border-t border-line bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pb-5">
      {error && (
        <p
          role="alert"
          className="admin-fade-in mb-3 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] font-medium text-red-700"
        >
          <TriangleAlert className="mt-px h-4 w-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={close} disabled={saving} onPointerDown={ripple} className={`${authSecondaryButtonClass} flex-1`}>
          Cancel
        </button>
        <button type="submit" disabled={saving} onPointerDown={ripple} className={`${authButtonClass} flex-[2]`}>
          {saving && <Spinner className="h-4 w-4" />}
          {saving ? "Saving…" : saveLabel}
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="admin-fade-in fixed inset-0 z-[110] flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center sm:p-6"
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-sheet-title"
        tabIndex={-1}
        className="admin-pop-in flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-lg bg-white shadow-2xl focus:outline-none sm:max-h-[86dvh] sm:max-w-[460px] sm:rounded-lg"
      >
        <span className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line sm:hidden" aria-hidden />
        <header className="flex shrink-0 items-center gap-2 pb-1 pl-4 pr-2 pt-1 sm:pl-6 sm:pt-3">
          <div className="min-w-0 flex-1">
            <h2 id="edit-sheet-title" className="truncate text-[17px] font-bold tracking-[-0.01em] text-ink">
              {title}
            </h2>
            {subtitle && <p className="text-[13px] leading-snug text-slate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={close}
            onPointerDown={ripple}
            aria-label="Close"
            className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full text-ink transition-colors hover:bg-ink/[0.05]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </header>
        {onSubmit ? (
          <form
            noValidate
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              if (!saving) onSubmit();
            }}
          >
            {body}
            {footer}
          </form>
        ) : (
          <>
            {body}
            <div className="h-[env(safe-area-inset-bottom)] shrink-0" />
          </>
        )}
      </div>
    </div>
  );
}
