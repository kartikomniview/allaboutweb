import Combos from "@/components/templates/skin-care/Combos";
import Page from "@/components/templates/skin-care/Page";
import Prices from "@/components/templates/skin-care/Prices";
import { COURSE, ROUTES } from "@/components/templates/skin-care/content";
import { pageMeta } from "@/components/templates/skin-care/meta";
import { WRAP } from "@/components/templates/skin-care/ui";

export const metadata = pageMeta(
  "Prices",
  `Prices for every treatment, taxes included. A course of ${COURSE.sessions} sessions costs ${COURSE.discountPercent}% less.`,
  ROUTES.prices
);

export default function PricesPage() {
  return (
    <Page>
      <div className={`${WRAP} pb-6 pt-2.5 sm:pb-24 sm:pt-14`}>
        <Prices />
        <div className="pt-6 sm:pt-20">
          <Combos title="Combos" />
        </div>
      </div>
    </Page>
  );
}
