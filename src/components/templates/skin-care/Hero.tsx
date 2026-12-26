"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useBooking } from "./BookingContext";
import { CONCERNS, HERO_IMAGE } from "./content";

export default function Hero() {
  const { setConcern } = useBooking();
  const choices = [...CONCERNS, { id: null, label: "Not sure yet" }];

  return (
    <section id="top" className="sc-on-dark grid bg-(--sc-plum) text-white lg:min-h-[40rem] lg:grid-cols-[5fr_6fr]">
      <div className="relative aspect-[5/4] sm:aspect-[2/1] lg:order-last lg:aspect-auto">
        <Image
          src={HERO_IMAGE}
          alt="A therapist brushing a clay mask onto a smiling client"
          fill
          preload
          sizes="(min-width: 1024px) 55vw, 100vw"
          className="object-cover object-[45%_60%]"
        />
      </div>

      <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:py-16 xl:pl-[max(2rem,calc(110%_-_38rem))] xl:pr-14">
        <h1 className="text-[2.5rem] font-medium leading-[1.05] sm:text-6xl">Good skin starts with a closer look.</h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-white/80">
          Facials and body treatments, chosen after we have seen your skin and heard what it has been through.
        </p>

        <p className="mt-9 font-semibold">What would you like help with?</p>
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:max-w-md">
          {choices.map((choice) => (
            <li key={choice.label}>
              <a
                href="#treatments"
                onClick={() => setConcern(choice.id)}
                className="group flex h-full min-h-16 items-center justify-between gap-2 rounded-2xl border border-white/30 px-4 py-3 font-medium leading-snug transition-colors hover:border-white hover:bg-white hover:text-(--sc-plum)"
              >
                {choice.label}
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
