import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const letter = await prisma.letter.findUnique({ where: { id }, include: { items: { orderBy: { lineNo: "asc" } } } });
  if (!letter) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Letter not found" } }, { status: 404 });
  return NextResponse.json(letter);
}
