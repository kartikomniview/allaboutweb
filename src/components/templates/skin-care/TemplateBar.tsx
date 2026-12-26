import Link from "next/link";
import { pricingHref } from "@/lib/contact";

/** Tells visitors this is a template. Remove it when building a client's real site. */
export default function TemplateBar() {
  return (
    <div className="sc-on-dark bg-(--sc-plum-deep) px-4 py-1.5 text-center text-xs sm:py-2.5 sm:text-sm text-white">
      Template by AllAboutWeb.{" "}
      <Link href={pricingHref("website")} className="font-semibold text-(--sc-petal) underline underline-offset-4">
        Get this website
      </Link>
    </div>
  );
}
