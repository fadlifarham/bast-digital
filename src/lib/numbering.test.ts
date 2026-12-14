import { describe, it, expect } from "vitest";
import { generateLetterNumber } from "./numbering";
import { terbilang, toRoman, getIndoDayName, getIndoMonthName, formatLetterNumber } from "./numbering-utils";

describe("toRoman", () => {
  it("converts 1-12", () => {
    expect(toRoman(1)).toBe("I");
    expect(toRoman(2)).toBe("II");
    expect(toRoman(12)).toBe("XII");
  });
});

describe("terbilang", () => {
  it("basic", () => {
    expect(terbilang(10)).toBe("sepuluh");
    expect(terbilang(11)).toBe("sebelas");
    expect(terbilang(15)).toBe("lima belas");
    expect(terbilang(100)).toBe("seratus");
    expect(terbilang(2026)).toBe("dua ribu dua puluh enam");
    expect(terbilang(31)).toBe("tiga puluh satu");
  });
});

describe("generateLetterNumber worked example PRD 6.5", () => {
  function d(s: string) { return new Date(s); }
  it("sequential from scratch", () => {
    let letters: any[] = [];
    const r1 = generateLetterNumber(d("2026-01-05"), letters);
    expect(r1.letterNumber).toBe("400.7.5.5/1/PKM-04/I/ASET/2026");
    letters.push({ documentDate: d("2026-01-05"), baseSequence: r1.baseSequence, suffix: r1.suffix });

    const r2 = generateLetterNumber(d("2026-01-20"), letters);
    expect(r2.letterNumber).toBe("400.7.5.5/2/PKM-04/I/ASET/2026");
    letters.push({ documentDate: d("2026-01-20"), baseSequence: r2.baseSequence, suffix: r2.suffix });

    const r3 = generateLetterNumber(d("2026-02-10"), letters);
    expect(r3.letterNumber).toBe("400.7.5.5/3/PKM-04/II/ASET/2026");
    letters.push({ documentDate: d("2026-02-10"), baseSequence: r3.baseSequence, suffix: r3.suffix });

    const r4 = generateLetterNumber(d("2026-02-10"), letters);
    expect(r4.letterNumber).toBe("400.7.5.5/4/PKM-04/II/ASET/2026");
    letters.push({ documentDate: d("2026-02-10"), baseSequence: r4.baseSequence, suffix: r4.suffix });

    const r5 = generateLetterNumber(d("2026-01-15"), letters);
    expect(r5.letterNumber).toBe("400.7.5.5/1.a/PKM-04/I/ASET/2026");
    expect(r5.baseSequence).toBe(1);
    expect(r5.suffix).toBe("a");
    letters.push({ documentDate: d("2026-01-15"), baseSequence: r5.baseSequence, suffix: r5.suffix });

    const r6 = generateLetterNumber(d("2026-01-16"), letters);
    expect(r6.letterNumber).toBe("400.7.5.5/1.b/PKM-04/I/ASET/2026");
    letters.push({ documentDate: d("2026-01-16"), baseSequence: r6.baseSequence, suffix: r6.suffix });

    const r7 = generateLetterNumber(d("2026-03-01"), letters);
    expect(r7.letterNumber).toBe("400.7.5.5/5/PKM-04/III/ASET/2026");
  });
});
