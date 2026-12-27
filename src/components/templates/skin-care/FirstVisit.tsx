import Image from "next/image";
import { FIRST_VISIT, STUDIO_IMAGE } from "./content";
import { H2 } from "./ui";

export default function FirstVisit() {
  return (
    <section className="grid gap-3 sm:gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
      <div className="relative aspect-[5/2] overflow-hidden rounded-xl sm:aspect-[5/4] sm:rounded-2xl">
        <Image
          src={STUDIO_IMAGE}
          alt="A quiet waiting area with a cane chair beside a garden"
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      <div>
        <h2 className={H2}>Your first visit</h2>
        <ol className="mt-2 space-y-2.5 sm:mt-8 sm:space-y-7">
          {FIRST_VISIT.map((step, i) => (
            <li key={step.title} className="grid grid-cols-[1.25rem_1fr] sm:grid-cols-[2.5rem_1fr]">
              <span className="text-[0.8125rem] font-bold text-(--sc-rose) sm:text-xl sm:font-semibold" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <h3 className="text-[0.8125rem] font-semibold sm:text-xl">{step.title}</h3>
                <p className="max-w-md text-xs leading-normal text-(--sc-text) sm:mt-1.5 sm:text-base sm:leading-relaxed">
                  {step.text}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
