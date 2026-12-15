import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { loadPdf } from "@/lib/storage";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const letter = await prisma.letter.findUnique({ where: { id } });
  if (!letter) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Letter not found" } }, { status: 404 });
  if (letter.type !== "GENERATE_PDF") return NextResponse.json({ error: { code: "NOT_FOUND", message: "No PDF for NUMBER_ONLY" } }, { status: 404 });

  const buffer = await loadPdf(id, letter.pdfFileUrl);
  if (buffer) {
    return new NextResponse(new Uint8Array(buffer) as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${letter.letterNumber.replace(/\//g, "-")}.pdf"`,
        "Content-Length": String(buffer.length),
      },
    });
  }
  return NextResponse.json({ error: { code: "NOT_FOUND", message: "PDF file not found" } }, { status: 404 });
}
