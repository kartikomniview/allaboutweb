"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { ArrowUpRight, BookOpen, Building2, ChevronRight, Download, LayoutDashboard, LogOut, Plus, Store, TriangleAlert } from "lucide-react";
import { checkSession, logout, sessionCredentials, type AdminStore, type AdminUser } from "@/lib/adminAuth";
import { listProducts, type Product } from "@/lib/adminProducts";
import { getOwnStore, hasWhatsapp, type StoreDetails } from "@/lib/adminStore";
import { storeUrlFor } from "@/lib/catalogDomain";
import { useOverlay } from "./ecatalog/useOverlay";
import { InstallAppPopup, useInstallApp } from "./InstallApp";
import LogoLoader from "./LogoLoader";
import { ripple } from "./ripple";
import { Button } from "./ui";
import WhatsappSetup from "./WhatsappSetup";
import "./admin.css";

type AdminContextValue = {
  user: AdminUser;
  setStore: (change: Partial<AdminStore>) => void;
  // Loaded once and shared by the panel's pages, so opening a tab doesn't read them
  // from the database again. null until loaded.
  storeDetails: StoreDetails | null;
  setStoreDetails: Dispatch<SetStateAction<StoreDetails | null>>;
  products: Product[] | null;
  setProducts: Dispatch<SetStateAction<Product[] | null>>;
};
const AdminUserContext = createContext<AdminContextValue | null>(null);

function useAdminContext(): AdminContextValue {
  const ctx = useContext(AdminUserContext);
  if (!ctx) throw new Error("useAdminUser must be used inside <AdminShell>");
  return ctx;
}

// The logged-in store owner. Only usable inside <AdminShell>, which renders its
// children once the session has been verified.
export const useAdminUser = (): AdminUser => useAdminContext().user;

/** Updates the store name shown in the panel after it's changed in Store settings. */
export const useSetAdminStore = () => useAdminContext().setStore;

/** The store's saved details (Store settings), loaded with the session. null if that
 *  failed. Pages that save the store pass the saved details to the setter. */
export function useOwnStoreDetails(): [StoreDetails | null, Dispatch<SetStateAction<StoreDetails | null>>] {
  const { storeDetails, setStoreDetails } = useAdminContext();
  return [storeDetails, setStoreDetails];
}

/** The store's products, shared by the panel's pages: null until the first `load()`.
 *  `load()` fetches them (again); pages update the list after their own changes. */
export function useStoreProducts() {
  const { products, setProducts } = useAdminContext();
  const load = useCallback(async () => {
    const list = await listProducts();
    setProducts(list);
    return list;
  }, [setProducts]);
  return { products, setProducts, load };
}

/** The store's public catalog: https://demostore.catalog24.in (dev: http://demostore.catalog24.localhost:3000). */
export function useLiveCatalogUrl(): string {
  const { store } = useAdminUser();
  return storeUrlFor(store.slug, typeof window === "undefined" ? undefined : window.location);
}

const NAV = [
  { group: "Overview", items: [{ href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  { group: "Content", items: [{ href: "/admin/ecatalog", label: "E-Catalog", icon: BookOpen }] },
  { group: "Store", items: [{ href: "/admin/settings", label: "Store settings", icon: Store }] },
] as const;

// Only for super admins (SUPER_ADMIN_EMAILS in the API).
const SUPER_ADMIN_NAV = { group: "Catalog24", items: [{ href: "/admin/stores", label: "All stores", icon: Building2 }] } as const;

const navFor = (user: AdminUser) => (user.isSuperAdmin ? [...NAV, SUPER_ADMIN_NAV] : NAV);

/**
 * What a page's content scrolls in: on desktop the shell's content area (below the
 * top bar), on phones and tablets the page itself (null), so the browser bar still
 * hides on scroll. For an IntersectionObserver `root`, so its rootMargin counts.
 */
export function scrollRootOf(el: Element): HTMLElement | null {
  const area = el.closest<HTMLElement>("[data-admin-scroll]");
  return area && getComputedStyle(area).overflowY !== "visible" ? area : null;
}

const FOCUS_ROUTES = ["/admin/ecatalog/new"];

function BrandMark({ letter = "C", className = "h-8 w-8 text-sm" }: { letter?: string; className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-lg bg-primary font-bold uppercase text-white ${className}`}>
      {letter}
    </span>
  );
}

// The store's name, under the Catalog24 product name.
function Brand({ storeName }: { storeName: string }) {
  return (
    <Link href="/admin/dashboard" className="flex min-w-0 items-center gap-2.5">
      <BrandMark letter={storeName.charAt(0) || "C"} />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[15px] font-bold tracking-[-0.01em] text-ink" title={storeName}>
          {storeName}
        </span>
        <span className="block text-[11px] font-medium text-slate">Catalog24 · Store admin</span>
      </span>
    </Link>
  );
}

function SidebarContent({
  user,
  pathname,
  onNavigate,
}: {
  user: AdminUser;
  pathname: string;
  onNavigate?: () => void;
}) {
  const liveUrl = storeUrlFor(user.store.slug, window.location);
  return (
    <div className="flex h-full flex-col">
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {navFor(user).map(({ group, items }) => (
          <div key={group} className="mb-5">
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate/80">{group}</p>
            <ul className="flex flex-col gap-0.5">
              {items.map(({ href, label, icon: Icon }) => {
                const active = pathname.startsWith(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`group flex h-9 items-center gap-2.5 rounded-md px-3 text-sm transition-colors ${
                        active
                          ? "bg-ink/[0.06] font-semibold text-ink"
                          : "font-medium text-slate hover:bg-ink/[0.04] hover:text-ink"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${active ? "text-primary" : "text-slate/80 group-hover:text-ink"}`}
                        aria-hidden
                      />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        <div className="border-t border-line pt-4">
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-9 items-center gap-2.5 rounded-md px-3 text-sm font-medium text-slate transition-colors hover:bg-ink/[0.04] hover:text-ink"
          >
            <ArrowUpRight className="h-4 w-4 text-slate/80" aria-hidden />
            View live catalog
          </a>
          <p className="truncate px-3 text-[11px] text-slate/80" title={liveUrl}>
            {liveUrl.replace(/^https?:\/\//, "")}
          </p>
        </div>
      </nav>

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-md px-2 py-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary text-[13px] font-semibold uppercase text-white">
            {user.email.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-ink" title={user.email}>
              {user.email}
            </p>
            <p className="text-[11px] text-slate">Store owner</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Phones and tablets: app-style tabs fixed at the bottom, with "Add product" as the
// raised middle button (the pages' main action). Desktop has the sidebar instead.
function MobileTabBar({ user, pathname }: { user: AdminUser; pathname: string }) {
  const tabs = [
    { href: "/admin/dashboard", label: "Home", icon: LayoutDashboard },
    { href: "/admin/ecatalog", label: "Products", icon: BookOpen },
    { href: "/admin/ecatalog/new", label: "Add", icon: Plus, main: true },
    { href: "/admin/settings", label: "Store", icon: Store },
    ...(user.isSuperAdmin ? [{ href: "/admin/stores", label: "Stores", icon: Building2 }] : []),
  ];
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto flex h-14 max-w-xl items-stretch">
        {tabs.map(({ href, label, icon: Icon, main }) => {
          const active = !main && pathname.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                onPointerDown={ripple}
                aria-current={active ? "page" : undefined}
                aria-label={main ? "Add product" : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-0.5 overflow-hidden text-[10.5px] leading-none transition-colors ${
                  active ? "font-semibold text-ink" : "font-medium text-slate hover:text-ink"
                }`}
              >
                {main ? (
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-button text-white shadow-[0_4px_12px_-4px_rgba(20,62,59,0.6)] transition-transform active:scale-95">
                    <Icon className="h-5 w-5" strokeWidth={2.4} aria-hidden />
                  </span>
                ) : (
                  <>
                    <span
                      className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${active ? "bg-tint text-primary" : ""}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                    </span>
                    <span>{label}</span>
                  </>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// The store's logo, or its initial on the brand colour.
function StoreAvatar({ name, logo, className = "h-8 w-8 text-sm" }: { name: string; logo?: string; className?: string }) {
  if (logo) {
    return (
      <span className={`block shrink-0 overflow-hidden rounded-md bg-white ring-1 ring-inset ring-ink/[0.08] ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" className="h-full w-full object-contain" />
      </span>
    );
  }
  return <BrandMark letter={name.charAt(0) || "C"} className={`rounded-md! ${className}`} />;
}

// Phones and tablets: the account sheet, opened from the avatar in the top bar. It holds
// what the desktop sidebar and header show around the pages: the live catalog, the
// signed-in email, Install app and Log out.
function AccountSheet({
  user,
  logo,
  canInstall,
  onInstall,
  onLogout,
  loggingOut,
  onClose,
}: {
  user: AdminUser;
  logo?: string;
  canInstall: boolean;
  onInstall: () => void;
  onLogout: () => void;
  loggingOut: boolean;
  onClose: () => void;
}) {
  const panelRef = useOverlay<HTMLDivElement>(onClose, loggingOut);
  const liveUrl = storeUrlFor(user.store.slug, window.location);
  const row =
    "relative flex min-h-12 w-full items-center gap-3 overflow-hidden px-4 text-left text-[15px] font-medium text-ink transition-colors hover:bg-paper";
  return (
    <div
      className="admin-fade-in fixed inset-0 z-50 flex items-end bg-ink/40 lg:hidden"
      onClick={(e) => e.target === e.currentTarget && !loggingOut && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Account"
        tabIndex={-1}
        className="admin-pop-in w-full overflow-hidden rounded-t-lg bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl focus:outline-none"
      >
        <span className="mx-auto mt-2 block h-1 w-10 rounded-full bg-line" aria-hidden />
        <div className="flex items-center gap-3 px-4 pb-3 pt-3">
          <StoreAvatar name={user.store.name} logo={logo} className="h-12 w-12 text-lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[16px] font-bold tracking-[-0.01em] text-ink">{user.store.name}</p>
            <p className="truncate text-[13px] text-slate">{user.email}</p>
          </div>
        </div>
        <div className="border-t border-line py-1">
          <a href={liveUrl} target="_blank" rel="noopener noreferrer" onPointerDown={ripple} className={row}>
            <ArrowUpRight className="h-5 w-5 text-slate" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block leading-tight">View live catalog</span>
              <span className="block truncate text-[12px] font-normal text-slate">{liveUrl.replace(/^https?:\/\//, "")}</span>
            </span>
            <ChevronRight className="h-4 w-4 text-slate" aria-hidden />
          </a>
          {canInstall && (
            <button
              type="button"
              onPointerDown={ripple}
              onClick={() => {
                onClose();
                onInstall();
              }}
              className={row}
            >
              <Download className="h-5 w-5 text-slate" aria-hidden />
              <span className="flex-1">Install app</span>
              <ChevronRight className="h-4 w-4 text-slate" aria-hidden />
            </button>
          )}
        </div>
        <div className="border-t border-line pt-1">
          <button type="button" onPointerDown={ripple} onClick={onLogout} disabled={loggingOut} className={`${row} text-red-600! disabled:opacity-60`}>
            <LogOut className="h-5 w-5" aria-hidden />
            {loggingOut ? "Logging out…" : "Log out"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AdminUser | null>(null);
  // The store, while it has no WhatsApp number: the owner adds one before anything else.
  const [needsWhatsapp, setNeedsWhatsapp] = useState<StoreDetails | null>(null);
  const [storeDetails, setStoreDetails] = useState<StoreDetails | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  // Installing the admin as an app: the top bar's Install button and the popup.
  const install = useInstallApp();
  const [installOpen, setInstallOpen] = useState(false);
  // Chrome & co. show their install prompt; iPhone gets the popup with the steps.
  const startInstall = () => (install.ios ? setInstallOpen(true) : install.prompt());

  const verify = useCallback(() => {
    // The store's WhatsApp number loads alongside the session, not after it.
    const storeLoad = sessionCredentials().token ? getOwnStore().catch(() => null) : Promise.resolve(null);
    checkSession()
      .then(async (u) => {
        if (!u) return router.replace("/admin");
        const store = await storeLoad;
        if (store) setStoreDetails(store);
        // Super admins aren't held up: they set numbers themselves, on All stores.
        if (!u.isSuperAdmin) {
          if (!store) throw new Error("Couldn't load the store");
          setNeedsWhatsapp(hasWhatsapp(store) ? null : store);
        }
        setUser(u);
      })
      .catch(() => setError("We couldn't verify your session. Check your connection and try again."));
  }, [router]);

  useEffect(verify, [verify]);

  // The desktop content area stays mounted across tabs, so a new tab would open at
  // the last one's scroll position. (Layout effect: before the new tab is painted.)
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    scrollAreaRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      router.replace("/admin");
    }
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="admin-pop-in w-full max-w-sm rounded-lg border border-line bg-white p-6 text-center shadow-sm">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-red-50 text-red-600">
            <TriangleAlert className="h-5 w-5" aria-hidden />
          </span>
          <h1 className="mt-4 text-base font-semibold text-ink">Connection problem</h1>
          <p className="mt-1 text-sm leading-relaxed text-slate">{error}</p>
          <Button
            variant="primary"
            className="mt-5 w-full"
            onClick={() => {
              setError(null);
              verify();
            }}
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!user) return <LogoLoader label="Loading your workspace…" />;

  // No WhatsApp number yet: every admin page waits until the owner has added one.
  if (needsWhatsapp) {
    return (
      <WhatsappSetup
        store={needsWhatsapp}
        email={user.email}
        onDone={(saved) => {
          setStoreDetails(saved);
          setNeedsWhatsapp(null);
          // Straight on to installing the app (Android phones and tablets).
          if (install.push) setInstallOpen(true);
        }}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />
    );
  }

  const sidebarProps = { user, pathname };
  const storeName = user.store.name;
  const contextValue: AdminContextValue = {
    user,
    setStore: (change) => setUser((u) => (u ? { ...u, store: { ...u.store, ...change } } : u)),
    storeDetails,
    setStoreDetails,
    products,
    setProducts,
  };
  // Focused flows (e.g. Add product) get the whole screen: no sidebar or header.
  if (FOCUS_ROUTES.includes(pathname)) {
    return (
      <AdminUserContext.Provider value={contextValue}>
        <div className="flex flex-1 flex-col">{children}</div>
      </AdminUserContext.Provider>
    );
  }

  const pageTitle = navFor(user).flatMap((g): readonly { href: string; label: string }[] => g.items).find((i) =>
    pathname.startsWith(i.href),
  )?.label;

  return (
    <AdminUserContext.Provider value={contextValue}>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-white lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-line px-5">
          <Brand storeName={storeName} />
        </div>
        <SidebarContent {...sidebarProps} />
      </aside>

      {/* Desktop: exactly the window's height, with the top bar fixed and only the
          content below it scrolling (so the scrollbar starts under the top bar).
          Phones and tablets: the page scrolls, under the sticky top bar. */}
      <div className="flex flex-1 flex-col lg:h-dvh lg:flex-none lg:pl-64">
        {/* Phones and tablets: a slim app bar (store logo, page title, account). Desktop:
            the page title, Install app and Log out. */}
        <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-line bg-white/90 pl-3 pr-1.5 backdrop-blur sm:pl-4 sm:pr-2.5 lg:h-16 lg:px-5">
          <Link href="/admin/dashboard" className="flex min-w-0 items-center gap-2.5 lg:hidden">
            <StoreAvatar name={storeName} logo={storeDetails?.logo} />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[16px] font-bold tracking-[-0.015em] text-ink">{pageTitle ?? storeName}</span>
              {pageTitle && <span className="block truncate text-[11.5px] font-medium text-slate">{storeName}</span>}
            </span>
          </Link>
          {pageTitle && <h2 className="hidden truncate text-[15px] font-semibold text-ink lg:block">{pageTitle}</h2>}
          <div className="flex shrink-0 items-center gap-0.5 lg:gap-2">
            {install.available && (
              <>
                <button
                  type="button"
                  onClick={startInstall}
                  onPointerDown={ripple}
                  aria-label="Install app"
                  className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-full text-ink hover:bg-ink/[0.05] lg:hidden"
                >
                  <Download className="h-5 w-5" aria-hidden />
                </button>
                <Button variant="share" size="sm" onClick={startInstall} className="hidden lg:inline-flex">
                  <Download className="h-4 w-4" aria-hidden />
                  Install app
                </Button>
              </>
            )}
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              onPointerDown={ripple}
              aria-label="Account and log out"
              aria-haspopup="dialog"
              className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-full lg:hidden"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-[13px] font-semibold uppercase text-white">
                {user.email.charAt(0)}
              </span>
            </button>
            <Button variant="danger-soft" size="sm" onClick={handleLogout} loading={loggingOut} className="hidden lg:inline-flex">
              {!loggingOut && <LogOut className="h-4 w-4" aria-hidden />}
              {loggingOut ? "Logging out…" : "Log out"}
            </Button>
          </div>
        </header>
        {/* Bottom padding on phones and tablets keeps the end of the page clear of the tab bar. */}
        {/* The padding is on an inner box, so the pages' sticky bars (top-0 on desktop)
            stick right under the top bar, not a padding's height below it. */}
        <div
          ref={scrollAreaRef}
          data-admin-scroll
          className="flex-1 lg:overflow-x-hidden lg:overflow-y-auto lg:[scrollbar-gutter:stable]"
        >
          <div className="w-full px-3 pb-[calc(4.5rem+env(safe-area-inset-bottom))] pt-2.5 sm:px-4 sm:pt-4 lg:px-5 lg:py-6">
            {children}
          </div>
        </div>
      </div>
      <MobileTabBar user={user} pathname={pathname} />
      {accountOpen && (
        <AccountSheet
          user={user}
          logo={storeDetails?.logo}
          canInstall={install.available}
          onInstall={startInstall}
          onLogout={handleLogout}
          loggingOut={loggingOut}
          onClose={() => setAccountOpen(false)}
        />
      )}
      <InstallAppPopup
        install={install}
        open={installOpen}
        onOpenChange={setInstallOpen}
        // Keeps coming back on the dashboard (7s after each skip) until the app is installed.
        autoShow={pathname === "/admin/dashboard" && !accountOpen}
      />
    </AdminUserContext.Provider>
  );
}
