import type { Metadata } from "next";
import { ForgotForm } from "@/components/account-forms";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Reset Password" };
export default function Forgot() {
  return <AuthPage title="Reset Password" text="Enter your email and we will send you a link."><ForgotForm /></AuthPage>;
}
