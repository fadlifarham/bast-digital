import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { createLetterSchema } from "@/lib/validators";
import { createLetter } from "@/lib/letter-service";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search")?.toLowerCase();
  const year = searchParams.get("year");
  const category = searchParams.get("category");
  const type = searchParams.get("type");
  const status = searchParams.get("status");
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") || "20", 10)));

  const where: any = {};
  if (year) where.year = parseInt(year, 10);
  if (category) where.category = category;
  if (type) where.type = type;
  if (status) where.status = status;
  if (dateFrom || dateTo) {
    where.documentDate = {};
    if (dateFrom) where.documentDate.gte = new Date(dateFrom);
    if (dateTo) where.documentDate.lte = new Date(dateTo);
  }
  if (search) {
    where.OR = [
      { letterNumber: { contains: search, mode: "insensitive" } },
      { employeeName: { contains: search, mode: "insensitive" } },
      { unit: { contains: search, mode: "insensitive" } },
      { purpose: { contains: search, mode: "insensitive" } },
      { items: { some: { productName: { contains: search, mode: "insensitive" } } } },
    ];
  }

  const [totalItems, data] = await Promise.all([
    prisma.letter.count({ where }),
    prisma.letter.findMany({
      where,
      include: { items: true },
      orderBy: [{ documentDate: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const totalPages = Math.ceil(totalItems / pageSize);
  return NextResponse.json({ data, pagination: { page, pageSize, totalItems, totalPages } });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createLetterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Validation failed", details: parsed.error.flatten() } }, { status: 422 });
    }
    const letter = await createLetter(parsed.data as any);
    return NextResponse.json(letter, { status: 201 });
  } catch (e: any) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: { code: "CONFLICT", message: "Duplicate letter number, please retry" } }, { status: 409 });
    }
    console.error(e);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: e.message || "Internal error" } }, { status: 500 });
  }
}
