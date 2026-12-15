async function main() {
  const path = await import("node:path");
  const args = process.argv.slice(2);
  let letterNumber = "";

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--letterNumber" && i + 1 < args.length) {
      letterNumber = args[i + 1];
      break;
    }
  }

  if (!letterNumber) {
    console.error(
      "Usage: pnpm delete-letter --letterNumber 400.7.5.5/37/PKM-04/XII/ASET/2026",
    );
    process.exit(1);
  }

  if (typeof process.loadEnvFile === "function") {
    for (const file of [".env", ".env.local"]) {
      try {
        process.loadEnvFile(path.resolve(process.cwd(), file));
      } catch {
        // ignore missing env files
      }
    }
  }

  const fs = await import("node:fs");
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();

  try {
    const letter = await prisma.letter.findFirst({ where: { letterNumber } });

    if (!letter) {
      console.error(`Tidak ditemukan record surat dengan nomor ${letterNumber}`);
      process.exit(1);
    }

    await prisma.letter.delete({ where: { id: letter.id } });

    if (letter.pdfFileUrl && /^https?:\/\//.test(letter.pdfFileUrl)) {
      try {
        const { del } = await import("@vercel/blob");
        await del(letter.pdfFileUrl);
        console.log(`File PDF ${letter.id}.pdf di Vercel Blob telah dihapus.`);
      } catch (error) {
        console.warn("Gagal menghapus PDF dari Vercel Blob:", error.message);
      }
    } else {
      const dir = process.env.PDF_STORAGE_PATH || "./storage/pdfs";
      const pdfFilename = `${letter.id}.pdf`;
      const pdfPath = path.join(process.cwd(), dir, pdfFilename);

      if (fs.existsSync(pdfPath)) {
        fs.unlinkSync(pdfPath);
        console.log(`File PDF ${pdfFilename} telah dihapus.`);
      }
    }

    console.log(`Surat dengan nomor ${letterNumber} telah dihapus.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Gagal menghapus surat:", error.message);
  process.exit(1);
});
