const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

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

let pdfFilename = "";

try {
  const idResult = execSync(
    `mysql -u root -ptoor bast_digital -N -e "SELECT id FROM Letter WHERE letterNumber = '${letterNumber}'"`,
    { encoding: "utf8" },
  ).trim();

  if (!idResult) {
    console.error(`Tidak ditemukan record surat dengan nomor ${letterNumber}`);
    process.exit(1);
  }

  execSync(
    `mysql -u root -ptoor bast_digital -e "DELETE FROM Letter WHERE letterNumber = '${letterNumber}'"`,
    {
      stdio: "inherit",
    },
  );

  pdfFilename = `${idResult}.pdf`;
  const pdfPath = path.join(process.cwd(), "storage", "pdfs", pdfFilename);

  if (fs.existsSync(pdfPath)) {
    fs.unlinkSync(pdfPath);
    console.log(`File PDF ${pdfFilename} telah dihapus.`);
  }

  console.log(`Surat dengan nomor ${letterNumber} telah dihapus.`);
} catch (error) {
  console.error("Gagal menghapus surat:", error.message);
  process.exit(1);
}
