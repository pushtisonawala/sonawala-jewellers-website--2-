"use client";
import type { Category, Collection, Coupon } from "@prisma/client";
import { useState } from "react";
import { ApiForm } from "../api-form";
import { area, btn, cx, Field, field, Input } from "../ui";
import { api, ApiError } from "@/lib/api";
import { CONTENT_BLOCKS } from "@/lib/content";

const sm = cx(btn.primary, "self-start px-4 py-2 text-label-md");
const check = (name: string, label: string, on: boolean) => <label className="flex items-center gap-2 text-body-md"><input type="checkbox" name={name} defaultChecked={on} className="rounded-sm" /> {label}</label>;

export const CategoryForm = ({ row }: { row?: Category }) => (
  <ApiForm url={row ? `/api/admin/categories/${row.id}` : "/api/admin/categories"} method={row ? "PUT" : "POST"} numbers={["sortOrder"]} nullable={["description"]} submit={row ? "Save" : "Add Category"} done="Saved." reset={!row} button={sm}>
    <div className="grid gap-2 md:grid-cols-3"><Field label="Name"><Input name="name" required defaultValue={row?.name} /></Field><Field label="Web address"><Input name="slug" required defaultValue={row?.slug} placeholder="rings" /></Field><Field label="Order"><Input name="sortOrder" type="number" min={0} required defaultValue={row?.sortOrder ?? 50} /></Field></div><input type="hidden" name="description" value={row?.description ?? ""} />
  </ApiForm>
);
export const CollectionForm = ({ row }: { row?: Collection }) => (
  <ApiForm url={row ? `/api/admin/collections/${row.id}` : "/api/admin/collections"} method={row ? "PUT" : "POST"} numbers={["sortOrder"]} checks={["isActive"]} nullable={["description"]} submit={row ? "Save" : "Add Collection"} done="Saved." reset={!row} button={sm}>
    <div className="grid gap-2 md:grid-cols-4"><Field label="Name"><Input name="name" required defaultValue={row?.name} /></Field><Field label="Short name"><Input name="shortName" required defaultValue={row?.shortName} /></Field><Field label="Web address"><Input name="slug" required readOnly={row?.kind === "CRAFT"} defaultValue={row?.slug} placeholder="diwali-edit" /></Field><Field label="Order"><Input name="sortOrder" type="number" min={0} required defaultValue={row?.sortOrder ?? 50} /></Field></div><Field label="Description"><Input name="description" defaultValue={row?.description ?? ""} /></Field>{check("isActive", "Show on the storefront", row?.isActive ?? true)}
  </ApiForm>
);
export function CouponForm({ row }: { row?: Coupon }) {
  const [type, setType] = useState(row?.type ?? "FLAT");
  const r = (p?: number | null) => (p == null ? "" : p / 100);
  return (
    <ApiForm url={row ? `/api/admin/coupons/${row.id}` : "/api/admin/coupons"} method={row ? "PUT" : "POST"} rupees={["minSubtotal", "maxDiscount", ...(type === "FLAT" ? ["value"] : [])]} numbers={["usageLimit", "perCustomer", ...(type === "PERCENT" ? ["value"] : [])]} checks={["isActive"]} nullable={["requiresMetal", "endsAt"]} submit={row ? "Save" : "Create Coupon"} done="Saved." reset={!row} button={sm}>
      <div className="grid gap-2 md:grid-cols-4">
        <Field label="Code"><Input name="code" required defaultValue={row?.code} className="font-mono uppercase" /></Field><Field label="Shown to customers" className="md:col-span-3"><Input name="description" required defaultValue={row?.description} placeholder="₹1,500 festive silver discount" /></Field>
        <Field label="Type"><select name="type" value={type} onChange={(e) => setType(e.target.value as typeof type)} className={field}><option value="FLAT">Rupees off</option><option value="PERCENT">Percent off</option></select></Field>
        <Field label={type === "FLAT" ? "Amount (₹)" : "Percent"}><Input name="value" required inputMode="decimal" defaultValue={row ? (row.type === "FLAT" ? r(row.value) : row.value) : ""} /></Field>
        <Field label="Smallest bag (₹)"><Input name="minSubtotal" required inputMode="decimal" defaultValue={r(row?.minSubtotal ?? 0)} /></Field><Field label="Largest discount (₹)"><Input name="maxDiscount" inputMode="decimal" defaultValue={r(row?.maxDiscount)} placeholder="No limit" /></Field>
        <Field label="Bag must include"><select name="requiresMetal" defaultValue={row?.requiresMetal ?? ""} className={field}><option value="">Anything</option><option value="SILVER_925">925 silver</option><option value="GOLD_22K">22K gold</option><option value="GOLD_18K">18K gold</option></select></Field>
        <Field label="Total uses"><Input name="usageLimit" inputMode="numeric" defaultValue={row?.usageLimit ?? ""} placeholder="No limit" /></Field><Field label="Uses per customer"><Input name="perCustomer" inputMode="numeric" defaultValue={row?.perCustomer ?? ""} placeholder="No limit" /></Field>
        <EndDate value={row?.endsAt ?? null} />
      </div>{check("isActive", "Active", row?.isActive ?? true)}
    </ApiForm>
  );
}
/** The coupon runs to the end of the chosen day in India. */
function EndDate({ value }: { value: Date | null }) {
  const [day, setDay] = useState(value ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(value)) : "");
  return <Field label="Last day"><input type="date" value={day} onChange={(e) => setDay(e.target.value)} className={field} /><input type="hidden" name="endsAt" value={day ? new Date(`${day}T23:59:59+05:30`).toISOString() : ""} /></Field>;
}
export const CommerceForm = ({ codEnabled, codMaxPaise }: { codEnabled: boolean; codMaxPaise: number }) => (
  <ApiForm url="/api/admin/settings/commerce" method="PUT" checks={["codEnabled"]} rupees={["codMaxPaise"]} submit="Save" done="Saved." button={sm}>{check("codEnabled", "Offer cash on delivery", codEnabled)}<Field label="Up to this order value (₹)"><Input name="codMaxPaise" required inputMode="decimal" defaultValue={codMaxPaise / 100} /></Field></ApiForm>
);
export const AiForm = ({ enabled, dailyTokenBudget, extraGuidance }: { enabled: boolean; dailyTokenBudget: number; extraGuidance: string }) => (
  <ApiForm url="/api/admin/settings/ai" method="PUT" checks={["enabled"]} numbers={["dailyTokenBudget"]} submit="Save" done="Saved." button={sm}>{check("enabled", "Use the language model", enabled)}<Field label="Daily token budget" hint="Past this, the stylist uses catalogue matching until usage falls."><Input name="dailyTokenBudget" required inputMode="numeric" defaultValue={dailyTokenBudget} /></Field><Field label="Guidance for the stylist" hint="For example: mention the Dhanteras edit when someone asks about gifts."><textarea name="extraGuidance" rows={4} maxLength={2000} defaultValue={extraGuidance} className={area} /></Field></ApiForm>
);
export function ContentForm({ blockKey, values }: { blockKey: string; values: Record<string, string> }) {
  const block = CONTENT_BLOCKS.find((b) => b.key === blockKey)!;
  return (
    <ApiForm url={`/api/admin/content/${blockKey}`} method="PUT" submit="Save" done="Saved. The storefront is updated." button={sm}>
      {block.fields.map((f) => f.kind === "image" ? <ImageField key={f.name} name={f.name} label={f.label} value={values[f.name]} /> : <Field key={f.name} label={f.label}>{f.kind === "text" ? <textarea name={f.name} required rows={f.name === "body" && block.slug ? 10 : 3} defaultValue={values[f.name]} className={area} /> : <Input name={f.name} required defaultValue={values[f.name]} />}</Field>)}
    </ApiForm>
  );
}
function ImageField({ name, label, value }: { name: string; label: string; value: string }) {
  const [url, setUrl] = useState(value);
  const [note, setNote] = useState("");
  return (
    <Field label={label} hint={note || "Choose a file, then save."}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="h-28 w-40 rounded-md object-cover" /><input type="hidden" name={name} value={url} />
      <input type="file" accept="image/jpeg,image/png,image/webp" className="text-body-md" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setNote("Uploading…"); const d = new FormData(); d.set("file", f); try { setUrl((await api<{ url: string }>("/api/admin/content/image", "POST", d)).url); setNote("Uploaded. Save to publish it."); } catch (x) { setNote((x as ApiError).message); } }} />
    </Field>
  );
}
export function RoleForm({ id, role, roles }: { id: string; role: string; roles: { key: string; name: string }[] }) {
  return <ApiForm url={`/api/admin/users/${id}`} method="PATCH" submit="Save" confirm="Change this person's access? They will need to sign in again." className="!flex-row items-center" button={cx(btn.outline, "px-3 py-1 text-label-sm")}><select name="role" aria-label="Role" defaultValue={role} className="rounded-full border border-line bg-low py-1 pl-3 pr-8 text-label-md">{roles.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></ApiForm>;
}
