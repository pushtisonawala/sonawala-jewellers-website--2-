import type { Metal } from "@prisma/client";

export const inr = (paise: number) => {
  const rupees = paise / 100;
  return "₹" + rupees.toLocaleString("en-IN", { maximumFractionDigits: Number.isInteger(rupees) ? 0 : 2 });
};

/** 5400 mg → 5.40g, 18500 mg → 18.5g, matching the design. */
export const grams = (mg: number) => {
  const g = mg / 1000;
  return (g < 10 ? g.toFixed(2) : g.toFixed(1)) + "g";
};

export const METAL_SHORT: Record<Metal, string> = { GOLD_24K: "24K", GOLD_22K: "22K", GOLD_18K: "18K", SILVER_925: "925" };
export const METAL_NAME: Record<Metal, string> = { GOLD_24K: "24K Gold", GOLD_22K: "22K Gold", GOLD_18K: "18K Gold", SILVER_925: "925 Sterling Silver" };

const ist = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...options });
export const fmtTime = (d: Date) => ist({ hour: "2-digit", minute: "2-digit", hour12: true }).format(d).toUpperCase() + " IST";
export const fmtDate = (d: Date) => ist({ day: "numeric", month: "short", year: "numeric" }).format(d);
export const fmtDateTime = (d: Date) => ist({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
/** For date-only columns, which Postgres returns as UTC midnight. */
export const fmtDay = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(d);

export const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment", CONFIRMED: "Confirmed", PACKED: "Packed", READY_FOR_PICKUP: "Ready for pickup",
  SHIPPED: "Dispatched", DELIVERED: "Delivered", CANCELLED: "Cancelled", EXPIRED: "Payment not completed", ON_HOLD: "On hold",
};
