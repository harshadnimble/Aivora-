import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/adminAuth";
import { localUpdateAccountStatus } from "@/lib/localAuthDb";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabaseServer";

export const runtime = "nodejs";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { accountStatus?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (body.accountStatus !== "active" && body.accountStatus !== "suspended") {
    return NextResponse.json({ error: "Choose active or suspended status." }, { status: 400 });
  }

  try {
    const { id } = await params;
    if (!isSupabaseConfigured()) {
      const user = await localUpdateAccountStatus(id, body.accountStatus);
      if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });
      return NextResponse.json({ user });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("users")
      .update({ account_status: body.accountStatus })
      .eq("id", id)
      .neq("role", "admin")
      .select("id, email, account_status")
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      return NextResponse.json(
        { error: "User not found, or administrator accounts cannot be disabled." },
        { status: 404 },
      );
    }
    return NextResponse.json({ user: data });
  } catch (err) {
    console.error("[CodePalette] Account status update failed:", err);
    return NextResponse.json({ error: "Could not update account status." }, { status: 500 });
  }
}
