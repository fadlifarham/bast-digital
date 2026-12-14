import fs from "fs";
import path from "path";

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

export function savePdf(id: string, buffer: Buffer): string {
  ensureStorageDir();
  const filePath = getPdfPath(id);
  fs.writeFileSync(filePath, buffer);
  return filePath;
}

export function pdfExists(id: string): boolean {
  return fs.existsSync(getPdfPath(id));
}

export function readPdf(id: string): Buffer {
  return fs.readFileSync(getPdfPath(id));
}
