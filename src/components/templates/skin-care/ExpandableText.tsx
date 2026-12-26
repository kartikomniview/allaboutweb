"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

/** A description that phones show only after a tap. From `sm` up it is always visible. */
export default function ExpandableText({
  text,
  about,
  className = "",
}: {
  text: string;
  /** What the text describes, so screen readers can tell the buttons apart */
  about: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={id}
        className="flex min-h-11 items-center gap-1 self-start font-medium text-(--sc-rose) sm:hidden"
      >
        {open ? "Hide details" : "Details"}
        <span className="sr-only"> about {about}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <p id={id} className={`text-(--sc-text) sm:block ${open ? "" : "hidden"} ${className}`}>
        {text}
      </p>
    </>
  );
}
