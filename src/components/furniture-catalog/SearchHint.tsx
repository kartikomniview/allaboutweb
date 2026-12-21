'use client';

import { useEffect, useState } from 'react';

// The search box's hint while it's empty: "Search for" and then the store's own
// categories and product types, one after another, each sliding up into place
// ("Search for Sofa" → "Search for Beds" → …), so the box catches the eye and shows
// what can be found. Sits over the input (pointer-events-none); the input keeps its
// aria-label. With "reduce motion" on, the words still change but don't slide.

const STEP_MS = 2600;

export default function SearchHint({
  words,
  prefix = 'Search for',
  className = '',
}: {
  words: string[];
  /** The fixed words before the changing one. */
  prefix?: string;
  className?: string;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (words.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % words.length), STEP_MS);
    return () => clearInterval(timer);
  }, [words.length]);

  const word = words[index % Math.max(words.length, 1)] ?? 'products';

  return (
    <span
      className={`pointer-events-none absolute inset-y-0 flex items-center overflow-hidden whitespace-nowrap text-neutral-500 ${className}`}
      aria-hidden
    >
      {prefix}&nbsp;
      <span key={word} className="fc-hint-word truncate font-semibold text-neutral-800">
        {word}
      </span>
    </span>
  );
}
