"use client";

import { useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { useBooking } from "./BookingContext";
import PlanToggle from "./PlanToggle";
import {
  BOOKABLE_DAYS,
  BUSINESS,
  CLOSED_WEEKDAY,
  COURSE,
  TIME_SLOTS,
  TREATMENTS,
  formatPrice,
  planPrice,
} from "./content";

const noSubscription = () => () => {};
// The page is prerendered, so today's date is only known in the browser.
const useToday = () =>
  useSyncExternalStore(
    noSubscription,
    () => new Date().toDateString(),
    () => null
  );

/** The next open days, starting tomorrow. */
function openDays(today: string) {
  const days: { value: string; weekday: string; day: string }[] = [];
  const date = new Date(today);
  while (days.length < BOOKABLE_DAYS) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() === CLOSED_WEEKDAY) continue;
    const weekday = date.toLocaleDateString("en-IN", { weekday: "short" });
    const day = date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    days.push({ value: `${weekday}, ${day}`, weekday, day });
  }
  return days;
}

/** "+91 98765 43210" → "9876543210"; null if it isn't an Indian mobile number. */
function parseMobile(input: string) {
  const digits = input.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

// Defined once so React only calls it on mount, not on every render.
const focusOnMount = (el: HTMLElement | null) => el?.focus();

type Field = "date" | "time" | "name" | "phone";
type Request = { date: string; time: string; name: string; phone: string };

const FIELD =
  "mt-1.5 h-11 w-full sm:h-12 rounded-xl border border-[#a88a9c] bg-white px-4 text-base text-(--sc-plum) aria-invalid:border-[#b3261e]";
const CHOICE =
  "relative flex min-h-10 cursor-pointer flex-col items-center justify-center whitespace-nowrap rounded-xl border border-(--sc-line) px-1 py-1.5 text-center text-[0.8125rem] sm:min-h-12 sm:text-[0.9375rem] font-medium transition-colors hover:border-(--sc-plum) has-checked:border-(--sc-plum) has-checked:bg-(--sc-plum) has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--sc-rose)";

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="mt-2 text-sm font-medium text-[#b3261e]">
      {message}
    </p>
  ) : null;
}

export default function Booking() {
  const { treatmentId, setTreatmentId, plan } = useBooking();
  const today = useToday();
  const days = useMemo(() => (today ? openDays(today) : []), [today]);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [request, setRequest] = useState<Request | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const treatment = TREATMENTS.find((t) => t.id === treatmentId) ?? TREATMENTS[0];
  const total = formatPrice(planPrice(treatment.price, plan));
  const sessions = plan === "course" ? `Course of ${COURSE.sessions}` : "One session";

  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (field: Field) => String(data.get(field) ?? "").trim();
    const phone = parseMobile(text("phone"));

    const found: Partial<Record<Field, string>> = {};
    if (!text("date")) found.date = "Choose a day.";
    if (!text("time")) found.time = "Choose a time.";
    if (!text("name")) found.name = "Enter your name.";
    if (!phone) found.phone = "Enter a 10-digit mobile number.";
    setErrors(found);

    const first = (["date", "time", "name", "phone"] as const).find((field) => found[field]);
    if (first || !phone) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setRequest({ date: text("date"), time: text("time"), name: text("name"), phone });
  }

  const message =
    request &&
    [
      `Hi ${BUSINESS.name}, I would like to book an appointment.`,
      `Treatment: ${treatment.name} (${sessions}, ${total})`,
      `When: ${request.date} at ${request.time}`,
      `Name: ${request.name}`,
      `Mobile: ${request.phone}`,
    ].join("\n");

  return (
    <section id="book" className="sc-on-dark bg-(--sc-plum) text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-7 sm:px-8 sm:gap-10 sm:py-24 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <div>
          <h2 className="text-xl font-semibold sm:text-5xl sm:font-medium">Book a visit</h2>
          <p className="mt-1 max-w-sm text-[0.8125rem] leading-snug text-white/80 sm:mt-4 sm:text-base sm:leading-relaxed">
            Choose a time that suits you. We confirm on WhatsApp, and you pay at the studio.
          </p>
          <address className="mt-3 text-[0.8125rem] not-italic leading-snug sm:mt-8 sm:text-base sm:leading-relaxed text-white/80">
            {BUSINESS.address.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
            <span className="mt-1 block sm:mt-3">{BUSINESS.hours}</span>
          </address>
        </div>

        <div className="skin-care rounded-2xl p-4 sm:rounded-3xl sm:p-9">
          {message && (
            <div>
              <h3 tabIndex={-1} ref={focusOnMount} className="text-lg font-semibold sm:text-2xl">
                Check your booking request
              </h3>
              <p className="mt-3 whitespace-pre-line rounded-xl bg-(--sc-blush) p-4 text-sm leading-relaxed sm:mt-5 sm:p-5 sm:text-base">{message}</p>
              {BUSINESS.whatsapp ? (
                <a
                  href={`https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 flex h-13 items-center justify-center gap-2 rounded-full bg-(--sc-plum) font-semibold text-white transition-colors hover:bg-(--sc-rose)"
                >
                  <WhatsAppIcon />
                  Send on WhatsApp
                </a>
              ) : (
                <p className="mt-4 text-[0.8125rem] text-(--sc-text) sm:mt-5 sm:text-base">
                  This is a template, so nothing has been sent. On a live site, this message goes to the business on
                  WhatsApp.
                </p>
              )}
              <button
                type="button"
                onClick={() => setRequest(null)}
                className="mt-2 min-h-11 text-sm font-semibold sm:text-base text-(--sc-rose) underline underline-offset-4"
              >
                Change details
              </button>
            </div>
          )}

          {/* Kept mounted, so "Change details" returns to what was entered. */}
          <form ref={formRef} onSubmit={handleSubmit} noValidate hidden={!!request} className="space-y-4 text-sm sm:space-y-7 sm:text-base">
            <div>
              <label htmlFor="sc-treatment" className="font-semibold">
                Treatment
              </label>
              <select
                id="sc-treatment"
                value={treatmentId}
                onChange={(e) => setTreatmentId(e.target.value)}
                className={FIELD}
              >
                {TREATMENTS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}, {t.minutes} min
                  </option>
                ))}
              </select>
              <div className="mt-3 flex items-center justify-between gap-3">
                <PlanToggle />
                <p className="text-lg font-semibold sm:text-xl" aria-live="polite">
                  {total}
                </p>
              </div>
            </div>

            <fieldset className="min-w-0" aria-describedby={errors.date && "sc-date-error"} onChange={() => clearError("date")}>
              <legend className="font-semibold">{plan === "course" ? "Day of your first session" : "Day"}</legend>
              <div className="no-scrollbar -mx-4 mt-1.5 flex min-h-14 gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:mt-2 sm:grid sm:min-h-32 sm:grid-cols-6 sm:p-0">
                {days.map((d) => (
                  <label key={d.value} className={`${CHOICE} min-w-16 shrink-0`}>
                    <input type="radio" name="date" value={d.value} className="sr-only" />
                    <span className="text-xs opacity-80 sm:text-sm">{d.weekday}</span>
                    {d.day}
                  </label>
                ))}
              </div>
              <FieldError id="sc-date-error" message={errors.date} />
            </fieldset>

            <fieldset className="min-w-0" aria-describedby={errors.time && "sc-time-error"} onChange={() => clearError("time")}>
              <legend className="font-semibold">Time</legend>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {TIME_SLOTS.map((slot) => (
                  <label key={slot} className={CHOICE}>
                    <input type="radio" name="time" value={slot} className="sr-only" />
                    {slot}
                  </label>
                ))}
              </div>
              <FieldError id="sc-time-error" message={errors.time} />
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
              <div>
                <label htmlFor="sc-name" className="font-semibold">
                  Your name
                </label>
                <input
                  id="sc-name"
                  name="name"
                  autoComplete="name"
                  onChange={() => clearError("name")}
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
                  onChange={() => clearError("phone")}
                  aria-invalid={!!errors.phone}
                  aria-describedby={errors.phone && "sc-phone-error"}
                  className={FIELD}
                />
                <FieldError id="sc-phone-error" message={errors.phone} />
              </div>
            </div>

            <button
              type="submit"
              className="h-12 w-full rounded-full bg-(--sc-plum) font-semibold text-white transition-colors hover:bg-(--sc-rose)"
            >
              Review booking
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
