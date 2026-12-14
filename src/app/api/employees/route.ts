import { NextResponse } from "next/server";
import { getEmployeesCached } from "@/lib/google-sheets";

export async function GET() {
  try {
    const { employees, stale, cachedAt } = await getEmployeesCached();
    return NextResponse.json({ employees, stale, cachedAt });
  } catch (e: any) {
    return NextResponse.json({ error: { code: "SHEETS_ERROR", message: e.message } }, { status: 500 });
  }
}
