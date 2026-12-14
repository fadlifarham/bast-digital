import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function PATCH(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const letter = await prisma.letter.findUnique({ where: { id } });
  if (!letter) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Not found" } }, { status: 404 });
  if (letter.status === "VOID") return NextResponse.json(letter);
  const updated = await prisma.letter.update({ where: { id }, data: { status: "VOID" }, include: { items: true } });
  return NextResponse.json(updated);
}
