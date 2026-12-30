import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/account-forms";
import { AuthPage, safeNext } from "@/components/auth-page";
import { getUser } from "@/server/auth";

export const metadata: Metadata = { title: "Sign In" };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next || "/account");
  return <AuthPage title="Welcome Back" text="Sign in to see your orders, wishlist and saved addresses."><LoginForm next={next} /></AuthPage>;
}
