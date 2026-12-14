export function toRoman(month: number): string {
  const map: Record<number, string> = {
    1: "I",
    2: "II",
    3: "III",
    4: "IV",
    5: "V",
    6: "VI",
    7: "VII",
    8: "VIII",
    9: "IX",
    10: "X",
    11: "XI",
    12: "XII",
  };
  return map[month] ?? "";
}

const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function getIndoDayName(date: Date): string {
  return DAY_NAMES[date.getDay()];
}

export function getIndoMonthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? "";
}

// Terbilang for numbers 0-9999 (covers day 1-31 and year 1000-9999)
const UNITS = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"];

function terbilangUnder1000(n: number): string {
  if (n === 0) return "";
  if (n < 12) {
    const special: Record<number, string> = {
      10: "sepuluh",
      11: "sebelas",
    };
    if (n === 10 || n === 11) return special[n];
    if (n < 10) return UNITS[n];
    // handled below 20
    return "";
  }
  if (n < 20) {
    return UNITS[n - 10] + " belas";
  }
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const rem = n % 10;
    const base = UNITS[tens] + " puluh";
    return rem === 0 ? base : `${base} ${UNITS[rem]}`;
  }
  if (n < 200) {
    const rem = n - 100;
    if (rem === 0) return "seratus";
    return `seratus ${terbilangUnder1000(rem)}`;
  }
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  const base = UNITS[hundreds] + " ratus";
  return rem === 0 ? base : `${base} ${terbilangUnder1000(rem)}`;
}

export function terbilang(n: number): string {
  if (n === 0) return "nol";
  if (n < 0) return `minus ${terbilang(-n)}`;
  if (n < 1000) return terbilangUnder1000(n).trim();
  if (n < 2000) {
    const rem = n - 1000;
    if (rem === 0) return "seribu";
    return `seribu ${terbilangUnder1000(rem)}`.trim();
  }
  if (n < 1000000) {
    const thousands = Math.floor(n / 1000);
    const rem = n % 1000;
    const th = `${terbilangUnder1000(thousands)} ribu`;
    if (rem === 0) return th.trim();
    return `${th} ${terbilangUnder1000(rem)}`.trim();
  }
  // for completeness, millions
  const millions = Math.floor(n / 1000000);
  const rem = n % 1000000;
  const mil = `${terbilangUnder1000(millions)} juta`;
  if (rem === 0) return mil.trim();
  if (rem < 1000) return `${mil} ${terbilangUnder1000(rem)}`.trim();
  // rem >=1000
  const thousands = Math.floor(rem / 1000);
  const r2 = rem % 1000;
  let mid = `${terbilangUnder1000(thousands)} ribu`;
  if (r2 !== 0) mid += ` ${terbilangUnder1000(r2)}`;
  return `${mil} ${mid}`.trim();
}

export function formatLetterNumber(
  base: number,
  suffix: string | null,
  date: Date
): string {
  const seq = suffix ? `${base}.${suffix}` : `${base}`;
  const roman = toRoman(date.getMonth() + 1);
  const year = date.getFullYear();
  return `400.7.5.5/${seq}/PKM-04/${roman}/ASET/${year}`;
}
