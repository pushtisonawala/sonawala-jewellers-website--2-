"use client";
import { ActionButton, ApiForm } from "../api-form";
import { btn, cx, Field, Input } from "../ui";
import { inr } from "@/lib/format";

export const DispatchForm = ({ url, auto }: { url: string; auto: boolean }) => (
  <div className="flex flex-col gap-3">
    {auto && <div className="flex items-center justify-between gap-2 rounded-md bg-low p-3"><p className="text-body-md">Book the courier and pickup through Shiprocket.</p><ActionButton url={url} body={{ mode: "auto" }} confirm="Book a courier for this order now?" className={cx(btn.primary, "px-4 py-2 text-label-md")}>Book Courier</ActionButton></div>}
    <ApiForm url={url} extra={{ mode: "manual" }} submit="Dispatch and Notify Customer"><p className="text-body-md text-muted">{auto ? "Or enter a booking made elsewhere." : "Book the insured courier, then enter its details here."}</p><div className="grid gap-2 md:grid-cols-3"><Field label="Courier"><Input name="courier" required placeholder="Sequel" /></Field><Field label="AWB number"><Input name="awb" required /></Field><Field label="Tracking link (optional)"><Input name="trackingUrl" type="url" placeholder="https://" /></Field></div></ApiForm>
  </div>
);
export const NoteForm = ({ url }: { url: string }) => <ApiForm url={url} method="PATCH" extra={{ action: "note" }} submit="Add Staff Note" reset button={cx(btn.outline, "self-start px-3 py-1 text-label-sm")}><Input name="message" required aria-label="Staff note" placeholder="A note only staff can see" /></ApiForm>;
export const RefundForm = ({ url, max, canRestock }: { url: string; max: number; canRestock: boolean }) => (
  <details className="border-t border-line pt-3"><summary className="cursor-pointer text-label-lg text-primary">Refund this order</summary>
    <ApiForm url={url} rupees={["amount"]} checks={["restock"]} submit="Send Refund" confirm="Send this refund to the customer's original payment method? It cannot be reversed." className="mt-3"><Field label={`Amount in ₹ (up to ${inr(max)})`}><Input name="amount" required inputMode="decimal" defaultValue={max / 100} /></Field><Field label="Reason"><Input name="reason" required /></Field>{canRestock && <label className="flex items-center gap-2 text-body-md"><input type="checkbox" name="restock" className="rounded-sm" /> The pieces are back; return them to stock</label>}</ApiForm>
  </details>
);
