import { z } from "zod";

export const letterItemSchema = z.object({
  productName: z.string().min(1, "Nama barang wajib diisi"),
  procurementYear: z.number().int().min(1900).max(2100),
  quantity: z.number().positive("Jumlah harus > 0"),
  unit: z.string().min(1, "Satuan wajib diisi"),
  fundingSource: z.string().min(1, "Sumber dana wajib diisi"),
  remarks: z.string().optional().nullable(),
});

const dateSchema = z.preprocess((val) => {
  if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const [y, m, d] = val.split("-").map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0); // noon local to avoid TZ shift
  }
  if (val instanceof Date) return val;
  if (typeof val === "string") return new Date(val);
  return val;
}, z.date());

export const createNumberOnlySchema = z.object({
  type: z.literal("NUMBER_ONLY"),
  documentDate: dateSchema,
  purpose: z.string().min(3, "Keperluan minimal 3 karakter").max(500, "Maksimal 500 karakter"),
});

export const createGeneratePdfSchema = z.object({
  type: z.literal("GENERATE_PDF"),
  documentDate: dateSchema,
  unit: z.string().min(1, "Unit wajib diisi"),
  employeeNip: z.string().min(1),
  employeeName: z.string().min(1),
  employeeRankGroup: z.string().nullable().optional(),
  category: z.enum(["ALKES", "OBAT"]),
  items: z.array(letterItemSchema).min(1, "Minimal satu barang"),
  purpose: z.string().max(500, "Maksimal 500 karakter").optional().nullable(),
});

export const createLetterSchema = z.discriminatedUnion("type", [
  createGeneratePdfSchema,
  createNumberOnlySchema,
]);

export const institutionSettingSchema = z.object({
  party1Name: z.string().min(1),
  party1Nip: z.string().min(1),
  party1RankGroup: z.string().min(1),
  headName: z.string().min(1),
  headNip: z.string().min(1),
});

export type CreateLetterInput = z.infer<typeof createLetterSchema>;
