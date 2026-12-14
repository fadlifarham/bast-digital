import { NextResponse } from "next/server";
import { refreshEmployees } from "@/lib/google-sheets";

export async function POST() {
  try {
    const employees = await refreshEmployees();
    return NextResponse.json({ employees, stale: false, cachedAt: Date.now() });
  } catch (e: any) {
    return NextResponse.json({ error: { code: "SHEETS_ERROR", message: e.message } }, { status: 500 });
  }
}
