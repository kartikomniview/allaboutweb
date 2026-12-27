import { Clock, MapPin } from "lucide-react";
import Faqs from "@/components/templates/skin-care/Faqs";
import FirstVisit from "@/components/templates/skin-care/FirstVisit";
import Page from "@/components/templates/skin-care/Page";
import { BUSINESS, ROUTES } from "@/components/templates/skin-care/content";
import { pageMeta } from "@/components/templates/skin-care/meta";
import { H1, H2, WRAP } from "@/components/templates/skin-care/ui";

export const metadata = pageMeta(
  "Help",
  "Opening hours, what to expect on your first visit, and answers to common questions.",
  ROUTES.help
);

export default function HelpPage() {
  return (
    <Page>
      <div className={`${WRAP} space-y-6 pb-6 pt-3.5 sm:space-y-20 sm:pb-24 sm:pt-14`}>
        <div>
          <h1 className={`${H1} max-md:sr-only sm:mb-8`}>Help</h1>
          <address className="space-y-2 rounded-xl bg-(--sc-blush) p-3 text-[0.8125rem] font-medium not-italic sm:w-fit sm:rounded-2xl sm:p-6 sm:text-lg">
            <p className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-(--sc-rose) sm:h-5 sm:w-5" aria-hidden="true" />
              {BUSINESS.hours}
            </p>
            {BUSINESS.address.length > 0 && (
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-(--sc-rose) sm:h-5 sm:w-5" aria-hidden="true" />
                {BUSINESS.address.join(", ")}
              </p>
            )}
          </address>
        </div>
        <section className="grid gap-2 sm:gap-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <h2 className={H2}>Questions</h2>
          <Faqs />
        </section>
        <FirstVisit />
      </div>
    </Page>
  );
}
