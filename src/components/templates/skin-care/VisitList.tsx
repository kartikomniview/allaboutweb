"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CalendarDays } from "lucide-react";
import BookLink from "./BookLink";
import Sheet from "./Sheet";
import { BUSINESS, ROUTES, findTreatment, formatPrice, planLabel, planPrice } from "./content";
import { H2, PRIMARY, SECONDARY, SMALL } from "./ui";
import { formatDay, removeVisit, useVisits, type Visit } from "./visits";

/** Visits saved on this device. */
export default function VisitList() {
  const visits = useVisits();
  // Kept after closing, so the pop-up isn't emptied while it slides away
  const [selected, setSelected] = useState<Visit | null>(null);
  const [confirming, setConfirming] = useState(false);

  // Unknown until the browser has read them
  if (!visits) return <div className="min-h-80" aria-busy="true" />;

  if (!visits.upcoming.length && !visits.past.length) {
    return (
      <div className="sc-rise mx-auto flex max-w-xs flex-col items-center py-14 text-center sm:py-20">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-(--sc-blush) text-(--sc-rose)">
          <CalendarDays className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className={`${H2} mt-4`}>No visits yet</h2>
        <p className="mt-1 text-xs leading-normal text-(--sc-text) sm:text-base">
          When you book a treatment on this device, it shows up here.
        </p>
        <Link href={ROUTES.treatments} transitionTypes={["sc-tab"]} className={`${PRIMARY} mt-5`}>
          Browse treatments
        </Link>
      </div>
    );
  }

  const cancelMessage =
    selected &&
    `Hi ${BUSINESS.name}, please cancel my visit for ${findTreatment(selected.treatmentId)?.name} on ${formatDay(selected.date)} at ${selected.time}. Name: ${selected.name}`;

  function confirmRemoval() {
    if (selected) removeVisit(selected.id);
    setConfirming(false);
  }

  const list = (items: Visit[], past: boolean) => (
    <ul className="mt-2 grid gap-2.5 sm:mt-5 sm:grid-cols-2 sm:gap-5">
      {items.map((visit, i) => {
        const treatment = findTreatment(visit.treatmentId);
        if (!treatment) return null;
        return (
          <li
            key={visit.id}
            className="sc-rise rounded-xl border border-(--sc-line) p-2.5 sm:rounded-2xl sm:p-5"
            style={{ "--i": i } as React.CSSProperties}
          >
            <div className="flex gap-3">
              <span className="relative h-16 w-18 shrink-0 overflow-hidden rounded-lg sm:h-20 sm:w-24">
                <Image src={treatment.image} alt="" fill sizes="6rem" className="object-cover" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-[0.8125rem] font-semibold leading-tight sm:text-lg">{treatment.name}</h3>
                <p className="mt-0.5 text-xs font-medium text-(--sc-rose) sm:text-base">
                  {formatDay(visit.date)}, {visit.time}
                </p>
                <p className="mt-0.5 text-[0.6875rem] text-(--sc-text) sm:text-sm">
                  {planLabel(visit.plan)}, {formatPrice(planPrice(treatment.price, visit.plan))}
                </p>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-(--sc-line) pt-2 sm:mt-4 sm:pt-4">
              <p className="text-[0.6875rem] text-(--sc-text) sm:text-sm">
                {past ? "Past visit" : visit.sent ? "The studio confirms on WhatsApp" : "Not sent to the studio"}
              </p>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={`Remove ${treatment.name}, ${formatDay(visit.date)}`}
                  onClick={() => {
                    setSelected(visit);
                    setConfirming(true);
                  }}
                  className={SMALL}
                >
                  Remove
                </button>
                {past && (
                  <BookLink treatmentId={treatment.id} plan={visit.plan} className={SMALL}>
                    Book again
                  </BookLink>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="space-y-6 sm:space-y-14">
      {visits.upcoming.length > 0 && (
        <section>
          <h2 className={H2}>Upcoming</h2>
          {list(visits.upcoming, false)}
        </section>
      )}
      {visits.past.length > 0 && (
        <section>
          <h2 className={H2}>Past</h2>
          {list(visits.past, true)}
        </section>
      )}

      <Sheet open={confirming} onClose={() => setConfirming(false)} title="Remove this visit?">
        {selected && (
          <>
            <p className="text-[0.8125rem] leading-normal text-(--sc-text) sm:text-base">
              {findTreatment(selected.treatmentId)?.name}, {formatDay(selected.date)} at {selected.time}, will be removed
              from this device.
              {selected.sent && " This doesn't cancel it with the studio, so please message them too."}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => setConfirming(false)} className={`${SECONDARY} px-3!`}>
                Keep it
              </button>
              {selected.sent && BUSINESS.whatsapp ? (
                <a
                  href={`https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(cancelMessage ?? "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={confirmRemoval}
                  className={`${PRIMARY} px-3!`}
                >
                  Message and remove
                </a>
              ) : (
                <button type="button" onClick={confirmRemoval} className={`${PRIMARY} px-3!`}>
                  Remove
                </button>
              )}
            </div>
          </>
        )}
      </Sheet>
    </div>
  );
}
