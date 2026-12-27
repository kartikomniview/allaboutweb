import Image from "next/image";
import Link from "next/link";
import { CONCERNS, ROUTES, TREATMENTS } from "./content";
import { H2, WRAP } from "./ui";

// Each concern borrows the photo of a treatment for it, without repeating one
const PHOTOS: Record<(typeof CONCERNS)[number]["id"], string> = {
  breakouts: "clarifying-facial",
  dryness: "hydrating-facial",
  dullness: "body-polish",
  "dark-spots": "brightening-serum",
  tension: "sculpting-massage",
};

export default function Concerns() {
  return (
    <section className={`${WRAP} pt-4 sm:pt-20`}>
      <h2 className={H2}>What brings you in?</h2>
      <ul className="no-scrollbar -mx-4 mt-2.5 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-8 sm:grid sm:grid-cols-5 sm:gap-6 sm:overflow-visible sm:px-0">
        {CONCERNS.map((concern, i) => (
          <li key={concern.id} className="sc-rise shrink-0" style={{ "--i": i } as React.CSSProperties}>
            <Link
              href={ROUTES.concern(concern.id)}
              transitionTypes={["sc-forward"]}
              className="group block w-17 text-center transition active:scale-95 sm:w-auto"
            >
              <span className="relative mx-auto block aspect-square w-16 overflow-hidden rounded-full ring-1 ring-(--sc-line) ring-offset-2 transition group-hover:ring-(--sc-rose) sm:w-full sm:max-w-32">
                <Image
                  src={TREATMENTS.find((t) => t.id === PHOTOS[concern.id])!.image}
                  alt=""
                  fill
                  sizes="(min-width: 640px) 8rem, 4rem"
                  className="object-cover"
                />
              </span>
              <span className="mt-2 block text-[0.6875rem] font-medium leading-tight sm:mt-4 sm:text-base">
                {concern.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
