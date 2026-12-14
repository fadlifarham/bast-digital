import { renderBastHtml, type PdfData } from "./template";

export async function generatePdfBuffer(data: PdfData): Promise<Buffer> {
  const html = renderBastHtml(data);
  try {
    const puppeteer = await import("puppeteer");
    const browser = await puppeteer.launch({
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
      headless: true,
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "1cm", bottom: "1cm", left: "1cm", right: "1cm" },
    });
    await browser.close();
    return Buffer.from(pdf);
  } catch (e) {
    // Fallback: if puppeteer unavailable (e.g., chromium not installed), throw with context
    throw new Error(`PDF generation failed (puppeteer): ${(e as Error).message}`);
  }
}

export function getPdfHtml(data: PdfData): string {
  return renderBastHtml(data);
}
