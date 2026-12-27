import Combos from "@/components/templates/skin-care/Combos";
import CourseBanner from "@/components/templates/skin-care/CourseBanner";
import Page from "@/components/templates/skin-care/Page";
import TreatmentCard from "@/components/templates/skin-care/TreatmentCard";
import {
  COURSE,
  MAX_COMBO_PERCENT,
  ROUTES,
  TREATMENTS_ON_OFFER,
} from "@/components/templates/skin-care/content";
import { pageMeta } from "@/components/templates/skin-care/meta";
import { H1, H2, LEAD, WRAP } from "@/components/templates/skin-care/ui";

export const metadata = pageMeta(
  "Offers",
  `Combos at up to ${MAX_COMBO_PERCENT}% off, treatments on offer, and ${COURSE.discountPercent}% less on a course of ${COURSE.sessions}.`,
  ROUTES.offers
);

export default function OffersPage() {
  return (
    <Page>
      <div className={`${WRAP} pt-2.5 sm:pt-14`}>
        <h1 className={`${H1} max-md:sr-only`}>Offers</h1>
        <p className={`${LEAD} mb-3 sm:mb-12 sm:mt-3`}>The discount is already in the price. No code needed.</p>
        <Combos title="Combos" />
        {TREATMENTS_ON_OFFER.length > 0 && (
          <section className="pt-5 sm:pt-20">
            <h2 className={H2}>Treatments on offer</h2>
            <ul className="mt-2 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-6 lg:grid-cols-3">
              {TREATMENTS_ON_OFFER.map((treatment) => (
                <li key={treatment.id}>
                  <TreatmentCard treatment={treatment} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <CourseBanner />
    </Page>
  );
}
