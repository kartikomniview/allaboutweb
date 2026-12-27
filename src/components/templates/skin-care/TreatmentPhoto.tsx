import Image from "next/image";
import { ViewTransition } from "react";
import type { Treatment } from "./content";

/** A treatment's photo. The same photo on two pages grows from one into the other. */
export default function TreatmentPhoto({
  treatment,
  sizes,
  className,
  preload,
}: {
  treatment: Treatment;
  sizes: string;
  className: string;
  preload?: boolean;
}) {
  return (
    <ViewTransition name={`sc-photo-${treatment.id}`} share="sc-morph" default="none">
      <div className={`relative overflow-hidden bg-(--sc-blush) ${className}`}>
        <Image
          src={treatment.image}
          alt={treatment.alt}
          fill
          sizes={sizes}
          preload={preload}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    </ViewTransition>
  );
}
