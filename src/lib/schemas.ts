import { z } from "zod";
import { SLOTS } from "./brand";

const name = z.string().trim().min(2, "Please enter your name.").max(80);
export const email = z.string().trim().toLowerCase().email("Please enter a valid email address.").max(200);
export const phone = z.string().trim()
  .transform((s) => s.replace(/[\s()-]/g, "").replace(/^(\+91|0091|91(?=\d{10}$)|0)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Please enter a 10-digit Indian mobile number."))
  .transform((s) => `+91${s}`);
export const pincode = z.string().trim().regex(/^[1-9]\d{5}$/, "Please enter a 6-digit PIN code.");
const password = z.string().min(10, "Use at least 10 characters.").max(200);

export const registerSchema = z.object({ name, email, phone: phone.optional().or(z.literal("").transform(() => undefined)), password });
export const loginSchema = z.object({ email, password: z.string().min(1, "Please enter your password.").max(200) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(20).max(100), password });
export const profileSchema = z.object({ name, phone: phone.optional().or(z.literal("").transform(() => undefined)) });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1, "Please enter your current password."), password });

const addressFields = {
  line1: z.string().trim().min(4, "Please enter your address.").max(160),
  line2: z.string().trim().max(160).optional(),
  city: z.string().trim().min(2, "Please enter your city.").max(80),
  state: z.string().trim().min(2, "Please enter your state.").max(80),
  pincode,
};
export const addressSchema = z.object({ fullName: name, phone, ...addressFields, isDefault: z.boolean().default(false) });

export const checkoutSchema = z.object({
  idempotencyKey: z.string().uuid(), name, email, phone,
  fulfilment: z.enum(["DELIVERY", "PICKUP"]), paymentMethod: z.enum(["ONLINE", "COD"]).default("ONLINE"),
  address: z.object(addressFields).optional(), saveAddress: z.boolean().default(false),
  expectedTotal: z.number().int().positive(),
}).superRefine((v, ctx) => {
  if (v.fulfilment === "DELIVERY" && !v.address) ctx.addIssue({ code: "custom", path: ["address"], message: "Please enter a delivery address." });
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const verifySchema = z.object({ providerOrderId: z.string().min(5).max(80), providerPaymentId: z.string().min(5).max(80), signature: z.string().min(10).max(200) });
export const appointmentSchema = z.object({ name, phone, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), slot: z.enum(SLOTS), productId: z.string().max(40).optional() });
export const contactSchema = z.object({ name, email, phone: phone.optional().or(z.literal("").transform(() => undefined)), message: z.string().trim().min(10, "Please tell us a little more.").max(2000) });
export const reviewSchema = z.object({ rating: z.number().int().min(1).max(5), title: z.string().trim().max(100).optional(), body: z.string().trim().min(10, "Please write a little more.").max(2000) });

// ───────────── Admin ─────────────
const slug = z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.").max(80);
const paise = z.number().int().min(0).max(1_000_000_000);
export const productSchema = z.object({
  name: z.string().trim().min(3).max(120), shortName: z.string().trim().min(2).max(60), slug, sku: z.string().trim().toUpperCase().min(3).max(40),
  description: z.string().trim().min(10, "Please write a description.").max(2000), categoryId: z.string().min(1, "Choose a category."), collectionIds: z.array(z.string()),
  metal: z.enum(["GOLD_24K", "GOLD_22K", "GOLD_18K", "SILVER_925"]), purityLabel: z.string().trim().min(2).max(60), badge: z.string().trim().min(2).max(24),
  pricingMode: z.enum(["LIVE_RATE", "FIXED"]), makingCharge: paise, makingLabel: z.string().trim().min(3).max(60), fixedPrice: paise.nullable(), compareAt: paise.nullable(),
  occasions: z.array(z.enum(["wedding", "festive", "daily", "gifting"])), careNotes: z.string().trim().max(1000).nullable(), certification: z.string().trim().max(200).nullable(),
  featuredRank: z.number().int().min(0).max(100_000),
  gemstones: z.array(z.object({ type: z.string().trim().min(2).max(60), details: z.string().trim().max(200).nullable() })).max(12),
  attributes: z.array(z.object({ name: z.string().trim().min(1).max(60), value: z.string().trim().min(1).max(200) })).max(20),
  variants: z.array(z.object({
    id: z.string().optional(), sku: z.string().trim().toUpperCase().min(3).max(40), label: z.string().trim().min(1).max(40), weightMg: z.number().int().positive("Weight must be above zero.").max(5_000_000),
    stock: z.number().int().min(0).max(10_000), stockWas: z.number().int().optional(), lowStock: z.number().int().min(0).max(1000),
  })).min(1, "Add at least one size."),
}).superRefine((v, ctx) => {
  if (v.pricingMode === "FIXED" && !v.fixedPrice) ctx.addIssue({ code: "custom", path: ["fixedPrice"], message: "Enter a fixed price." });
});
export type ProductInput = z.infer<typeof productSchema>;
export const statusSchema = z.object({ status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]) });
export const ratesSchema = z.object({ gold24k: paise, gold22k: paise, gold18k: paise, silver925: paise });
export const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "Use 3–20 letters and numbers."), description: z.string().trim().min(3).max(160), type: z.enum(["FLAT", "PERCENT"]),
  value: z.number().int().positive(), minSubtotal: paise, maxDiscount: paise.nullable(), requiresMetal: z.enum(["GOLD_22K", "GOLD_18K", "SILVER_925"]).nullable(),
  usageLimit: z.number().int().positive().nullable(), perCustomer: z.number().int().positive().nullable(), endsAt: z.string().datetime().nullable(), isActive: z.boolean(),
}).superRefine((v, ctx) => {
  if (v.type === "PERCENT" && v.value > 100) ctx.addIssue({ code: "custom", path: ["value"], message: "A percentage cannot be above 100." });
});
export const categorySchema = z.object({ name: z.string().trim().min(2).max(60), slug, description: z.string().trim().max(300).nullable(), sortOrder: z.number().int().min(0).max(10_000) });
export const collectionSchema = categorySchema.extend({ shortName: z.string().trim().min(2).max(40), isActive: z.boolean() });
export const dispatchSchema = z.object({ mode: z.enum(["manual", "auto"]), courier: z.string().trim().max(60).optional(), awb: z.string().trim().max(60).optional(), trackingUrl: z.string().url().max(300).refine((u) => u.startsWith("https://"), "Use an https link.").optional().or(z.literal("").transform(() => undefined)) })
  .superRefine((v, ctx) => {
    if (v.mode === "manual" && (!v.courier || !v.awb)) ctx.addIssue({ code: "custom", path: ["awb"], message: "Enter the courier and AWB number." });
  });
export const refundSchema = z.object({ amount: paise, reason: z.string().trim().min(3, "Give a reason.").max(200), restock: z.boolean() });
