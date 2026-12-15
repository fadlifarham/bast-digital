import fs from "fs";
import path from "path";
import { put } from "@vercel/blob";

export function isBlobStorageEnabled(): boolean {
  if (process.env.PDF_STORAGE_DRIVER === "blob") return true;
  if (process.env.PDF_STORAGE_DRIVER === "local") return false;
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN &&
      (process.env.VERCEL || process.env.NODE_ENV === "production"),
  );
}

export function getStorageDir(): string {
  const dir = process.env.PDF_STORAGE_PATH || "./storage/pdfs";
  return path.resolve(process.cwd(), dir);
}

export function ensureStorageDir(): void {
  const dir = getStorageDir();
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function getPdfPath(id: string): string {
  return path.join(getStorageDir(), `${id}.pdf`);
}

export async function savePdf(id: string, buffer: Buffer): Promise<string> {
  if (isBlobStorageEnabled()) {
    const { url } = await put(`pdfs/${id}.pdf`, buffer, {
      access: "public",
      addRandomSuffix: false,
      contentType: "application/pdf",
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return url;
  }
  ensureStorageDir();
  const filePath = getPdfPath(id);
  fs.writeFileSync(filePath, buffer);
  return `/api/letters/${id}/pdf`;
}

export function pdfExists(id: string): boolean {
  return fs.existsSync(getPdfPath(id));
}

export function readPdf(id: string): Buffer {
  return fs.readFileSync(getPdfPath(id));
}

export async function loadPdf(id: string, url?: string | null): Promise<Buffer | null> {
  if (url && /^https?:\/\//.test(url)) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  }
  if (pdfExists(id)) return readPdf(id);
  return null;
}
