"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiForm } from "./api-form";
import { btn, cx, Field, Input, Notice } from "./ui";
import { api, ApiError } from "@/lib/api";

const wide = cx(btn.primary, "w-full py-3 text-label-lg");

function useSubmit<T>(url: string, after: (r: T) => void) {
  const [s, set] = useState<{ busy?: boolean; error?: string; bad?: Record<string, string> }>({});
  return {
    ...s,
    async onSubmit(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault();
      set({ busy: true });
      try {
        after(await api<T>(url, "POST", Object.fromEntries(new FormData(e.currentTarget))));
        set({});
      } catch (x) {
        const err = x as ApiError;
        set({ error: err.message, bad: err.code === "INVALID_INPUT" ? err.details : undefined });
      }
    },
  };
}

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const f = useSubmit<{ isStaff: boolean }>("/api/auth/login", (r) => { router.push(next || (r.isStaff ? "/admin" : "/account")); router.refresh(); });
  return (
    <form onSubmit={f.onSubmit} className="flex flex-col gap-3">
      <Field label="Email" error={f.bad?.email}><Input name="email" type="email" required autoComplete="email" /></Field>
      <Field label="Password"><Input name="password" type="password" required autoComplete="current-password" /></Field>
      {f.error && !f.bad && <Notice tone="error">{f.error}</Notice>}
      <button disabled={f.busy} className={wide}>{f.busy ? "Signing in…" : "Sign In"}</button>
      <div className="flex justify-between text-body-md"><Link href="/forgot-password" className="text-primary hover:underline">Forgot password?</Link><Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-primary hover:underline">Create an account</Link></div>
    </form>
  );
}
export function RegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const f = useSubmit("/api/auth/register", () => { router.push(next || "/account"); router.refresh(); });
  return (
    <form onSubmit={f.onSubmit} className="flex flex-col gap-3">
      <Field label="Full name" error={f.bad?.name}><Input name="name" required autoComplete="name" /></Field>
      <Field label="Email" error={f.bad?.email}><Input name="email" type="email" required autoComplete="email" /></Field>
      <Field label="Mobile (optional)" error={f.bad?.phone}><Input name="phone" type="tel" autoComplete="tel" placeholder="+91" /></Field>
      <Field label="Password" hint="At least 10 characters." error={f.bad?.password}><Input name="password" type="password" required minLength={10} autoComplete="new-password" /></Field>
      {f.error && !f.bad && <Notice tone="error">{f.error}</Notice>}
      <button disabled={f.busy} className={wide}>{f.busy ? "Creating…" : "Create Account"}</button>
      <p className="text-body-md text-muted">Already have an account? <Link href="/login" className="text-primary hover:underline">Sign in</Link></p>
    </form>
  );
}
export const ForgotForm = () => <ApiForm url="/api/auth/forgot" submit="Send Reset Link" done="If that email has an account, a reset link is on its way." button={wide}><Field label="Email"><Input name="email" type="email" required autoComplete="email" /></Field></ApiForm>;
export const ResetForm = ({ token }: { token: string }) => <ApiForm url="/api/auth/reset" extra={{ token }} submit="Save New Password" redirect="/login" button={wide}><Field label="New password" hint="At least 10 characters."><Input name="password" type="password" required minLength={10} autoComplete="new-password" /></Field></ApiForm>;

export function TrackForm() {
  const router = useRouter();
  const f = useSubmit<{ number: string; accessToken: string }>("/api/orders/track", (o) => router.push(`/order/${o.number}?t=${o.accessToken}`));
  return (
    <form onSubmit={f.onSubmit} className="flex flex-col gap-3">
      <Field label="Order number"><Input name="number" required placeholder="SSJ-9001" /></Field>
      <Field label="Email or mobile used on the order"><Input name="contact" required /></Field>
      {f.error && <Notice tone="error">{f.error}</Notice>}
      <button disabled={f.busy} className={wide}>Find My Order</button>
    </form>
  );
}
export const ProfileForm = ({ name, phone }: { name: string; phone: string | null }) => (
  <ApiForm url="/api/account/profile" method="PATCH" submit="Save" done="Saved."><Field label="Full name"><Input name="name" required defaultValue={name} autoComplete="name" /></Field><Field label="Mobile"><Input name="phone" type="tel" defaultValue={phone ?? ""} autoComplete="tel" /></Field></ApiForm>
);
export const PasswordForm = () => (
  <ApiForm url="/api/account/password" submit="Change Password" done="Password changed. Other devices have been signed out." reset><Field label="Current password"><Input name="currentPassword" type="password" required autoComplete="current-password" /></Field><Field label="New password" hint="At least 10 characters."><Input name="password" type="password" required minLength={10} autoComplete="new-password" /></Field></ApiForm>
);
export const AddressForm = () => (
  <ApiForm url="/api/account/addresses" submit="Add Address" checks={["isDefault"]} reset>
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="Full name"><Input name="fullName" required autoComplete="name" /></Field><Field label="Mobile"><Input name="phone" type="tel" required autoComplete="tel" /></Field>
      <Field label="Address" className="md:col-span-2"><Input name="line1" required autoComplete="address-line1" /></Field><Field label="Landmark or area (optional)" className="md:col-span-2"><Input name="line2" autoComplete="address-line2" /></Field>
      <Field label="City"><Input name="city" required autoComplete="address-level2" /></Field><Field label="State"><Input name="state" required autoComplete="address-level1" /></Field><Field label="PIN code"><Input name="pincode" required inputMode="numeric" maxLength={6} autoComplete="postal-code" /></Field>
    </div>
    <label className="flex items-center gap-2 text-body-md"><input type="checkbox" name="isDefault" className="rounded-sm" /> Use as my default address</label>
  </ApiForm>
);
export const ContactForm = () => (
  <ApiForm url="/api/contact" submit="Send Enquiry" done="Thank you. Our team will reply by email or phone." reset>
    <Field label="Your name"><Input name="name" required autoComplete="name" /></Field>
    <div className="grid gap-3 md:grid-cols-2"><Field label="Email"><Input name="email" type="email" required autoComplete="email" /></Field><Field label="Mobile (optional)"><Input name="phone" type="tel" autoComplete="tel" /></Field></div>
    <Field label="How can we help?"><textarea name="message" rows={4} required minLength={10} className="w-full rounded-md border border-line bg-bright px-3 py-3 text-body-md focus:border-primary focus:ring-1 focus:ring-primary" /></Field>
  </ApiForm>
);
