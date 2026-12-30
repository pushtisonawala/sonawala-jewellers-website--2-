import type { Metadata } from "next";
import { ResetForm } from "@/components/account-forms";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Choose a New Password", robots: { index: false }, referrer: "no-referrer" };
export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  return <AuthPage title="Choose a New Password" text="You will be signed out on every device."><ResetForm token={String((await searchParams).token ?? "")} /></AuthPage>;
}
