"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { track } from "@/lib/track";

type Shop = {
  count: number;
  signedIn: boolean;
  addToBag(variantId: string, item: { sku: string; name: string; price: number }): Promise<boolean>;
  isSaved(productId: string): boolean;
  toggleSaved(productId: string): Promise<void>;
  say(message: string, tone?: "error" | "info"): void;
};
const Ctx = createContext<Shop | null>(null);
export const useShop = () => useContext(Ctx)!;

export function ShopProvider({ count: initial, saved: initialSaved, signedIn, children }: { count: number; saved: string[]; signedIn: boolean; children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [count, setCount] = useState(initial);
  const [saved, setSaved] = useState(() => new Set(initialSaved));
  const [toast, setToast] = useState<{ message: string; tone: "error" | "info" } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => setCount(initial), [initial]);

  const say = useCallback((message: string, tone: "error" | "info" = "info") => {
    setToast({ message, tone });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 5000);
  }, []);
  const addToBag = useCallback<Shop["addToBag"]>(async (variantId, item) => {
    try {
      const r = await api<{ count: number }>("/api/cart/items", "POST", { variantId });
      setCount(r.count);
      track("add_to_cart", [item]);
      return true;
    } catch (e) {
      say((e as ApiError).message, "error");
      return false;
    }
  }, [say]);
  const toggleSaved = useCallback(async (productId: string) => {
    if (!signedIn) return router.push(`/login?next=${encodeURIComponent(path)}`);
    const had = saved.has(productId);
    try {
      await api("/api/wishlist", had ? "DELETE" : "POST", { productId });
      setSaved((s) => { const n = new Set(s); if (had) n.delete(productId); else n.add(productId); return n; });
      if (path === "/wishlist") router.refresh();
    } catch (e) {
      say((e as ApiError).message, "error");
    }
  }, [signedIn, saved, router, path, say]);

  const value = useMemo(() => ({ count, signedIn, addToBag, toggleSaved, isSaved: (id: string) => saved.has(id), say }), [count, signedIn, addToBag, toggleSaved, saved, say]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 lg:bottom-6 flex justify-center">
        {toast && <p className={`pointer-events-auto rounded-lg px-4 py-3 text-body-md ${toast.tone === "error" ? "bg-danger-soft text-danger-ink" : "bg-ink text-white"}`}>{toast.message}</p>}
      </div>
    </Ctx.Provider>
  );
}
