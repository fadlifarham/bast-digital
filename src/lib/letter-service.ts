import prisma from "./db";
import { generateLetterNumber } from "./numbering";
import type { CreateLetterInput } from "./validators";
import { generatePdfBuffer } from "./pdf/generator";
import { savePdf } from "./storage";

export async function createLetter(input: CreateLetterInput) {
  const raw = new Date(input.documentDate);
  // Normalize to local date at noon to avoid WITA offset issues with MySQL DATE
  const documentDate = new Date(raw.getFullYear(), raw.getMonth(), raw.getDate(), 12, 0, 0, 0);
  const year = documentDate.getFullYear();

  // Transaction with locking: use serializable via explicit lock
  // For MySQL InnoDB we do SELECT ... FOR UPDATE inside transaction
  return prisma.$transaction(async (tx) => {
    // Lock by selecting existing letters for that year FOR UPDATE
    // Prisma doesn't expose FOR UPDATE directly, use raw query
    await tx.$queryRaw`SELECT id FROM Letter WHERE year = ${year} FOR UPDATE`;

    const existing = await tx.letter.findMany({
      where: { year },
      select: { documentDate: true, baseSequence: true, suffix: true },
    });
    const lites = existing.map((e) => ({
      documentDate: new Date(e.documentDate),
      baseSequence: e.baseSequence,
      suffix: e.suffix,
    }));

    const { baseSequence, suffix, letterNumber } = generateLetterNumber(documentDate, lites);

    // Fetch institution settings for PDF generation
    const settings = await tx.institutionSetting.findFirst();
    if (input.type === "GENERATE_PDF" && !settings) {
      throw new Error("Institution settings not configured");
    }

    const baseData = {
      type: input.type,
      documentDate,
      letterNumber,
      baseSequence,
      suffix,
      year,
    } as const;

    if (input.type === "NUMBER_ONLY") {
      const letter = await tx.letter.create({
        data: {
          ...baseData,
          purpose: input.purpose,
          category: null,
          employeeName: null,
          employeeNip: null,
          employeeRankGroup: null,
          unit: null,
        },
      });
      return letter;
    }

    // GENERATE_PDF
    const pdfData = {
      letterNumber,
      unit: input.unit,
      documentDate,
      party1Name: settings!.party1Name,
      party1Nip: settings!.party1Nip,
      party1RankGroup: settings!.party1RankGroup,
      employeeName: input.employeeName,
      employeeNip: input.employeeNip,
      employeeRankGroup: input.employeeRankGroup,
      headName: settings!.headName,
      headNip: settings!.headNip,
      category: input.category,
      items: input.items.map((it, idx) => ({ ...it, lineNo: idx + 1 })),
    };

    // Generate PDF before persisting file url? We need id first, so create letter then generate
    const letter = await tx.letter.create({
      data: {
        ...baseData,
        purpose: (input as any).purpose ?? null,
        category: input.category,
        employeeName: input.employeeName,
        employeeNip: input.employeeNip,
        employeeRankGroup: input.employeeRankGroup,
        unit: input.unit,
        items: {
          create: input.items.map((it, idx) => ({
            lineNo: idx + 1,
            productName: it.productName,
            procurementYear: it.procurementYear,
            quantity: it.quantity,
            unit: it.unit,
            fundingSource: it.fundingSource,
            remarks: it.remarks ?? null,
          })),
        },
      },
      include: { items: true },
    });

    // Generate PDF buffer (may throw)
    const buffer = await generatePdfBuffer({
      ...pdfData,
      items: letter.items.map((it) => ({
        productName: it.productName,
        procurementYear: it.procurementYear,
        quantity: Number(it.quantity),
        unit: it.unit,
        fundingSource: it.fundingSource,
        remarks: it.remarks,
      })),
    });

    savePdf(letter.id, buffer);
    const pdfFileUrl = `/api/letters/${letter.id}/pdf`;
    const updated = await tx.letter.update({
      where: { id: letter.id },
      data: { pdfFileUrl },
      include: { items: true },
    });
    return updated;
  });
}
