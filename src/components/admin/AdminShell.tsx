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
import { ArrowUpRight, BookOpen, Building2, Download, LayoutDashboard, LogOut, Menu, Plus, Store, TriangleAlert, X } from "lucide-react";
import { checkSession, logout, sessionCredentials, type AdminStore, type AdminUser } from "@/lib/adminAuth";
import { listProducts, type Product } from "@/lib/adminProducts";
import { getOwnStore, hasWhatsapp, type StoreDetails } from "@/lib/adminStore";
import { storeUrlFor } from "@/lib/catalogDomain";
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
    { href: "/admin/settings", label: "Settings", icon: Store },
    ...(user.isSuperAdmin ? [{ href: "/admin/stores", label: "Stores", icon: Building2 }] : []),
  ];
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto flex h-16 max-w-xl items-stretch">
        {tabs.map(({ href, label, icon: Icon, main }) => {
          const active = !main && pathname.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                onPointerDown={ripple}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-1 overflow-hidden text-[11px] transition-colors ${
                  active ? "font-semibold text-primary" : "font-medium text-slate hover:text-ink"
                }`}
              >
                {main ? (
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-button text-white shadow-[0_4px_12px_-4px_rgba(20,62,59,0.6)]">
                    <Icon className="h-5 w-5" strokeWidth={2.25} aria-hidden />
                  </span>
                ) : (
                  <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                )}
                <span className={main ? "font-semibold text-ink" : ""}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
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
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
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

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && setMobileNavOpen(false);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileNavOpen]);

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

      {/* Mobile sidebar drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="admin-fade-in absolute inset-0 bg-ink/40" onClick={() => setMobileNavOpen(false)} />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="admin-slide-in absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl"
          >
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
              <Brand storeName={storeName} />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close menu"
                className="grid h-9 w-9 place-items-center rounded-md text-slate hover:bg-ink/[0.05] hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <SidebarContent {...sidebarProps} onNavigate={() => setMobileNavOpen(false)} />
          </aside>
        </div>
      )}

      {/* Desktop: exactly the window's height, with the top bar fixed and only the
          content below it scrolling (so the scrollbar starts under the top bar).
          Phones and tablets: the page scrolls, under the sticky top bar. */}
      <div className="flex flex-1 flex-col lg:h-dvh lg:flex-none lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-white/90 px-3 backdrop-blur sm:px-4 lg:h-16 lg:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="grid h-9 w-9 place-items-center rounded-md text-ink hover:bg-ink/[0.05] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>
            <div className="min-w-0 lg:hidden">
              <Brand storeName={storeName} />
            </div>
            {pageTitle && <h2 className="hidden truncate text-[15px] font-semibold text-ink lg:block">{pageTitle}</h2>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {install.available && (
              <Button variant="share" size="sm" onClick={startInstall} aria-label="Install app">
                <Download className="h-4 w-4" aria-hidden />
                {/* Phones: just the icon. */}
                <span className="hidden sm:inline">Install app</span>
              </Button>
            )}
            <Button variant="danger-soft" size="sm" onClick={handleLogout} loading={loggingOut}>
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
          <div className="w-full px-3 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-3 sm:px-4 sm:pt-5 lg:px-5 lg:py-6">
            {children}
          </div>
        </div>
      </div>
      <MobileTabBar user={user} pathname={pathname} />
      <InstallAppPopup
        install={install}
        open={installOpen}
        onOpenChange={setInstallOpen}
        // Keeps coming back on the dashboard (7s after each skip) until the app is installed.
        autoShow={pathname === "/admin/dashboard" && !mobileNavOpen}
      />
    </AdminUserContext.Provider>
  );
}
