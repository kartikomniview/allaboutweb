"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminUser, useStoreProducts } from "@/components/admin/AdminShell";
import ProductFormDrawer from "@/components/admin/ecatalog/ProductFormDrawer";
import { ProductLimitScreen, limitState } from "@/components/admin/ProductLimit";
import { createProduct, sortProducts, type Product } from "@/lib/adminProducts";

// Until the products are loaded (one array, so the form doesn't see a new list each render).
const NO_PRODUCTS: Product[] = [];

// "Add product": the step-by-step flow on its own page (/admin/ecatalog/new).
// AdminShell shows it full screen, without the sidebar.
export default function NewProductPage() {
  const router = useRouter();
  // The store's products (their categories are offered in the pickers too). Shared with
  // the other tabs: loaded here only if no tab has loaded them yet.
  const { products: shared, setProducts, load } = useStoreProducts();
  const products = shared ?? NO_PRODUCTS;
  const [loadDone, setLoadDone] = useState(false);
  const loaded = shared !== null || loadDone;
  const { store } = useAdminUser();
  // Bumped by "Add another product" so the flow starts fresh.
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (shared !== null) return;
    load()
      .catch(() => {
        // The pickers still offer the predefined categories; the API still enforces the limit.
      })
      .finally(() => setLoadDone(true));
    // Once on opening the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A store at its product limit can't add more (the API refuses too). Checked once on
  // load: the product just added on this page doesn't swap the success screen away.
  const [startCount, setStartCount] = useState<number | null>(null);
  if (loaded && startCount === null) setStartCount(products.length);
  const limit = limitState(startCount ?? 0, store.productLimit);
  if (startCount !== null && limit.full) return <ProductLimitScreen state={limit} storeName={store.name} />;

  return (
    <ProductFormDrawer
      key={run}
      layout="page"
      product={null}
      products={products}
      onClose={() => router.replace("/admin/ecatalog")}
      onSave={async (input) => {
        const saved = await createProduct(input);
        // Not loaded (it failed): leave it so the next tab loads the full list.
        setProducts((list) => (list ? sortProducts([...list, saved]) : list));
        return saved;
      }}
      onImagesSaved={(updated) =>
        setProducts((list) => list && sortProducts([...list.filter((p) => p.id !== updated.id), updated]))
      }
      onAddAnother={() => {
        // Re-check the limit with the products added so far.
        setStartCount(null);
        setRun((n) => n + 1);
      }}
    />
  );
}
