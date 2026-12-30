import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/account-forms";
import { AuthPage, safeNext } from "@/components/auth-page";
import { getUser } from "@/server/auth";

export const metadata: Metadata = { title: "Create an Account" };
export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next || "/account");
  return <AuthPage title="Create an Account" text="Keep your bag, wishlist and orders in one place."><RegisterForm next={next} /></AuthPage>;
}
