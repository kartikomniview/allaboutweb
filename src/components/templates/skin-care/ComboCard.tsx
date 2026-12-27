import Image from "next/image";
import BookLink from "./BookLink";
import Price, { OfferBadge } from "./Price";
import { formatPrice, getPrice, type Service } from "./content";
import { SMALL } from "./ui";

export default function ComboCard({ combo }: { combo: Service }) {
  const { price, regular, saving, percent } = getPrice(combo, "single");
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-(--sc-line) bg-white sm:rounded-2xl">
      <div className="relative grid aspect-[5/2] auto-cols-fr grid-flow-col gap-0.5 sm:aspect-[2/1]">
        {combo.images.map((image) => (
          <span key={image} className="relative overflow-hidden bg-(--sc-blush)">
            <Image src={image} alt="" fill sizes="(min-width: 1024px) 17vw, 50vw" className="object-cover" />
          </span>
        ))}
        <OfferBadge percent={percent} className="absolute left-2 top-2 sm:left-3 sm:top-3" />
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-5">
        <h3 className="text-sm font-bold leading-tight sm:text-xl sm:font-semibold">{combo.name}</h3>
        <p className="mt-0.5 text-xs font-medium leading-snug text-(--sc-rose) sm:mt-1 sm:text-sm">
          {combo.includes?.join(" + ")}
        </p>
        <p className="mt-1 text-xs leading-snug text-(--sc-text) sm:mt-2 sm:text-base sm:leading-relaxed">
          {combo.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-2.5 sm:pt-4">
          <p>
            <Price price={price} regular={regular} className="text-base leading-tight sm:text-xl" />
            <span className="block text-[0.6875rem] text-(--sc-text) sm:text-sm">
              {combo.minutes} min, you save {formatPrice(saving)}
            </span>
          </p>
          <BookLink treatmentId={combo.id} plan="single" aria-label={`Book ${combo.name}`} className={`${SMALL} shrink-0`} />
        </div>
      </div>
    </article>
  );
}
