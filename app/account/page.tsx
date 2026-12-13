import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountHistory from "@/components/AccountHistory";
import { getServerSession } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account & Login History",
};

export default async function AccountPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?redirect=/account");
  }

  return <AccountHistory />;
}
