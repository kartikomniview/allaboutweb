"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft } from "lucide-react";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { useBooking } from "./BookingContext";
import PlanToggle from "./PlanToggle";
import Price from "./Price";
import Sheet from "./Sheet";
import {
  BOOKABLE_DAYS,
  BUSINESS,
  CLOSED_WEEKDAY,
  COMBO_SERVICES,
  ROUTES,
  TIME_SLOTS,
  TREATMENT_SERVICES,
  findService,
  formatPrice,
  getPrice,
  planFor,
  planLabel,
} from "./content";
import { ACTION_BAR, H1, H2, PRIMARY, SECONDARY, WRAP } from "./ui";
import { addVisit, formatDay, toDateValue, useToday, type Visit } from "./visits";

const STEPS = ["Choose a treatment", "Pick a day and time", "Your details"];

/** The next open days, starting tomorrow. */
function openDays(today: string) {
  const days: string[] = [];
  const date = new Date(`${today}T00:00`);
  while (days.length < BOOKABLE_DAYS) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== CLOSED_WEEKDAY) days.push(toDateValue(date));
  }
  return days;
}

/** "+91 98765 43210" → "9876543210"; null if it isn't an Indian mobile number. */
function parseMobile(input: string) {
  const digits = input.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

// Defined once so React only calls it on mount, not on every render.
const focusOnMount = (el: HTMLElement | null) => el?.focus({ preventScroll: true });

type Field = "treatment" | "date" | "time" | "name" | "phone";

// Fields stay at 16px on phones: iOS zooms the page when a smaller one gets focus.
const FIELD =
  "mt-1 h-11 w-full rounded-lg border border-[#a88a9c] bg-white px-3 text-base transition-colors aria-invalid:border-[#b3261e] sm:mt-1.5 sm:h-12 sm:rounded-xl sm:px-4";
const CHOICE =
  "relative cursor-pointer rounded-lg border border-(--sc-line) transition hover:border-(--sc-plum) active:scale-95 has-checked:border-(--sc-plum) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--sc-rose) sm:rounded-xl";
const CHIP = `${CHOICE} flex min-h-11 flex-col items-center justify-center whitespace-nowrap px-1 py-1.5 text-center text-xs font-medium has-checked:bg-(--sc-plum) has-checked:text-white sm:min-h-14 sm:text-[0.9375rem]`;

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="sc-rise mt-1 text-xs font-medium text-[#b3261e] sm:mt-2 sm:text-sm">
      {message}
    </p>
  ) : null;
}

export default function BookingFlow() {
  const { treatmentId, setTreatmentId, plan: chosenPlan } = useBooking();
  const today = useToday();
  const days = useMemo(() => (today ? openDays(today) : []), [today]);
  // Coming from a treatment's Book button, the first step is already answered
  const [step, setStep] = useState(treatmentId ? 1 : 0);
  // Which way the last step change went; null until there has been one
  const [direction, setDirection] = useState<"next" | "back" | null>(null);
  const [draft, setDraft] = useState({ date: "", time: "", name: "", phone: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [reviewing, setReviewing] = useState(false);
  const [done, setDone] = useState<Visit | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const treatment = findService(treatmentId);
  const plan = treatment ? planFor(treatment, chosenPlan) : chosenPlan;
  const cost = treatment && getPrice(treatment, plan);
  const phone = parseMobile(draft.phone);

  function update(field: keyof typeof draft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function goTo(next: number) {
    setDirection(next > step ? "next" : "back");
    setErrors({});
    setStep(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found: Partial<Record<Field, string>> = {};
    if (step === 0 && !treatment) found.treatment = "Choose a treatment.";
    if (step === 1 && !draft.date) found.date = "Choose a day.";
    if (step === 1 && !draft.time) found.time = "Choose a time.";
    if (step === 2 && !draft.name.trim()) found.name = "Enter your name.";
    if (step === 2 && !phone) found.phone = "Enter a 10-digit mobile number.";
    setErrors(found);

    const first = Object.keys(found)[0];
    if (first) formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
    else if (step < 2) goTo(step + 1);
    else setReviewing(true);
  }

  function save(sent: boolean) {
    if (!treatment || !cost || !phone) return;
    const visit = addVisit({
      treatmentId: treatment.id,
      price: cost.price,
      plan,
      date: draft.date,
      time: draft.time,
      name: draft.name.trim(),
      phone,
      sent,
    });
    setReviewing(false);
    setDone(visit);
    setTreatmentId(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  if (done) return <Done visit={done} />;

  const total = cost && formatPrice(cost.price);
  const summary = treatment && [
    ["Treatment", treatment.name],
    treatment.includes ? ["Includes", treatment.includes.join(" + ")] : ["Sessions", planLabel(plan)],
    [plan === "course" ? "First session" : "When", draft.date && `${formatDay(draft.date)} at ${draft.time}`],
    ["Name", draft.name.trim()],
    ["Mobile", phone ?? ""],
    ...(cost?.saving ? [["You save", formatPrice(cost.saving)]] : []),
    ["Pay at the studio", total ?? ""],
  ];
  const message =
    summary &&
    [
      `Hi ${BUSINESS.name}, I would like to book an appointment.`,
      ...summary.map(([label, value]) => `${label}: ${value}`),
    ].join("\n");

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col">
      <div className={`${WRAP} max-w-3xl! flex-1 pb-6 pt-3 sm:pb-16 sm:pt-14`}>
        <h1 className={`${H1} max-md:sr-only sm:mb-8`}>Book a visit</h1>
        <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
          {STEPS.map((label, i) => (
            <span key={label} className="h-1 overflow-hidden rounded-full bg-(--sc-line)">
              <span
                className={`block h-full origin-left rounded-full bg-(--sc-plum) transition-transform duration-500 ease-out ${
                  i <= step ? "" : "scale-x-0"
                }`}
              />
            </span>
          ))}
        </div>

        <div key={step} className={direction ? `animate-step-${direction}` : ""}>
          <h2 tabIndex={-1} ref={direction ? focusOnMount : undefined} className={`${H2} mt-3 outline-none! sm:mt-8`}>
            <span className="sr-only">Step {step + 1} of 3: </span>
            {STEPS[step]}
          </h2>

          {step === 0 && (
            <fieldset aria-describedby={errors.treatment && "sc-treatment-error"}>
              <legend className="sr-only">Treatment</legend>
              <FieldError id="sc-treatment-error" message={errors.treatment} />
              <div className="mt-2.5 grid gap-2 sm:mt-6 sm:grid-cols-2 sm:gap-3">
                {[...TREATMENT_SERVICES, ...COMBO_SERVICES].map((s) => {
                  const { price, regular } = getPrice(s, "single");
                  return (
                    <Fragment key={s.id}>
                      {s === COMBO_SERVICES[0] && (
                        <p className="mt-2 text-sm font-bold sm:col-span-2 sm:mt-6 sm:text-xl sm:font-semibold">Combos</p>
                      )}
                      <label
                        className={`${CHOICE} flex items-center gap-3 p-2 has-checked:bg-(--sc-blush) has-checked:ring-1 has-checked:ring-(--sc-plum)`}
                      >
                        <input
                          type="radio"
                          name="treatment"
                          value={s.id}
                          checked={treatmentId === s.id}
                          onChange={() => {
                            setTreatmentId(s.id);
                            setErrors({});
                          }}
                          className="sr-only"
                        />
                        <span className="relative h-12 w-14 shrink-0 overflow-hidden rounded-md sm:h-16 sm:w-20 sm:rounded-lg">
                          <Image src={s.images[0]} alt="" fill sizes="5rem" className="object-cover" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[0.8125rem] font-semibold leading-tight sm:text-base">{s.name}</span>
                          <span className="block text-[0.6875rem] leading-snug text-(--sc-text) sm:text-sm">
                            {s.includes && `${s.includes.join(" + ")}, `}
                            {s.minutes} min
                          </span>
                        </span>
                        <Price
                          price={price}
                          regular={regular}
                          className="shrink-0 flex-col items-end pr-1 text-[0.8125rem] leading-tight sm:text-base"
                        />
                      </label>
                    </Fragment>
                  );
                })}
              </div>
            </fieldset>
          )}

          {step === 1 && (
            <div className="mt-2.5 space-y-4 text-xs sm:mt-6 sm:space-y-8 sm:text-base">
              {treatment && (
                <div className="flex flex-col gap-2.5 rounded-xl bg-(--sc-blush) p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                  <p className="flex items-center justify-between gap-3">
                    <span className="text-[0.8125rem] font-semibold sm:text-base">{treatment.name}</span>
                    <button
                      type="button"
                      onClick={() => goTo(0)}
                      className="sc-tap min-h-8 font-semibold text-(--sc-rose) underline underline-offset-4"
                    >
                      Change
                    </button>
                  </p>
                  {treatment.includes ? (
                    <p className="text-(--sc-text) sm:text-right">{treatment.includes.join(" + ")}</p>
                  ) : (
                    <PlanToggle />
                  )}
                </div>
              )}
              <fieldset className="min-w-0" aria-describedby={errors.date && "sc-date-error"}>
                <legend className="font-semibold">{plan === "course" ? "Day of your first session" : "Day"}</legend>
                <div className="mt-1.5 grid min-h-38 grid-cols-4 gap-1.5 sm:mt-2 sm:grid-cols-6 sm:gap-2">
                  {days.map((day) => {
                    const [weekday, date] = formatDay(day).split(", ");
                    return (
                      <label key={day} className={CHIP}>
                        <input
                          type="radio"
                          name="date"
                          value={day}
                          checked={draft.date === day}
                          onChange={() => update("date", day)}
                          className="sr-only"
                        />
                        <span className="text-[0.6875rem] opacity-80 sm:text-sm">{weekday}</span>
                        {date}
                      </label>
                    );
                  })}
                </div>
                <FieldError id="sc-date-error" message={errors.date} />
              </fieldset>
              <fieldset className="min-w-0" aria-describedby={errors.time && "sc-time-error"}>
                <legend className="font-semibold">Time</legend>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:mt-2 sm:gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <label key={slot} className={CHIP}>
                      <input
                        type="radio"
                        name="time"
                        value={slot}
                        checked={draft.time === slot}
                        onChange={() => update("time", slot)}
                        className="sr-only"
                      />
                      {slot}
                    </label>
                  ))}
                </div>
                <FieldError id="sc-time-error" message={errors.time} />
              </fieldset>
            </div>
          )}

          {step === 2 && (
            <div className="mt-2.5 grid gap-3 text-xs sm:mt-6 sm:grid-cols-2 sm:gap-6 sm:text-base">
              <div>
                <label htmlFor="sc-name" className="font-semibold">
                  Your name
                </label>
                <input
                  id="sc-name"
                  name="name"
                  autoComplete="name"
                  enterKeyHint="next"
                  value={draft.name}
                  onChange={(e) => update("name", e.target.value)}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name && "sc-name-error"}
                  className={FIELD}
                />
                <FieldError id="sc-name-error" message={errors.name} />
              </div>
              <div>
                <label htmlFor="sc-phone" className="font-semibold">
                  Mobile number
                </label>
                <input
                  id="sc-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={draft.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  aria-invalid={!!errors.phone}
                  aria-describedby={errors.phone && "sc-phone-error"}
                  className={FIELD}
                />
                <FieldError id="sc-phone-error" message={errors.phone} />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className={ACTION_BAR}>
        <div className={`${WRAP} max-w-3xl! flex items-center gap-2.5 py-2 sm:py-3`}>
          {step > 0 && (
            <button type="button" onClick={() => goTo(step - 1)} aria-label="Previous step" className={`${SECONDARY} w-11 shrink-0 px-0! sm:w-12`}>
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <button type="submit" className={`${PRIMARY} flex-1`}>
            {step === 2 ? "Review booking" : "Continue"}
            {total && <span className="font-medium tabular-nums opacity-80">{total}</span>}
          </button>
        </div>
      </div>

      <Sheet open={reviewing} onClose={() => setReviewing(false)} title="Check your booking">
        <dl className="rounded-xl bg-(--sc-blush) px-3 text-[0.8125rem] sm:px-4 sm:text-base">
          {summary?.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 border-b border-(--sc-petal) py-2 last:border-b-0">
              <dt className="shrink-0 text-(--sc-text)">{label}</dt>
              <dd className="min-w-0 text-right font-semibold wrap-break-word">{value}</dd>
            </div>
          ))}
        </dl>
        {BUSINESS.whatsapp ? (
          <a
            href={`https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message ?? "")}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => save(true)}
            className={`${PRIMARY} mt-3 w-full`}
          >
            <WhatsAppIcon />
            Send on WhatsApp
          </a>
        ) : (
          <>
            <p className="mt-3 text-xs leading-normal text-(--sc-text) sm:text-sm">
              Online booking isn&apos;t open yet. You can save this visit on your device, but it won&apos;t be sent to
              the studio.
            </p>
            <button type="button" onClick={() => save(false)} className={`${PRIMARY} mt-3 w-full`}>
              Save to My visits
            </button>
          </>
        )}
      </Sheet>
    </form>
  );
}

function Done({ visit }: { visit: Visit }) {
  return (
    <div className={`${WRAP} flex max-w-md! flex-1 flex-col items-center justify-center py-10 text-center`}>
      <span className="sc-pop grid h-16 w-16 place-items-center rounded-full bg-(--sc-plum) text-white" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path className="sc-draw" d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h1 tabIndex={-1} ref={focusOnMount} className={`${H2} mt-4 outline-none!`}>
        {visit.sent ? "One last step on WhatsApp" : "Saved to My visits"}
      </h1>
      <p className="mt-1.5 text-[0.8125rem] leading-normal text-(--sc-text) sm:text-base">
        {findService(visit.treatmentId)?.name}, {formatDay(visit.date)} at {visit.time}.{" "}
        {visit.sent
          ? "Press send in WhatsApp, and we will confirm your time there."
          : "The studio hasn't received this request, because online booking isn't open yet."}
      </p>
      <div className="mt-5 grid w-full gap-2.5">
        <Link href={ROUTES.visits} transitionTypes={["sc-tab"]} className={PRIMARY}>
          See my visits
        </Link>
        <Link href={ROUTES.home} transitionTypes={["sc-tab"]} className={SECONDARY}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
