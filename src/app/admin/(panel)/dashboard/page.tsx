"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Eye,
  ListChecks,
  MessageCircle,
  Plus,
  QrCode,
  Share2,
  Store,
  type LucideIcon,
} from "lucide-react";
import CategoryIcon from "@/components/CategoryIcon";
import { useAdminUser, useLiveCatalogUrl, useOwnStoreDetails, useStoreProducts } from "@/components/admin/AdminShell";
import { ProductThumb } from "@/components/admin/ecatalog/ProductTable";
import ShareCatalogDialog from "@/components/admin/ecatalog/ShareCatalogDialog";
import StoreLogoPicker from "@/components/admin/StoreLogoPicker";
import PullToRefresh from "@/components/admin/PullToRefresh";
import QrCodeDialog from "@/components/admin/QrCodeDialog";
import { qrImage } from "@/components/admin/storeQr";
import StoreVisitorsCard, { useStoreStats } from "@/components/admin/StoreVisitorsCard";
import { ripple } from "@/components/admin/ripple";
import { ProductLimitNotice, limitState } from "@/components/admin/ProductLimit";
import { Button, Card, Skeleton, buttonClass } from "@/components/admin/ui";
import {
  canShareNatively,
  copyText,
  scopeSubPath,
  shareMessage,
  shareNatively,
  whatsAppShareUrl,
  type ShareScope,
} from "@/components/furniture-catalog/shareLinks";
import { WhatsAppIcon } from "@/components/furniture-catalog/shared";
import { discardUploads } from "@/lib/adminProducts";
import { getOwnStore, toStoreInput, updateOwnStore } from "@/lib/adminStore";
import { categoryLabel, sortCategoryNames } from "@/lib/taxonomy";

// The dashboard: the live store (its link), its customers, and ways to share it. Until the
// store is set up, a "Get your store ready" checklist sits under the store card.

// Remembers (in this browser) that the owner has shared their catalog link.
const sharedKey = (slug: string) => `c24_shared_${slug}`;
function readShared(slug: string) {
  try {
    return localStorage.getItem(sharedKey(slug)) === "1";
  } catch {
    return false;
  }
}
function saveShared(slug: string) {
  try {
    localStorage.setItem(sharedKey(slug), "1");
  } catch {
    // Storage unavailable (private mode): the checklist just shows it again.
  }
}

// Whether the browser has a share menu never changes, so there's nothing to subscribe to.
const subscribeToNothing = () => () => {};

type Task = {
  id: string;
  title: string;
  text: string;
  /** Phones: the tile's icon and one-word label. */
  icon: LucideIcon;
  short: string;
  done: boolean;
  href?: string;
  action?: () => void;
  cta: string;
};

export default function AdminDashboardPage() {
  const user = useAdminUser();
  const liveUrl = useLiveCatalogUrl();
  const { slug, name: storeName } = user.store;
  const link = liveUrl.replace(/^https?:\/\//, "");

  // Shared with the other tabs: loaded only if no tab has loaded them yet.
  const { products, load: loadProducts } = useStoreProducts();
  const [productsError, setProductsError] = useState(false);
  // The store's saved details (also for saving a new logo straight from the dashboard).
  const [details, setDetails] = useOwnStoreDetails();
  const [detailsError, setDetailsError] = useState(false);
  // null while loading; "" also when the details couldn't be loaded.
  const whatsapp = details ? details.whatsapp : detailsError ? "" : null;
  const [shared, setShared] = useState(() => readShared(slug));
  const [copied, setCopied] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  // The share panel (the same one as on the products page): a category or chosen products.
  const [sharing, setSharing] = useState(false);
  const nativeShare = useSyncExternalStore(subscribeToNothing, canShareNatively, () => false);
  // The Customers card's numbers (also refreshed by pulling the page down).
  const customers = useStoreStats();
  // The QR code: a small live preview on the dashboard, and the poster dialog.
  const [qrOpen, setQrOpen] = useState(false);
  const [qrThumb, setQrThumb] = useState("");

  useEffect(() => {
    let cancelled = false;
    qrImage(liveUrl, 192)
      .then((src) => !cancelled && setQrThumb(src))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [liveUrl]);

  useEffect(() => {
    if (products === null) loadProducts().catch(() => setProductsError(true));
    // The panel loads the details with the session; this is only if that failed.
    if (details === null) getOwnStore().then(setDetails).catch(() => setDetailsError(true));
    // Once on opening the tab: a failed load isn't retried in a loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  // A new logo (or none) is saved right away. If saving fails, the uploaded file is deleted again.
  async function saveLogo(url: string) {
    if (!details) return;
    try {
      setDetails(await updateOwnStore({ ...toStoreInput(details), logo: url }));
    } catch (err) {
      if (url) discardUploads([url]).catch(() => {});
      throw err;
    }
  }

  const markShared = () => {
    saveShared(slug);
    setShared(true);
  };

  async function copyLink() {
    if (await copyText(liveUrl)) {
      setCopied(true);
      markShared();
    }
  }

  const total = products?.length ?? null;
  const publishedProducts = products ? products.filter((p) => p.isActive) : null;
  const published = publishedProducts?.length ?? null;

  // Quick share: the whole store, or one category, straight to WhatsApp.
  const scopeUrl = (scope: ShareScope) => new URL(scopeSubPath(scope) || "/", liveUrl).toString();
  const storeMessage =
    published !== null && published > 0
      ? shareMessage(storeName, { kind: "all" }, published, liveUrl)
      : `Browse ${storeName}'s catalog:\n${liveUrl}`;
  const categories = publishedProducts
    ? sortCategoryNames([...new Set(publishedProducts.map((p) => p.categoryName).filter(Boolean))]).map((name) => {
        const inCategory = publishedProducts.filter((p) => p.categoryName === name);
        const scope: ShareScope = { kind: "category", category: name };
        // Its picture: the first product with a photo.
        const cover = inCategory.find((p) => p.mainImageUrl) ?? inCategory[0];
        return { name, cover, message: shareMessage(storeName, scope, inCategory.length, scopeUrl(scope)) };
      })
    : null;

  // The checklist's "Share" step: the share panel, or (products not loaded) the phone's share menu.
  async function shareLink() {
    if (!productsError) {
      setSharing(true);
      return;
    }
    if (canShareNatively()) {
      if (await shareNatively(storeName, storeMessage)) markShared();
      return;
    }
    window.open(whatsAppShareUrl(storeMessage), "_blank", "noopener,noreferrer");
    markShared();
  }

  // Getting the store ready. Shown until everything is done.
  const tasks: Task[] = [
    {
      id: "product",
      title: "Add your first product",
      text: "Take a photo and AI fills in the details.",
      icon: Plus,
      short: "Product",
      done: (total ?? 0) > 0,
      href: "/admin/ecatalog/new",
      cta: "Add",
    },
    // Owners request the number; a Catalog24 admin approves it before it goes live.
    {
      id: "whatsapp",
      title: "Request your WhatsApp number",
      text:
        details?.whatsappRequest?.status === "pending"
          ? "Waiting for approval by Catalog24."
          : details?.whatsappRequest?.status === "rejected"
            ? "Your request wasn't approved. Check the number and try again."
            : "Customer enquiries from your catalog go there.",
      icon: MessageCircle,
      short: "WhatsApp",
      done: !!whatsapp,
      href: "/admin/settings",
      cta: details?.whatsappRequest?.status === "pending" ? "View" : "Request",
    },
    {
      id: "publish",
      title: "Publish a product",
      text: "Published products show in your catalog.",
      icon: Eye,
      short: "Publish",
      done: (published ?? 0) > 0,
      href: "/admin/ecatalog",
      cta: "Open",
    },
    {
      id: "share",
      title: "Share your catalog link",
      text: "Send it to customers on WhatsApp or post it.",
      icon: Share2,
      short: "Share",
      done: shared,
      action: shareLink,
      cta: "Share",
    },
  ];
  const tasksLoaded = products !== null && whatsapp !== null;
  const doneCount = tasks.filter((t) => t.done).length;
  const showTasks = tasksLoaded && doneCount < tasks.length;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 sm:gap-5 pb-2">
      {/* Phones and tablets: pull down to load everything again. */}
      <PullToRefresh
        onRefresh={() =>
          Promise.allSettled([
            customers.refresh(),
            loadProducts().then(() => setProductsError(false)),
            getOwnStore().then((store) => {
              setDetails(store);
              setDetailsError(false);
            }),
          ])
        }
      />
      {/* Greeting */}
      <header className="admin-fade-in flex items-end justify-between gap-4">
        <div className="min-w-0">
          {/* Smaller on phones, where the top bar already shows the store name. */}
          <p className="text-[11px] text-slate sm:text-[13px]">Welcome back</p>
          <h1 className="truncate text-[17px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[22px] sm:tracking-[-0.025em]">
            {storeName}
          </h1>
        </div>
        <Link href="/admin/ecatalog/new" className={`${buttonClass("primary")} hidden lg:inline-flex`}>
          <Plus className="h-4 w-4" aria-hidden />
          Add product
        </Link>
      </header>

      {/* 1. The store: it's live, its link, Copy and Open. One row. */}
      <Card className="admin-pop-in p-3 sm:p-3.5">
        <div className="flex items-center gap-3">
          {details ? (
            <StoreLogoPicker
              layout="thumb"
              className="h-10 w-10"
              logo={details.logo}
              storeName={details.name}
              onChange={saveLogo}
              onError={setLogoError}
            />
          ) : (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-tint text-primary">
              <Store className="h-5 w-5" aria-hidden />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden />
              Your store is live
            </p>
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={liveUrl}
              className="block truncate text-[13px] font-semibold text-ink hover:text-primary hover:underline sm:text-sm"
            >
              {link}
            </a>
          </div>
          <Button
            size="touch"
            onClick={copyLink}
            aria-label={copied ? "Link copied" : "Copy store link"}
            className={`shrink-0 px-3! ${copied ? "text-emerald-700!" : ""}`}
          >
            {copied ? (
              <Check className="admin-pop-check h-4 w-4" strokeWidth={2.5} aria-hidden />
            ) : (
              <Copy className="h-4 w-4" aria-hidden />
            )}
            <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
          </Button>
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            onPointerDown={ripple}
            aria-label="Open your store"
            title="Open your store"
            className={buttonClass("primary", "touch-icon", "shrink-0")}
          >
            <span className="hidden sm:inline">Open</span>
            <ArrowUpRight className="h-[18px] w-[18px] sm:h-4 sm:w-4" aria-hidden />
          </a>
        </div>
        {logoError && (
          <p role="alert" className="admin-fade-in mt-2 text-xs font-medium text-red-600">
            {logoError}
          </p>
        )}
      </Card>

      {total !== null && <ProductLimitNotice state={limitState(total, user.store.productLimit)} storeName={storeName} />}

      {/* Getting started. Phones: a row of task tiles. Larger screens: a list. */}
      {showTasks && (
        <Card className="admin-fade-in overflow-hidden">
          <div className="p-3.5 pb-3 sm:p-4 sm:pb-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-semibold text-ink">Get your store ready</h2>
              <span className="text-[11px] font-medium tabular-nums text-slate">
                {doneCount} of {tasks.length} done
              </span>
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
                style={{ width: `${(doneCount / tasks.length) * 100}%` }}
              />
            </div>
          </div>
          <ul className="grid grid-cols-4 gap-2 px-3.5 pb-3.5 sm:block sm:divide-y sm:divide-line sm:border-t sm:border-line sm:p-0">
            {tasks.map((task) => {
              const Icon = task.icon;
              const body = (
                <>
                  {/* Phones: icon and one-word label */}
                  <span className="flex flex-col items-center gap-1 sm:hidden">
                    <span
                      className={`grid h-8 w-8 place-items-center rounded-full ${
                        task.done ? "admin-pop-check bg-emerald-500 text-white" : "bg-tint text-primary"
                      }`}
                      aria-hidden
                    >
                      {task.done ? <Check className="h-4 w-4" strokeWidth={3} /> : <Icon className="h-4 w-4" />}
                    </span>
                    <span className={`text-[10px] font-semibold leading-none ${task.done ? "text-slate" : "text-ink"}`}>
                      {task.short}
                    </span>
                  </span>
                  {/* Larger screens: the full row */}
                  <span className="hidden sm:contents">
                    <span
                      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                        task.done ? "admin-pop-check bg-emerald-500 text-white" : "border-2 border-line"
                      }`}
                      aria-hidden
                    >
                      {task.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[13px] font-semibold ${task.done ? "text-slate line-through" : "text-ink"}`}>
                        {task.title}
                      </span>
                      {!task.done && <span className="block text-[11px] text-slate">{task.text}</span>}
                    </span>
                    {!task.done && (
                      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary">
                        {task.cta}
                        <ChevronRight className="h-4 w-4" aria-hidden />
                      </span>
                    )}
                  </span>
                </>
              );
              // Phones: a small square tile. Larger screens: a list row.
              const rowClass =
                "relative flex h-full w-full items-center justify-center overflow-hidden rounded-md border border-line py-2.5 transition-colors sm:min-h-14 sm:justify-start sm:gap-3 sm:rounded-none sm:border-0 sm:px-4 sm:text-left";
              // The tile shows only a word, so screen readers get the full task.
              const label = `${task.title}${task.done ? " (done)" : ""}`;
              return (
                <li key={task.id}>
                  {task.done ? (
                    <div className={rowClass} title={label}>
                      <span className="sr-only sm:hidden">{label}</span>
                      {body}
                    </div>
                  ) : task.href ? (
                    <Link href={task.href} onPointerDown={ripple} aria-label={label} title={task.title} className={`${rowClass} hover:bg-paper/60`}>
                      {body}
                    </Link>
                  ) : (
                    <button type="button" onClick={task.action} onPointerDown={ripple} aria-label={label} title={task.title} className={`${rowClass} hover:bg-paper/60`}>
                      {body}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {/* QR code: promoted with a live preview of their own code and a scanner sweep. */}
      <button
        type="button"
        onClick={() => setQrOpen(true)}
        onPointerDown={ripple}
        className="admin-pop-in relative flex w-full items-center gap-3.5 overflow-hidden rounded-md border border-primary/25 bg-[linear-gradient(115deg,#fff0e8_0%,#fff7f2_45%,#ffffff_100%)] p-3 text-left shadow-[0_1px_2px_rgba(1,18,60,0.04)] transition-[box-shadow,transform] duration-150 hover:shadow-[0_6px_18px_-10px_rgba(252,108,38,0.55)] active:scale-[0.99] sm:p-4"
      >
        <span className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-md bg-white p-1.5 shadow-[0_4px_12px_-6px_rgba(1,18,60,0.3)] ring-1 ring-primary/20">
          {qrThumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrThumb} alt="" className="h-full w-full" />
          ) : (
            <QrCode className="h-full w-full text-button/70" strokeWidth={1.5} aria-hidden />
          )}
          <span
            className="c24-qr-scan absolute inset-x-1 h-[3px] rounded-full bg-primary shadow-[0_0_10px_2px_rgba(252,108,38,0.6)]"
            aria-hidden
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="text-sm font-semibold text-ink">Your store QR code</span>
            <span className="rounded-full bg-primary px-1.5 py-px text-[9px] font-bold uppercase tracking-[0.06em] text-white">
              New
            </span>
          </span>
          <span className="mt-0.5 hidden text-[12px] leading-snug text-slate sm:block">
            Print it for your counter. Customers scan and see your products.
          </span>
          <span className="mt-1.5 inline-flex items-center gap-0.5 text-[12px] font-semibold text-primary">
            Get QR code
            <ChevronRight className="h-4 w-4" aria-hidden />
          </span>
        </span>
      </button>

      <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-2 lg:items-start">
        {/* 2. Customers: on the store now, today and in total. */}
        <StoreVisitorsCard {...customers} />

        {/* 3. Share: the whole store in one tap, or one category, or chosen products. */}
        <Card className="admin-pop-in overflow-hidden">
          <div className="p-3.5 sm:p-4">
            <h2 className="text-sm font-semibold text-ink">Share your catalog</h2>

            <div className="mt-3 flex gap-2">
              <a
                href={whatsAppShareUrl(storeMessage)}
                target="_blank"
                rel="noopener noreferrer"
                onPointerDown={ripple}
                onClick={markShared}
                className="relative flex h-12 min-w-0 flex-1 select-none items-center justify-center gap-2 overflow-hidden rounded-md bg-[#25D366] text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-[#1fb855] active:scale-[0.98]"
              >
                <WhatsAppIcon className="h-[18px] w-[18px]" />
                Share on WhatsApp
              </a>
              {nativeShare && (
                <Button
                  onClick={async () => (await shareNatively(storeName, storeMessage)) && markShared()}
                  aria-label="Share with other apps"
                  title="Other apps"
                  className="h-12! w-12! shrink-0 px-0!"
                >
                  <Share2 className="h-[18px] w-[18px]" aria-hidden />
                </Button>
              )}
            </div>
            {published === 0 && (
              <p className="mt-2 text-[11px] text-slate">
                Your store has no published products yet, so customers will see an empty store.
              </p>
            )}
          </div>

          {/* One category, straight to WhatsApp. */}
          {(categories === null && !productsError) || (categories && categories.length > 0) ? (
            <div className="border-t border-line p-3.5 sm:p-4">
              <p className="text-xs font-semibold text-ink">Share one category</p>
              {categories === null ? (
                <div className="mt-2 flex gap-2.5" aria-hidden>
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="aspect-square w-[72px] shrink-0 rounded-md" />
                  ))}
                </div>
              ) : (
                // A photo tile per category (its first product), the name under it. A tap
                // sends that category's link on WhatsApp.
                <ul className="-mx-3.5 mt-2 flex gap-2.5 overflow-x-auto px-3.5 pb-1 sm:-mx-4 sm:px-4 [scrollbar-width:none]">
                  {categories.map((c) => (
                    <li key={c.name} className="w-[72px] shrink-0">
                      <a
                        href={whatsAppShareUrl(c.message)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={markShared}
                        aria-label={`Send ${categoryLabel(c.name)} on WhatsApp`}
                        title={`Send ${categoryLabel(c.name)} on WhatsApp`}
                        className="group flex flex-col gap-1 transition-transform active:scale-[0.96]"
                      >
                        <span className="relative block">
                          {c.cover?.mainImageUrl ? (
                            <ProductThumb product={c.cover} className="aspect-square w-full" rounded="rounded-md" />
                          ) : (
                            <span className="grid aspect-square w-full place-items-center rounded-md bg-paper text-slate ring-1 ring-inset ring-ink/[0.06]">
                              <CategoryIcon category={c.name} className="h-6 w-6" aria-hidden />
                            </span>
                          )}
                          <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-[#25D366] text-white ring-2 ring-white">
                            <WhatsAppIcon className="h-3 w-3" />
                          </span>
                        </span>
                        <span className="truncate text-center text-[11px] font-medium text-ink group-hover:text-primary">
                          {categoryLabel(c.name)}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {/* Chosen products: the full share panel. */}
          {products && (published ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => setSharing(true)}
              onPointerDown={ripple}
              className="relative flex min-h-14 w-full items-center gap-3 overflow-hidden border-t border-line px-3.5 py-3 text-left transition-colors hover:bg-paper/60 sm:px-4"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-tint text-primary" aria-hidden>
                <ListChecks className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-ink">Pick products to share</span>
                <span className="block text-[11px] text-slate">Choose a few products and send just those.</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate/60" aria-hidden />
            </button>
          )}
        </Card>
      </div>

      {sharing && products && (
        <ShareCatalogDialog
          products={products}
          storeName={storeName}
          liveUrl={liveUrl}
          onShared={markShared}
          onClose={() => setSharing(false)}
        />
      )}

      {qrOpen && (
        <QrCodeDialog
          storeName={storeName}
          slug={slug}
          liveUrl={liveUrl}
          categories={categories ?? []}
          onDone={markShared}
          onClose={() => setQrOpen(false)}
        />
      )}
    </div>
  );
}
