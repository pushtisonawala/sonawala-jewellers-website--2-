import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/nav";
import { getUser } from "@/server/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");
  if (!user.permissions.length) redirect("/account");
  return (
    <div className="min-h-screen bg-surface lg:flex">
      <AdminNav permissions={user.permissions} who={`${user.name} • ${user.roleName}`} />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
