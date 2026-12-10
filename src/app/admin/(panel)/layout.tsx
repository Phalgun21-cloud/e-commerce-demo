import type { Metadata } from "next";
import { requireStaff } from "@/server/auth";
import { AdminShell } from "@/components/AdminNav";
import { adminLogoutAction } from "@/app/actions/auth";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s | Dashboard" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const u = await requireStaff();
  return (
    // No Suspense around children: role checks in pages must be able to send a real 307 redirect.
    <AdminShell role={u.role} name={u.name} logout={<form action={adminLogoutAction}><button className="mt-2 underline">Sign out</button></form>}>
      {children}
    </AdminShell>
  );
}
