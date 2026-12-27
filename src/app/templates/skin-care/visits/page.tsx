import type { Metadata } from "next";
import Page from "@/components/templates/skin-care/Page";
import VisitList from "@/components/templates/skin-care/VisitList";
import { ROUTES } from "@/components/templates/skin-care/content";
import { pageMeta } from "@/components/templates/skin-care/meta";
import { H1, WRAP } from "@/components/templates/skin-care/ui";

export const metadata: Metadata = {
  ...pageMeta("My Visits", "The visits you have saved on this device.", ROUTES.visits),
  // Only holds what is saved on the visitor's own device
  robots: { index: false },
};

export default function VisitsPage() {
  return (
    <Page>
      <div className={`${WRAP} pb-6 pt-3.5 sm:pb-24 sm:pt-14`}>
        <h1 className={`${H1} max-md:sr-only sm:mb-10`}>My visits</h1>
        <VisitList />
      </div>
    </Page>
  );
}
