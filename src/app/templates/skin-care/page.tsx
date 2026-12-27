import Link from "next/link";
import Combos from "@/components/templates/skin-care/Combos";
import Concerns from "@/components/templates/skin-care/Concerns";
import CourseBanner from "@/components/templates/skin-care/CourseBanner";
import FirstVisit from "@/components/templates/skin-care/FirstVisit";
import Hero from "@/components/templates/skin-care/Hero";
import NextVisit from "@/components/templates/skin-care/NextVisit";
import Page from "@/components/templates/skin-care/Page";
import TreatmentCard from "@/components/templates/skin-care/TreatmentCard";
import { POPULAR, ROUTES, TREATMENTS } from "@/components/templates/skin-care/content";
import { pageMeta } from "@/components/templates/skin-care/meta";
import { H2, WRAP } from "@/components/templates/skin-care/ui";

export const metadata = pageMeta(
  "Facials and Body Treatments",
  "Facials, face massage and body treatments chosen for your skin. See treatments and prices, and pick a time for your visit.",
  ROUTES.home
);

export default function HomePage() {
  const popular = TREATMENTS.filter((t) => POPULAR.includes(t.id));

  return (
    <Page>
      <Hero />
      <NextVisit />
      <Concerns />
      <section className={`${WRAP} pt-5 sm:pt-20`}>
        <div className="flex items-center justify-between gap-4">
          <h2 className={H2}>Popular treatments</h2>
          <Link
            href={ROUTES.treatments}
            transitionTypes={["sc-tab"]}
            className="sc-tap text-xs font-semibold text-(--sc-rose) sm:text-base"
          >
            See all
          </Link>
        </div>
        <ul className="mt-2 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-6 lg:grid-cols-4">
          {popular.map((treatment) => (
            <li key={treatment.id}>
              <TreatmentCard treatment={treatment} />
            </li>
          ))}
        </ul>
      </section>
      <CourseBanner />
      <div className={WRAP}>
        <FirstVisit />
      </div>
      <div className={`${WRAP} pb-6 pt-6 sm:pb-24 sm:pt-20`}>
        <Combos title="Combo offers" seeAll />
      </div>
    </Page>
  );
}
