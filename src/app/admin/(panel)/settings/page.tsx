"use client";

import { useCallback, useEffect, useState, type ComponentProps, type ReactNode } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Clock,
  Mail,
  MapPin,
  Phone,
  Quote,
  Store,
  Tag,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useLiveCatalogUrl, useOwnStoreDetails, useSetAdminStore } from "@/components/admin/AdminShell";
import { authFieldErrorClass, authInputClass, authInputIconClass } from "@/components/admin/AuthLayout";
import { Breadcrumbs, Card, Skeleton, buttonClass } from "@/components/admin/ui";
import BusinessTypePicker from "@/components/admin/BusinessTypePicker";
import EditSheet from "@/components/admin/EditSheet";
import StoreLogoPicker from "@/components/admin/StoreLogoPicker";
import WhatsappNumberPanel, { WhatsappStatusBadge } from "@/components/admin/WhatsappNumberPanel";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { flagField, ripple } from "@/components/admin/ripple";
import { discardUploads } from "@/lib/adminProducts";
import { AuthError } from "@/lib/adminAuth";
import { businessTypeImage } from "@/lib/businessImages";
import {
  formatWhatsapp,
  getOwnStore,
  toStoreInput,
  updateOwnStore,
  type StoreDetails,
  type StoreDetailsInput,
} from "@/lib/adminStore";
import { businessTypeLabel, storeTypeLabel, type BusinessTypeId } from "@/lib/taxonomy";

// --- The text details, each edited on its own screen ---

type TextKey = "name" | "tagline" | "category" | "since" | "phone" | "email" | "hours" | "address";

type TextField = {
  label: string;
  icon: LucideIcon;
  /** The row's text while empty: what tapping it does. */
  add: string;
  placeholder: string;
  maxLength: number;
  multiline?: boolean;
  /** The phone keyboard and autofill for the input. */
  input?: Pick<ComponentProps<"input">, "type" | "inputMode" | "autoComplete" | "autoCapitalize" | "spellCheck">;
};

const TEXT_FIELDS: Record<TextKey, TextField> = {
  name: {
    label: "Store name",
    icon: Store,
    add: "Add your store's name",
    placeholder: "Your store's name",
    maxLength: 40,
    input: { autoComplete: "organization", autoCapitalize: "words" },
  },
  tagline: {
    label: "Tagline",
    icon: Quote,
    add: "Add a tagline",
    placeholder: "Lights & Decor",
    maxLength: 60,
    input: { autoCapitalize: "words" },
  },
  category: {
    label: "Type of store",
    icon: Tag,
    add: "Add a type of store",
    placeholder: "Home Decor Store",
    maxLength: 60,
    input: { autoCapitalize: "words" },
  },
  since: {
    label: "Year started",
    icon: CalendarDays,
    add: "Add the year you started",
    placeholder: "2012",
    maxLength: 4,
    input: { inputMode: "numeric" },
  },
  phone: {
    label: "Phone",
    icon: Phone,
    add: "Add a phone number",
    placeholder: "+91 98765 43210",
    maxLength: 30,
    input: { type: "tel", inputMode: "tel", autoComplete: "tel" },
  },
  email: {
    label: "Email",
    icon: Mail,
    add: "Add an email address",
    placeholder: "hello@yourstore.com",
    maxLength: 120,
    input: { type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "none", spellCheck: false },
  },
  hours: {
    label: "Opening hours",
    icon: Clock,
    add: "Add opening hours",
    placeholder: "Mon – Sun · 10:30 AM – 8:30 PM",
    maxLength: 100,
  },
  address: {
    label: "Address",
    icon: MapPin,
    add: "Add your address",
    placeholder: "Shop 12, Main Market, MG Road, City – 560001",
    maxLength: 300,
    multiline: true,
    input: { autoComplete: "street-address" },
  },
};

const textOf = (store: StoreDetails, key: TextKey) => (key === "since" ? (store.since ? String(store.since) : "") : store[key]);

type Editing = TextKey | "businessTypes" | "whatsapp" | null;

/** A settings group, like a phone's Settings app: a small caps title, then a card of rows. */
function Group({ id, title, aside, children }: { id: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="admin-fade-in">
      <div className="flex min-h-6 items-end justify-between gap-2 px-1 pb-1.5">
        <h2 id={id} className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
          {title}
        </h2>
        {aside}
      </div>
      <Card className="divide-y divide-line overflow-hidden">{children}</Card>
    </section>
  );
}

/**
 * One detail, read-only: an icon, a small label and the value (or, when empty, what
 * tapping adds, in the accent colour). Tapping opens the screen that changes it.
 */
function Row({
  icon,
  label,
  value,
  empty,
  muted = false,
  multiline = false,
  trailing,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  /** Shown instead of an empty value. */
  empty: string;
  /** The value is a default, not something the owner typed. */
  muted?: boolean;
  multiline?: boolean;
  trailing?: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={ripple}
      aria-haspopup="dialog"
      className="relative flex min-h-[60px] w-full items-center gap-3 overflow-hidden px-3 py-2 text-left transition-colors hover:bg-paper/70 sm:px-4"
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] leading-4 text-slate">{label}</span>
        {value ? (
          <span
            className={`mt-0.5 block text-[15px] leading-snug ${multiline ? "line-clamp-2" : "truncate"} ${
              muted ? "text-slate" : "font-medium text-ink"
            }`}
          >
            {value}
          </span>
        ) : (
          <span className="mt-0.5 block truncate text-[15px] font-medium leading-snug text-primary">{empty}</span>
        )}
      </span>
      {trailing}
      <ChevronRight className="h-4 w-4 shrink-0 text-slate/70" aria-hidden />
    </button>
  );
}

function RowIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-paper text-slate" aria-hidden>
      <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
    </span>
  );
}

// The store's public details: logo, name, WhatsApp number, what it sells and contact
// details. Everything shows read-only; tapping a detail opens a screen to change it, and
// each change is saved on its own.
export default function StoreSettingsPage() {
  const liveUrl = useLiveCatalogUrl();
  const setAdminStore = useSetAdminStore();
  const [store, setLocalStore] = useState<StoreDetails | null>(null);
  // Loaded fresh here; every version also goes to the panel, so the dashboard shows it
  // without loading it again.
  const [, setPanelStore] = useOwnStoreDetails();
  const setStore: typeof setLocalStore = useCallback(
    (next) => {
      setLocalStore(next);
      setPanelStore(next);
    },
    [setPanelStore],
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    getOwnStore()
      .then(setStore)
      .catch((err) => setLoadError(err instanceof Error ? err.message : "Couldn't load your store."));
  }, [setStore]);

  // The "Saved" note goes away by itself.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  // Saves one change on top of the store as it is. Throws a message for the sheet to show.
  async function save(change: Partial<StoreDetailsInput>) {
    if (!store) return;
    try {
      const saved = await updateOwnStore({ ...toStoreInput(store), ...change });
      setStore(saved);
      setAdminStore({ slug: saved.slug, name: saved.name, businessTypes: saved.businessTypes });
      setToast("Saved. Your catalog is updated.");
    } catch (err) {
      throw new Error(err instanceof AuthError ? err.message : "Couldn't save. Please try again.");
    }
  }

  // A new logo (or none) is saved straight away. If saving fails, the uploaded file is deleted again.
  async function saveLogo(url: string) {
    if (!store) return;
    try {
      await save({ logo: url });
    } catch (err) {
      if (url) discardUploads([url]).catch(() => {});
      throw err;
    }
  }

  const textRow = (key: TextKey, opts: { value?: string; muted?: boolean } = {}) => {
    if (!store) return null;
    const field = TEXT_FIELDS[key];
    return (
      <Row
        icon={<RowIcon icon={field.icon} />}
        label={field.label}
        value={opts.value ?? textOf(store, key)}
        muted={opts.muted}
        empty={field.add}
        multiline={field.multiline}
        onClick={() => setEditing(key)}
      />
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 sm:gap-5">
      <header className="admin-fade-in flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 hidden sm:block">
            <Breadcrumbs items={[{ label: "Dashboard", href: "/admin/dashboard" }, { label: "Store settings" }]} />
          </div>
          <h1 className="truncate text-[17px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-xl">Store settings</h1>
          <p className="mt-0.5 text-xs text-slate sm:text-[13px]">What customers see on your store. Tap a detail to change it.</p>
        </div>
        <a href={liveUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "touch", "px-3!")}>
          View store
          <ArrowUpRight className="h-4 w-4 text-slate" aria-hidden />
        </a>
      </header>

      {loadError ? (
        <Card className="flex items-start gap-2 p-3 text-[13px] text-red-700">
          <TriangleAlert className="mt-px h-4 w-4 shrink-0" aria-hidden />
          {loadError}
        </Card>
      ) : !store ? (
        <>
          {[4, 1, 1, 4].map((rows, i) => (
            <div key={i} aria-hidden>
              <Skeleton className="mb-2 ml-1 h-3 w-20" />
              <Card className="divide-y divide-line overflow-hidden">
                {Array.from({ length: rows }, (_, r) => (
                  <div key={r} className="flex items-center gap-3 px-3 py-3 sm:px-4">
                    <Skeleton className="h-9 w-9" />
                    <div className="flex flex-1 flex-col gap-1.5">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="h-4 w-3/5" />
                    </div>
                  </div>
                ))}
              </Card>
            </div>
          ))}
        </>
      ) : (
        <>
          <Group id="group-store" title="Store">
            <StoreLogoPicker layout="dashboard" logo={store.logo} storeName={store.name} onChange={saveLogo} />
            {textRow("name")}
            {textRow("tagline")}
            {/* Empty: customers see one made from "What you sell". */}
            {store.category.trim()
              ? textRow("category")
              : textRow("category", { value: storeTypeLabel("", store.businessTypes), muted: true })}
            {textRow("since")}
          </Group>

          <Group id="group-whatsapp" title="WhatsApp number">
            <Row
              icon={
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-emerald-50 text-whatsapp" aria-hidden>
                  <WhatsAppIcon className="h-[18px] w-[18px]" />
                </span>
              }
              label="Customers' enquiries go to"
              value={<span className="tabular-nums">{formatWhatsapp(store.whatsapp)}</span>}
              empty="Add your WhatsApp number"
              trailing={<WhatsappStatusBadge store={store} />}
              onClick={() => setEditing("whatsapp")}
            />
          </Group>

          <Group id="group-sell" title="What you sell">
            <Row
              icon={<BusinessThumb type={store.businessTypes[0]} />}
              label="Your store sells"
              value={store.businessTypes[0] ? businessTypeLabel(store.businessTypes[0]) : ""}
              empty="Choose what you sell"
              onClick={() => setEditing("businessTypes")}
            />
          </Group>

          <Group id="group-contact" title="Contact" aside={<span className="text-[11px] font-medium text-slate">Optional</span>}>
            {textRow("phone")}
            {textRow("email")}
            {textRow("hours")}
            {textRow("address")}
          </Group>

          {editing === "whatsapp" ? (
            <EditSheet title="WhatsApp number" subtitle={<WhatsappStatusBadge store={store} />} onClose={() => setEditing(null)}>
              <div className="-mx-3 sm:-mx-4">
                <WhatsappNumberPanel
                  store={store}
                  onUpdated={(saved) =>
                    setStore((s) => (s ? { ...s, whatsapp: saved.whatsapp, whatsappRequest: saved.whatsappRequest } : saved))
                  }
                />
              </div>
            </EditSheet>
          ) : editing === "businessTypes" ? (
            <BusinessTypesSheet store={store} onSave={save} onClose={() => setEditing(null)} />
          ) : (
            editing && <TextSheet field={editing} store={store} onSave={save} onClose={() => setEditing(null)} />
          )}
        </>
      )}

      {toast && (
        <p
          role="status"
          className="admin-pop-in fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[120] mx-auto flex max-w-sm items-center gap-2 rounded-md bg-ink px-3.5 py-3 text-[13px] font-medium text-white shadow-lg lg:bottom-6"
        >
          <CircleCheck className="admin-pop-check h-4 w-4 shrink-0 text-emerald-400" aria-hidden />
          {toast}
        </p>
      )}
    </div>
  );
}

// A photo of what the store sells, in place of a row icon.
function BusinessThumb({ type }: { type?: BusinessTypeId }) {
  if (!type) return <RowIcon icon={Store} />;
  return (
    <span className="h-11 w-11 shrink-0 overflow-hidden rounded-md bg-paper ring-1 ring-inset ring-ink/[0.08]" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={businessTypeImage(type)} alt="" loading="lazy" className="h-full w-full object-cover" />
    </span>
  );
}

// Changes one text detail.
function TextSheet({
  field: key,
  store,
  onSave,
  onClose,
}: {
  field: TextKey;
  store: StoreDetails;
  onSave: (change: Partial<StoreDetailsInput>) => Promise<void>;
  onClose: () => void;
}) {
  const field = TEXT_FIELDS[key];
  const Icon = field.icon;
  const initial = textOf(store, key);
  const [value, setValue] = useState(initial);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const id = `edit-${key}`;

  const hint =
    key === "name" ? (
      <>
        Your link stays <span className="font-medium text-ink">{store.slug}.catalog24.in</span>
      </>
    ) : key === "category" ? (
      value.trim() ? (
        "Shown on your store page and in link previews."
      ) : (
        <>
          Leave empty to use what you sell: <span className="font-medium text-ink">{storeTypeLabel("", store.businessTypes)}</span>
        </>
      )
    ) : key === "since" ? (
      "Shown as “Since 2012” on your store page."
    ) : null;

  async function submit() {
    const text = value.trim();
    if (key === "name" && text.length < 3) {
      setFieldError("Use at least 3 characters.");
      return flagField(document.getElementById(id));
    }
    if (key === "since" && text && (text.length !== 4 || Number(text) > new Date().getFullYear())) {
      setFieldError("Enter a year, e.g. 2012.");
      return flagField(document.getElementById(id));
    }
    if (text === initial.trim()) return onClose();
    setSaving(true);
    setError(null);
    try {
      await onSave(key === "since" ? { since: text ? Number(text) : null } : { [key]: text });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Please try again.");
      setSaving(false);
    }
  }

  const shared = {
    id,
    value,
    maxLength: field.maxLength,
    placeholder: key === "category" ? storeTypeLabel("", store.businessTypes) || field.placeholder : field.placeholder,
    autoFocus: true,
    "aria-invalid": !!fieldError,
    "aria-describedby": fieldError ? `${id}-error` : hint ? `${id}-hint` : undefined,
  };
  const onText = (next: string) => {
    setValue(key === "since" ? next.replace(/\D/g, "").slice(0, 4) : next);
    setFieldError(null);
    setError(null);
  };

  return (
    <EditSheet
      title={initial ? `Edit ${field.label.toLowerCase()}` : field.add}
      onClose={onClose}
      onSubmit={submit}
      saving={saving}
      error={error}
    >
      <div data-field className="pt-2">
        <label htmlFor={id} className="sr-only">
          {field.label}
        </label>
        <div className="relative">
          <Icon className={`${authInputIconClass} ${field.multiline ? "top-[1.5rem]!" : ""}`} aria-hidden />
          {field.multiline ? (
            <textarea
              {...shared}
              rows={3}
              onChange={(e) => onText(e.target.value)}
              autoComplete={field.input?.autoComplete}
              className={`${authInputClass} h-auto! min-h-28 resize-none py-3 leading-snug`}
            />
          ) : (
            <input
              {...shared}
              {...field.input}
              enterKeyHint="done"
              onChange={(e) => onText(e.target.value)}
              className={authInputClass}
            />
          )}
        </div>
        {fieldError ? (
          <p id={`${id}-error`} className={authFieldErrorClass}>
            {fieldError}
          </p>
        ) : (
          hint && (
            <p id={`${id}-hint`} className="mt-1.5 text-[13px] leading-snug text-slate">
              {hint}
            </p>
          )
        )}
      </div>
    </EditSheet>
  );
}

// Changes what the store sells: the picture cards from registration.
function BusinessTypesSheet({
  store,
  onSave,
  onClose,
}: {
  store: StoreDetails;
  onSave: (change: Partial<StoreDetailsInput>) => Promise<void>;
  onClose: () => void;
}) {
  // One kind of shop. Stores saved with several (before this was single) start on the first.
  const [types, setTypes] = useState<BusinessTypeId[]>(store.businessTypes.slice(0, 1));
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!types.length) {
      setFieldError("Choose what your store sells.");
      return flagField(document.querySelector<HTMLElement>("#edit-business-types button"));
    }
    if (types.join() === store.businessTypes.join()) return onClose();
    setSaving(true);
    setError(null);
    try {
      await onSave({ businessTypes: types });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Please try again.");
      setSaving(false);
    }
  }

  return (
    <EditSheet
      title="What you sell"
      subtitle="Choose the one that fits your store best."
      onClose={onClose}
      onSubmit={submit}
      saving={saving}
      error={error}
    >
      <div id="edit-business-types" data-field className="pt-2">
        <BusinessTypePicker
          single
          compact
          className="grid-cols-3"
          value={types}
          onChange={(next) => {
            setTypes(next);
            setFieldError(null);
          }}
          labelledBy="edit-sheet-title"
        />
        {fieldError && <p className={authFieldErrorClass}>{fieldError}</p>}
      </div>
    </EditSheet>
  );
}
