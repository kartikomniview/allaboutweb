import BookingFlow from "@/components/templates/skin-care/BookingFlow";
import Page from "@/components/templates/skin-care/Page";
import { ROUTES } from "@/components/templates/skin-care/content";
import { pageMeta } from "@/components/templates/skin-care/meta";

export const metadata = pageMeta(
  "Book a Visit",
  "Choose a treatment, a day and a time that suit you. You pay at the studio.",
  ROUTES.book
);

export default function BookPage() {
  return (
    <Page>
      <BookingFlow />
    </Page>
  );
}
