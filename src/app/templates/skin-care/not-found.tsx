import Link from "next/link";
import Page from "@/components/templates/skin-care/Page";
import { ROUTES } from "@/components/templates/skin-care/content";
import { H2, PRIMARY, WRAP } from "@/components/templates/skin-care/ui";

export default function NotFound() {
  return (
    <Page>
      <div className={`${WRAP} flex flex-1 flex-col items-center justify-center py-16 text-center`}>
        <h1 className={H2}>We couldn&apos;t find that treatment</h1>
        <Link href={ROUTES.treatments} transitionTypes={["sc-tab"]} className={`${PRIMARY} mt-4`}>
          See all treatments
        </Link>
      </div>
    </Page>
  );
}
