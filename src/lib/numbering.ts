import { formatLetterNumber } from "./numbering-utils";

export type LetterLite = {
  documentDate: Date;
  baseSequence: number;
  suffix: string | null;
};

export function getNextSuffix(existingCount: number): string {
  // 0 -> a, 25 -> z, 26 -> aa, 27 -> ab ...
  let n = existingCount;
  let suffix = "";
  do {
    suffix = String.fromCharCode(97 + (n % 26)) + suffix;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return suffix;
}

export function generateLetterNumber(
  documentDate: Date,
  existingLetters: LetterLite[]
): { baseSequence: number; suffix: string | null; letterNumber: string } {
  const year = documentDate.getFullYear();
  // Normalize dates to midnight for comparison (letters stored as DATE)
  const target = new Date(documentDate);
  target.setHours(0, 0, 0, 0);

  if (existingLetters.length === 0) {
    const baseSequence = 1;
    const suffix = null;
    const letterNumber = formatLetterNumber(baseSequence, suffix, target);
    return { baseSequence, suffix, letterNumber };
  }

  // Find latest documentDate
  let latest = existingLetters[0].documentDate;
  for (const l of existingLetters) {
    if (l.documentDate > latest) latest = l.documentDate;
  }
  const latestNorm = new Date(latest);
  latestNorm.setHours(0, 0, 0, 0);

  if (target >= latestNorm) {
    // Forward creation
    let maxBase = 0;
    for (const l of existingLetters) {
      if (l.baseSequence > maxBase) maxBase = l.baseSequence;
    }
    const baseSequence = maxBase + 1;
    const suffix = null;
    const letterNumber = formatLetterNumber(baseSequence, suffix, target);
    return { baseSequence, suffix, letterNumber };
  }

  // Backdated insertion
  // Check exact same date
  const sameDate = existingLetters.filter((l) => {
    const d = new Date(l.documentDate);
    d.setHours(0, 0, 0, 0);
    return d.getTime() === target.getTime();
  });

  let baseSequence: number;
  if (sameDate.length > 0) {
    // if multiple on same date, use smallest base (first issued) to keep suffix under original base
    baseSequence = Math.min(...sameDate.map((s) => s.baseSequence));
  } else {
    // More robust: find max date < target, tie-break by max baseSequence on that date
    let maxDate = new Date(0);
    let priorBase = 0;
    let found = false;
    for (const l of existingLetters) {
      const d = new Date(l.documentDate);
      d.setHours(0, 0, 0, 0);
      if (d < target && (d > maxDate || (d.getTime() === maxDate.getTime() && l.baseSequence > priorBase))) {
        if (d > maxDate) {
          maxDate = d;
          priorBase = l.baseSequence;
        } else {
          // same date, keep max base
          if (l.baseSequence > priorBase) priorBase = l.baseSequence;
        }
        found = true;
      }
    }
    if (!found) {
      // Before first letter: fallback per PRD §6.7
      // If base 1 already exists, use suffix on base 1; else plain 1
      const hasBase1 = existingLetters.some((l) => l.baseSequence === 1);
      if (hasBase1) {
        baseSequence = 1;
      } else {
        // Check max base then +1? But logically if before first, should be 1
        // Use 1
        baseSequence = 1;
      }
      // We'll handle suffix generation below
    } else {
      baseSequence = priorBase;
    }
  }

  // Count siblings with same base and suffix not null
  const siblings = existingLetters.filter(
    (l) => l.baseSequence === baseSequence && l.suffix !== null
  );
  const suffix = getNextSuffix(siblings.length);
  const letterNumber = formatLetterNumber(baseSequence, suffix, target);
  return { baseSequence, suffix, letterNumber };
}
