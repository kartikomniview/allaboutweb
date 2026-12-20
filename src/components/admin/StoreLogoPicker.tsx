"use client";

import { useRef, useState } from "react";
import { ChevronRight, ImagePlus, Pencil, Trash2 } from "lucide-react";
import { uploadStoreLogo } from "@/lib/adminStore";
import { ripple } from "./ripple";
import { Button, Spinner } from "./ui";

/** The store's logo, or its first letter when there's none. `className` sets the size. */
export function StoreLogo({ logo, name, className = "h-10 w-10 text-[15px]" }: { logo: string; name: string; className?: string }) {
  const initial = (name.match(/[\p{L}\p{N}]/u)?.[0] ?? "S").toUpperCase();
  if (logo) {
    return (
      <span className={`block shrink-0 overflow-hidden rounded-md bg-white ring-1 ring-inset ring-line ${className}`}>
        {/* Plain img: the URL comes from the store's settings. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt={`${name} logo`} className="h-full w-full object-contain" />
      </span>
    );
  }
  return (
    <span className={`grid shrink-0 place-items-center rounded-md bg-primary font-bold text-white ${className}`} aria-hidden>
      {initial}
    </span>
  );
}

/** The empty logo spot: a dashed tile with an upload icon (or a spinner while uploading). */
function LogoPlaceholder({ uploading, className }: { uploading: boolean; className: string }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-md border-2 border-dashed border-primary/45 bg-tint/60 text-primary transition-colors ${className}`}
      aria-hidden
    >
      {uploading ? <Spinner className="h-5 w-5" /> : <ImagePlus className="h-[45%] w-[45%]" strokeWidth={1.75} />}
    </span>
  );
}

// Picks, uploads and removes the store logo. `onChange` gets the new URL ("" to remove);
// it can be async (the dashboard saves straight away) and the picker waits for it.
// Without a logo it shows a dashed placeholder to tap, so adding one is hard to miss.
export default function StoreLogoPicker({
  logo,
  storeName,
  onChange,
  layout = "settings",
  className = "h-10 w-10",
  onError,
}: {
  logo: string;
  storeName: string;
  onChange: (url: string) => void | Promise<void>;
  /**
   * "settings": preview, buttons and help text. "dashboard": a full-width row for a card.
   * "thumb": just the tile, tap to upload or change (remove lives in Settings).
   */
  layout?: "settings" | "dashboard" | "thumb";
  /** "thumb" only: the tile's size. */
  className?: string;
  /** "thumb" only: the tile has no room for an error, so the parent shows it. */
  onError?: (message: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [error, setErrorState] = useState<string | null>(null);
  const setError = (message: string | null) => {
    setErrorState(message);
    onError?.(message);
  };
  const uploading = busy === "upload";
  const openPicker = () => busy === null && inputRef.current?.click();

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy("upload");
    setError(null);
    try {
      await onChange(await uploadStoreLogo(file));
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't upload the logo. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    setBusy("remove");
    setError(null);
    try {
      await onChange("");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't remove the logo. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept="image/png,image/jpeg,image/webp,image/avif"
      className="sr-only"
      tabIndex={-1}
      onChange={(e) => {
        pick(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );

  const buttons = (size: "sm" | "md", short = false) => (
    <div className="flex flex-wrap items-center gap-2">
      <Button size={size} onClick={openPicker} disabled={busy !== null}>
        {uploading ? <Spinner className="h-4 w-4" /> : <ImagePlus className="h-4 w-4 text-slate" aria-hidden />}
        {uploading ? "Uploading…" : logo ? (short ? "Change" : "Change logo") : "Upload logo"}
      </Button>
      {logo && (
        <Button size={size} variant="danger-ghost" onClick={remove} disabled={busy !== null} loading={busy === "remove"}>
          {busy !== "remove" && <Trash2 className="h-4 w-4" aria-hidden />}
          Remove
        </Button>
      )}
    </div>
  );

  const errorText = error && (
    <p role="alert" className="admin-fade-in mt-1.5 text-xs font-medium text-red-600">
      {error}
    </p>
  );

  if (layout === "thumb") {
    // Just the tile: the logo with a small edit badge, or the dashed placeholder.
    // The file input sits outside the button so its click doesn't bubble back into it.
    return (
      <>
        <button
          type="button"
          onClick={openPicker}
          onPointerDown={ripple}
          disabled={busy !== null}
          aria-label={uploading ? "Uploading logo" : logo ? "Change logo" : "Upload logo"}
          className="group relative block shrink-0 rounded-md disabled:cursor-wait"
        >
          {logo && !uploading ? (
            <>
              <StoreLogo logo={logo} name={storeName} className={`${className} text-[13px]`} />
              <span
                className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-white text-slate shadow ring-1 ring-line"
                aria-hidden
              >
                <Pencil className="h-2.5 w-2.5" />
              </span>
            </>
          ) : (
            <LogoPlaceholder uploading={uploading} className={`${className} group-hover:bg-tint`} />
          )}
        </button>
        {fileInput}
      </>
    );
  }

  if (layout === "dashboard") {
    // No logo yet: the whole row is the upload button, with the placeholder in front.
    if (!logo) {
      return (
        <div>
          <button
            type="button"
            onClick={openPicker}
            onPointerDown={ripple}
            disabled={busy !== null}
            className="group relative flex w-full items-center gap-3 overflow-hidden p-3 text-left transition-colors hover:bg-tint/30 disabled:cursor-wait sm:p-4"
          >
            <LogoPlaceholder uploading={uploading} className="h-11 w-11 group-hover:bg-tint" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-ink">{uploading ? "Uploading…" : "Add your logo"}</span>
              <span className="block text-[11px] text-slate">Shown on your catalog</span>
            </span>
            {!uploading && (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-primary">
                Upload
                <ChevronRight className="h-4 w-4" aria-hidden />
              </span>
            )}
          </button>
          {error && <div className="px-3 pb-3 sm:px-4">{errorText}</div>}
          {fileInput}
        </div>
      );
    }
    return (
      <div className="p-3 sm:p-4">
        <div className="flex items-center gap-3">
          <StoreLogo logo={logo} name={storeName} className="h-11 w-11 text-[15px]" />
          <span className="min-w-0 flex-1 text-[13px] font-semibold text-ink">Logo</span>
          {buttons("sm", true)}
        </div>
        {errorText}
        {fileInput}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-4">
        {logo ? (
          <StoreLogo logo={logo} name={storeName} className="h-16 w-16 text-[22px]" />
        ) : (
          <button
            type="button"
            onClick={openPicker}
            onPointerDown={ripple}
            disabled={busy !== null}
            aria-label="Upload logo"
            className="group relative shrink-0 overflow-hidden rounded-md disabled:cursor-wait"
          >
            <LogoPlaceholder uploading={uploading} className="h-16 w-16 group-hover:bg-tint" />
          </button>
        )}
        <div className="min-w-0">
          {buttons("md")}
          <p className="mt-1.5 text-[10px] leading-snug text-slate">
            A square logo works best (PNG with a transparent background, or JPG). Shown at the top of your catalog.
          </p>
        </div>
      </div>
      {errorText}
      {fileInput}
    </div>
  );
}
