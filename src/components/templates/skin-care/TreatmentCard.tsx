import Link from "next/link";
import BookLink from "./BookLink";
import Price, { OfferBadge } from "./Price";
import TreatmentPhoto from "./TreatmentPhoto";
import { ROUTES, findService, getPrice, type Treatment } from "./content";
import { SMALL } from "./ui";

/** The whole card opens the treatment's page; the button goes straight to booking. */
export default function TreatmentCard({ treatment }: { treatment: Treatment }) {
  const { price, regular } = getPrice(findService(treatment.id)!, "single");
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-(--sc-line) bg-white transition active:scale-[0.98] sm:rounded-2xl">
      <TreatmentPhoto treatment={treatment} sizes="(min-width: 1024px) 33vw, 50vw" className="aspect-[3/2] sm:aspect-[4/3]" />
      {treatment.offerPercent && (
        <OfferBadge percent={treatment.offerPercent} className="absolute left-2 top-2 sm:left-3 sm:top-3" />
      )}
      <div className="flex flex-1 flex-col p-2.5 sm:p-5">
        <h3 className="text-[0.8125rem] font-semibold leading-tight sm:text-xl sm:leading-snug">
          <Link
            href={ROUTES.treatment(treatment.id)}
            transitionTypes={["sc-forward"]}
            className="before:absolute before:inset-0 before:rounded-[inherit]"
          >
            {treatment.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-[0.6875rem] text-(--sc-text) sm:text-sm">{treatment.minutes} min</p>
        <p className="mt-2 hidden leading-relaxed text-(--sc-text) sm:block">{treatment.description}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 sm:pt-4">
          <Price price={price} regular={regular} className="text-sm leading-tight sm:text-lg" />
          <BookLink
            treatmentId={treatment.id}
            plan="single"
            aria-label={`Book ${treatment.name}`}
            className={`${SMALL} relative z-10`}
          />
        </div>
      </div>
    </article>
  );
}
