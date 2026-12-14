import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { institutionSettingSchema } from "@/lib/validators";

export async function GET() {
  const setting = await prisma.institutionSetting.findFirst();
  return NextResponse.json(setting || null);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const parsed = institutionSettingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Validation failed", details: parsed.error.flatten() } }, { status: 422 });
  }
  const existing = await prisma.institutionSetting.findFirst();
  const data = parsed.data;
  let result;
  if (existing) {
    result = await prisma.institutionSetting.update({ where: { id: existing.id }, data });
  } else {
    result = await prisma.institutionSetting.create({ data });
  }
  return NextResponse.json(result);
}
