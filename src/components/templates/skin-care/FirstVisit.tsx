import Image from "next/image";
import ExpandableText from "./ExpandableText";
import { FIRST_VISIT, STUDIO_IMAGE } from "./content";

export default function FirstVisit() {
  return (
    <section
      id="first-visit"
      className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-2 lg:items-center lg:gap-16"
    >
      <div className="relative aspect-[5/4] overflow-hidden rounded-2xl">
        <Image
          src={STUDIO_IMAGE}
          alt="A quiet waiting area with a cane chair beside a garden"
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      <div>
        <h2 className="text-3xl font-medium sm:text-5xl">Your first visit</h2>
        <ol className="mt-6 space-y-3 sm:mt-8 sm:space-y-7">
          {FIRST_VISIT.map((step, i) => (
            <li key={step.title} className="grid grid-cols-[2.5rem_1fr]">
              <span className="text-xl font-semibold text-(--sc-rose)" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <h3 className="text-xl font-semibold">{step.title}</h3>
                <ExpandableText text={step.text} about={step.title} className="max-w-md leading-relaxed sm:mt-1.5" />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
