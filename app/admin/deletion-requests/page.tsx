import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, validAdminSession } from "@/lib/admin/auth";
import { DeletionDashboard } from "@/components/admin/deletion-dashboard";

async function ProtectedDashboard() {
  if (!validAdminSession((await cookies()).get(ADMIN_COOKIE)?.value)) redirect("/admin/login");
  return <DeletionDashboard />;
}

export default function DeletionRequestsPage() {
  return <Suspense fallback={<main className="p-10 text-muted-foreground">Loading administration…</main>}><ProtectedDashboard /></Suspense>;
}
