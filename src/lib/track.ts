type Item = { sku: string; name: string; price: number; quantity?: number };
/** GA4 e-commerce events. Does nothing unless GA_MEASUREMENT_ID is set. */
export function track(event: "view_item" | "add_to_cart" | "begin_checkout" | "purchase", items: Item[], extra: Record<string, unknown> = {}) {
  const w = window as unknown as { gtag?: (...a: unknown[]) => void };
  w.gtag?.("event", event, {
    currency: "INR", value: items.reduce((n, i) => n + (i.price / 100) * (i.quantity ?? 1), 0),
    items: items.map((i) => ({ item_id: i.sku, item_name: i.name, price: i.price / 100, quantity: i.quantity ?? 1 })), ...extra,
  });
}
