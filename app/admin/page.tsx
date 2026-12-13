import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";
import { getServerSession } from "@/lib/adminAuth";
import { isAdminEmail } from "@/lib/sessionToken";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?redirect=/admin");
  }
  if (!isAdminEmail(session.email) || session.role !== "admin") {
    redirect("/");
  }

  return <AdminDashboard />;
}
