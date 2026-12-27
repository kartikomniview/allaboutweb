import { Suspense } from "react";
import OfferBanner from "@/components/templates/skin-care/OfferBanner";
import Page from "@/components/templates/skin-care/Page";
import TreatmentList, { Treatments } from "@/components/templates/skin-care/TreatmentList";
import { ROUTES } from "@/components/templates/skin-care/content";
import { pageMeta } from "@/components/templates/skin-care/meta";
import { H1, LEAD, WRAP } from "@/components/templates/skin-care/ui";

export const metadata = pageMeta(
  "Treatments",
  "Facials, face massage, back treatments and body polish. Pick a concern to see what we would usually suggest for it.",
  ROUTES.treatments
);

export default function TreatmentsPage() {
  return (
    <Page>
      <div className={`${WRAP} pb-6 pt-2.5 sm:pb-24 sm:pt-14`}>
        <h1 className={`${H1} max-md:sr-only sm:mb-3`}>Treatments</h1>
        <OfferBanner />
        <p className={`${LEAD} mt-2.5 sm:mt-7`}>Pick a concern to see what we would usually suggest for it.</p>
        <Suspense fallback={<Treatments concern={null} />}>
          <TreatmentList />
        </Suspense>
      </div>
    </Page>
  );
}
