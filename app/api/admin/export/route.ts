import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/adminAuth";
import { localExportActivity } from "@/lib/localAuthDb";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  type DbLoginActivity,
} from "@/lib/supabaseServer";

export const runtime = "nodejs";

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? "");
  // Prevent CSV formula injection in spreadsheet software
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export async function GET(req: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { searchParams } = new URL(req.url);
  const search = (searchParams.get("search") ?? "").replace(/[%_,]/g, "").trim();
  const dateFrom = searchParams.get("dateFrom")?.trim() || "";
  const dateTo = searchParams.get("dateTo")?.trim() || "";
  const loginType = searchParams.get("loginType") || "all";

  let rows: DbLoginActivity[] = [];
  if (!isSupabaseConfigured()) {
    rows = await localExportActivity({ search, dateFrom, dateTo, loginType });
  } else {
    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("login_activity")
      .select("*")
      .order("login_at", { ascending: false })
      .limit(5000);

    if (search) query = query.ilike("email", `%${search}%`);
    if (loginType === "new" || loginType === "returning") {
      query = query.eq("login_type", loginType);
    }
    if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
      query = query.gte("login_at", `${dateFrom}T00:00:00.000Z`);
    }
    if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
      query = query.lte("login_at", `${dateTo}T23:59:59.999Z`);
    }

    const { data, error } = await query.returns<DbLoginActivity[]>();
    if (error) {
      return NextResponse.json(
        { error: "Failed to export login activity." },
        { status: 500 },
      );
    }
    rows = data ?? [];
  }

  const header = [
    "Event ID",
    "User ID",
    "Email",
    "Login Timestamp (UTC)",
    "Login Type",
    "Login Method",
    "Device Type",
    "Browser",
    "Operating System",
    "Location",
    "Status",
  ].join(",");

  const lines = rows.map((row) =>
    [
      row.id,
      row.user_id,
      row.email,
      row.login_at,
      row.login_type,
      row.login_method,
      row.device_type,
      row.browser,
      row.os,
      row.location ?? "Unavailable",
      row.status,
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  const csv = [header, ...lines].join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="codepalette-login-activity.csv"',
      "Cache-Control": "no-store",
    },
  });
}
