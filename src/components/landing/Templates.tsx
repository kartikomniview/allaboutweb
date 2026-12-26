import { Sparkles } from "lucide-react";
import CtaLink from "@/components/CtaLink";
import { pricingHref } from "@/lib/contact";
import { revealDelay } from "@/lib/reveal";
import { TEMPLATES } from "./data";
import HScroll from "./ui/HScroll";
import Section from "./ui/Section";
import SectionHeading from "./ui/SectionHeading";
import { WorkCard } from "./Work";

const ITEM = "flex w-[82%] max-w-sm shrink-0 snap-start md:w-auto md:max-w-none";

/** Website templates visitors can open and try. Add new ones to TEMPLATES in data.ts. */
export default function Templates() {
  return (
    <Section id="templates">
      <SectionHeading
        eyebrow="Templates"
        title="Browse our templates"
        description="Open one and try it. We add your name, photos and prices."
      />

      <HScroll
        label="Website templates"
        className="mt-6 sm:mt-10"
        gridClassName="md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0"
      >
        {TEMPLATES.map((item, i) => (
          <div key={item.id} data-reveal="up" style={revealDelay(i * 100)} className={ITEM}>
            {/* No badge: it would cover the headline in the screenshot */}
            <WorkCard item={item} showCategory={false} />
          </div>
        ))}
        <div data-reveal="up" style={revealDelay(TEMPLATES.length * 100)} className={ITEM}>
          <div className="flex w-full flex-col items-start justify-center rounded-card bg-tint p-5 sm:p-7">
            <Sparkles className="h-6 w-6 text-primary" aria-hidden="true" />
            <h3 className="mt-3 text-lg font-bold leading-snug text-ink sm:text-xl">In a different business?</h3>
            <p className="mt-1.5 text-sm leading-6 text-slate">
              Tell us what you do and we will design a website around it.
            </p>
            <CtaLink href={pricingHref("website")} size="sm" className="mt-4 py-2.5!">
              Get pricing
            </CtaLink>
          </div>
        </div>
      </HScroll>
    </Section>
  );
}
