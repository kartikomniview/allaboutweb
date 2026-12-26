"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useBooking } from "./BookingContext";
import { HERO_SLIDES, type HeroSlide } from "./content";

const INTERVAL = 6000;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Slide({ slide, first }: { slide: HeroSlide; first: boolean }) {
  const { setConcern, setPlan } = useBooking();
  const Title = first ? "h1" : "h2";

  return (
    <div className="grid h-full lg:grid-cols-[5fr_6fr]">
      <div className="relative col-start-1 row-start-1 sm:aspect-[2/1] lg:order-last lg:col-start-2 lg:aspect-auto">
        <Image
          src={slide.image}
          alt={slide.alt}
          fill
          preload={first}
          sizes="(min-width: 1024px) 55vw, 100vw"
          style={{ objectPosition: slide.focus }}
          className="object-cover max-sm:left-[30%]! max-sm:w-[70%]!"
        />
        {/* On phones the headline sits beside the photo, like an app banner */}
        <div
          className="absolute inset-0 bg-linear-to-r from-(--sc-plum) from-32% to-(--sc-plum)/0 to-65% sm:hidden"
          aria-hidden="true"
        />
        {/* Keeps the white slide dots visible on light photos */}
        <div
          className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-(--sc-plum)/85 to-(--sc-plum)/0 sm:hidden"
          aria-hidden="true"
        />
      </div>

      <div className="relative col-start-1 row-start-1 flex flex-col justify-center p-4 sm:row-start-2 sm:justify-start sm:px-8 sm:pb-28 sm:pt-10 lg:row-start-1 lg:justify-center lg:py-28 xl:pl-[max(2rem,calc(110%_-_38rem))] xl:pr-14">
        <Title className="max-w-40 text-[1.375rem] font-semibold leading-[1.15] sm:max-w-none sm:text-6xl sm:font-medium sm:leading-[1.05]">
          {slide.title}
        </Title>
        <p className="mt-5 hidden max-w-md text-lg leading-relaxed text-white/80 sm:block">{slide.text}</p>
        <a
          href={slide.cta.href}
          onClick={() => {
            if (slide.cta.concern) setConcern(slide.cta.concern);
            if (slide.cta.plan) setPlan(slide.cta.plan);
          }}
          className="mt-3 self-start rounded-full bg-white px-4 py-2 text-[0.8125rem] font-semibold text-(--sc-plum) transition-colors hover:bg-(--sc-petal) sm:mt-8 sm:px-7 sm:py-3.5 sm:text-base"
        >
          {slide.cta.label}
        </a>
      </div>
    </div>
  );
}

/** Swipeable hero. Plays by itself until the visitor takes over. */
export default function Hero() {
  const trackRef = useRef<HTMLDivElement>(null);
  // Where the track is heading. Ahead of `index` mid-scroll, so quick clicks on Next add up.
  const targetRef = useRef(0);
  const movingRef = useRef(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const count = HERO_SLIDES.length;

  const goTo = useCallback((i: number) => {
    const track = trackRef.current;
    targetRef.current = i;
    movingRef.current = true;
    track?.scrollTo({ left: i * track.clientWidth, behavior: reducedMotion() ? "instant" : "smooth" });
  }, []);

  const choose = (i: number) => {
    setPlaying(false);
    goTo((i + count) % count);
  };

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const position = track.scrollLeft / track.clientWidth;
    const nearest = Math.round(position);
    setIndex(nearest);
    if (!movingRef.current) targetRef.current = nearest;
    else if (Math.abs(position - targetRef.current) < 0.01) movingRef.current = false;
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.5 });
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || hovered || !visible || reducedMotion()) return;
    const id = setTimeout(() => goTo((index + 1) % count), INTERVAL);
    return () => clearTimeout(id);
  }, [playing, hovered, visible, index, count, goTo]);

  const arrow =
    "hidden h-11 w-11 place-items-center rounded-full border border-white/40 transition-colors hover:bg-white hover:text-(--sc-plum) sm:grid";

  return (
    <section
      id="top"
      aria-roledescription="carousel"
      aria-label="Highlights"
      className="sc-on-dark px-4 pt-3 text-white sm:p-0"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          onTouchStart={() => {
            movingRef.current = false;
            setPlaying(false);
          }}
          onFocus={() => setPlaying(false)}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-2xl bg-(--sc-plum) sm:rounded-none"
        >
          {HERO_SLIDES.map((slide, i) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              // Keeps keyboard focus on the slide that is showing
              inert={i !== index}
              className="min-h-44 w-full shrink-0 snap-center snap-always overflow-hidden lg:min-h-[38rem]"
            >
              <Slide slide={slide} first={i === 0} />
            </div>
          ))}
        </div>

        <div className="absolute bottom-1 right-3 flex items-center sm:bottom-8 sm:left-8 sm:right-auto sm:gap-2 xl:left-[max(2rem,calc(50%_-_38rem))]">
          <button type="button" onClick={() => choose(targetRef.current - 1)} aria-label="Previous slide" className={arrow}>
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          {HERO_SLIDES.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => choose(i)}
              aria-label={`Show slide ${i + 1}`}
              aria-current={i === index}
              className="grid h-7 min-w-5 place-items-center sm:h-11 sm:min-w-7"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ${
                  i === index ? "w-5 bg-white" : "w-1.5 bg-white/60"
                }`}
              />
            </button>
          ))}
          <button type="button" onClick={() => choose(targetRef.current + 1)} aria-label="Next slide" className={arrow}>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
