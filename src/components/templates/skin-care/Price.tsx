import { formatPrice } from "./content";

/** The price to pay, with the regular price crossed out beside it when there is an offer. */
export default function Price({
  price,
  regular,
  className = "",
}: {
  price: number;
  regular: number;
  className?: string;
}) {
  return (
    // relative keeps the sr-only text inside swiped lists; otherwise it widens the page
    <span className={`relative inline-flex flex-wrap items-baseline gap-x-1.5 tabular-nums ${className}`}>
      <span className="font-bold sm:font-semibold">
        {regular > price && <span className="sr-only">Offer price </span>}
        {formatPrice(price)}
      </span>
      {regular > price && (
        <span className="text-[0.75em] text-(--sc-text)">
          <span className="sr-only">, regular price </span>
          <s>{formatPrice(regular)}</s>
        </span>
      )}
    </span>
  );
}

export function OfferBadge({ percent, className = "" }: { percent: number; className?: string }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full bg-(--sc-rose) px-2 py-0.5 text-[0.625rem] font-bold leading-4 text-white sm:px-3 sm:py-1 sm:text-xs ${className}`}
    >
      {percent}% off
    </span>
  );
}
