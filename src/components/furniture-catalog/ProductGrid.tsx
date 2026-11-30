"use client";

import { useEffect, useRef, useState } from "react";
import type { CatalogProduct } from "@/lib/adminProducts";
import { PRODUCT_GRID, ProductCard } from "./shared";

// Cards added per step: fills whole rows of 2, 3 and 4 columns.
const PAGE_SIZE = 24;
// Start the next step this far before the end of the list comes into view,
// so on a normal scroll the shopper never reaches an empty end.
const PRELOAD_MARGIN = "1000px 0px";

// How many cards each list showed, so coming back to it (say, from a product page)
// shows as many again and the scroll position still lands on the same card.
const shownCounts = new Map<string, number>();

type Props = {
  products: CatalogProduct[];
  /** Names the list (its category, filters or search); a new key starts from the top. */
  listKey: string;
  className?: string;
};

// The product grid, filled in as the shopper scrolls: the first cards straight away,
// then more each time the end of the list gets close. Keeps a long catalog quick to
// open and light on phones (each card has its photos).
export default function ProductGrid(props: Props) {
  return <Grid key={props.listKey} {...props} />;
}

function Grid({ products, listKey, className = "" }: Props) {
  const [count, setCount] = useState(() => shownCounts.get(listKey) ?? PAGE_SIZE);
  const endRef = useRef<HTMLDivElement>(null);
  const hasMore = count < products.length;

  // Watched again after every step, so if the end is still close (a tall screen, or a
  // quick scroll) the next step follows straight away.
  useEffect(() => {
    const end = endRef.current;
    if (!end || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        const next = count + PAGE_SIZE;
        shownCounts.set(listKey, next);
        setCount(next);
      },
      { rootMargin: PRELOAD_MARGIN },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [count, hasMore, listKey]);

  return (
    <>
      <div className={`${PRODUCT_GRID} ${className}`}>
        {products.slice(0, count).map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
      {hasMore && <div ref={endRef} aria-hidden className="h-px" />}
    </>
  );
}
