"use client";

import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from "react";
import { X } from "lucide-react";

/** How far down the sheet has to be dragged to close it */
const CLOSE_AFTER = 90;

/** Pop-up: slides up from the bottom on phones (drag down to close), centred on larger screens. */
export default function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragFrom = useRef<number | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    const onButton = (event.target as Element).closest("button");
    if (onButton || event.pointerType === "mouse" || window.innerWidth >= 640) return;
    dragFrom.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const dialog = dialogRef.current;
    if (dragFrom.current === null || !dialog) return;
    dialog.style.transition = "none";
    dialog.style.translate = `0 ${Math.max(0, event.clientY - dragFrom.current)}px`;
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const dialog = dialogRef.current;
    if (dragFrom.current === null || !dialog) return;
    const distance = event.clientY - dragFrom.current;
    dragFrom.current = null;
    // Back to the stylesheet's transition, so it glides from where the finger left it
    dialog.style.transition = "";
    void dialog.offsetHeight;
    dialog.style.translate = "";
    if (event.type === "pointerup" && distance > CLOSE_AFTER) dialog.close();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      className="sc-sheet"
    >
      <div className="flex max-h-[inherit] flex-col">
        <div
          onPointerDown={startDrag}
          onPointerMove={drag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="touch-none px-4 pt-2 sm:px-6 sm:pt-5"
        >
          <span className="mx-auto block h-1 w-9 rounded-full bg-(--sc-line) sm:hidden" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <h2 id={titleId} className="text-base font-bold leading-tight sm:text-xl">
              {title}
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="-mr-2.5 grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:bg-(--sc-blush) active:scale-90"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto overscroll-contain px-4 pb-[calc(1rem_+_env(safe-area-inset-bottom))] sm:px-6 sm:pb-6">
          {children}
        </div>
      </div>
    </dialog>
  );
}
