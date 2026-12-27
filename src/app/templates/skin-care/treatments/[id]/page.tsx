import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Combos from "@/components/templates/skin-care/Combos";
import BookBar from "@/components/templates/skin-care/BookBar";
import Page from "@/components/templates/skin-care/Page";
import PlanToggle from "@/components/templates/skin-care/PlanToggle";
import { OfferBadge } from "@/components/templates/skin-care/Price";
import TreatmentCard from "@/components/templates/skin-care/TreatmentCard";
import TreatmentPhoto from "@/components/templates/skin-care/TreatmentPhoto";
import {
  BUSINESS,
  CONCERNS,
  COURSE,
  ROUTES,
  TREATMENTS,
  combosWith,
  findTreatment,
  type Treatment,
} from "@/components/templates/skin-care/content";
import { pageMeta } from "@/components/templates/skin-care/meta";
import { H1, H2, LEAD } from "@/components/templates/skin-care/ui";

type Props = PageProps<"/templates/skin-care/treatments/[id]">;

export const generateStaticParams = () => TREATMENTS.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const treatment = findTreatment((await params).id);
  return treatment ? pageMeta(treatment.name, treatment.description, ROUTES.treatment(treatment.id)) : { title: `Page not found | ${BUSINESS.name}` };
}

/** The two treatments that share the most concerns with this one. */
function similarTo(treatment: Treatment) {
  const shared = (other: Treatment) => other.concerns.filter((c) => treatment.concerns.includes(c)).length;
  return TREATMENTS.filter((t) => t.id !== treatment.id)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, 2);
}

export default async function TreatmentPage({ params }: Props) {
  const treatment = findTreatment((await params).id);
  if (!treatment) notFound();
  const h2 = "text-sm font-bold sm:text-xl sm:font-semibold";

  return (
    <Page>
      <div className="mx-auto w-full max-w-7xl flex-1 pb-6 sm:px-8 sm:pb-20 sm:pt-10">
        <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-16">
          <div className="lg:sticky lg:top-24">
            <TreatmentPhoto
              treatment={treatment}
              sizes="(min-width: 1024px) 50vw, 100vw"
              preload
              className="aspect-[3/2] sm:rounded-3xl lg:aspect-[5/4]"
            />
          </div>

          <div className="px-4 pt-3.5 sm:px-0 sm:pt-8 lg:pt-0">
            <h1 className={H1}>{treatment.name}</h1>
            <p className="mt-1 flex items-center gap-2 text-xs text-(--sc-text) sm:mt-3 sm:text-base">
              {treatment.minutes} min
              {treatment.offerPercent && <OfferBadge percent={treatment.offerPercent} />}
            </p>
            <p className="mt-2 max-w-xl text-[0.8125rem] leading-normal text-(--sc-text) sm:mt-5 sm:text-lg sm:leading-relaxed">
              {treatment.description}
            </p>

            <div className="mt-4 sm:mt-8">
              <PlanToggle />
              <p className="mt-1.5 text-[0.6875rem] text-(--sc-text) sm:text-sm">
                A course is {COURSE.sessions} sessions at {COURSE.discountPercent}% less.
              </p>
            </div>

            <h2 className={`${h2} mt-5 sm:mt-10`}>Good for</h2>
            <ul className="mt-2 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
              {CONCERNS.filter((c) => treatment.concerns.includes(c.id)).map((concern) => (
                <li key={concern.id}>
                  <Link
                    href={ROUTES.concern(concern.id)}
                    transitionTypes={["sc-back"]}
                    className="sc-tap flex min-h-8 items-center rounded-full bg-(--sc-blush) px-3 text-xs font-medium transition hover:bg-(--sc-petal) active:scale-95 sm:min-h-11 sm:px-5 sm:text-base"
                  >
                    {concern.label}
                  </Link>
                </li>
              ))}
            </ul>

            <h2 className={`${h2} mt-5 sm:mt-10`}>What happens</h2>
            <ol className="mt-2 sm:mt-4">
              {treatment.steps.map((step, i) => (
                <li
                  key={step}
                  // The line joins each step to the next
                  className="sc-rise relative flex gap-3 pb-3 text-[0.8125rem] leading-5 before:absolute before:bottom-0 before:left-[0.1875rem] before:top-2 before:w-px before:bg-(--sc-petal) last:pb-0 last:before:hidden sm:gap-4 sm:pb-5 sm:text-base sm:leading-6"
                  style={{ "--i": i + 2 } as React.CSSProperties}
                >
                  <span className="relative mt-1.5 h-[0.4375rem] w-[0.4375rem] shrink-0 rounded-full bg-(--sc-rose) sm:mt-2" aria-hidden="true" />
                  {step}
                </li>
              ))}
            </ol>

            <h2 className={`${h2} mt-5 sm:mt-10`}>Afterwards</h2>
            <p className={`${LEAD} mt-1 max-w-xl sm:mt-3`}>{treatment.aftercare}</p>
          </div>
        </div>

        <div className="px-4 pt-6 empty:hidden sm:px-0 sm:pt-20">
          <Combos title="Save with a combo" combos={combosWith(treatment.id)} />
        </div>

        <section className="px-4 pt-6 sm:px-0 sm:pt-20">
          <h2 className={H2}>You may also like</h2>
          <ul className="mt-2 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-6 lg:grid-cols-3">
            {similarTo(treatment).map((other) => (
              <li key={other.id}>
                <TreatmentCard treatment={other} />
              </li>
            ))}
          </ul>
        </section>
      </div>
      <BookBar treatment={treatment} />
    </Page>
  );
}
