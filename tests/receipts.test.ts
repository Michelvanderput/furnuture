import { describe, expect, it } from "vitest";
import { MAX_FILE_CHARS, MAX_RECEIPTS, receiptName, receiptRoom } from "@/lib/receipts";
import type { Receipt } from "@/lib/types";

const r = (n: number, chars = 1000): Receipt => ({ id: `r${n}`, name: "Bon", kind: "foto", url: "x".repeat(chars), addedAt: n });

describe("receipts", () => {
  it("keeps a few small files", () => {
    expect(receiptRoom([r(1)], 50_000)).toBeNull();
  });
  it("refuses a file that is too big, a seventh file and a total that is too big", () => {
    expect(receiptRoom([], MAX_FILE_CHARS + 1)).toMatch(/te groot/);
    expect(receiptRoom(Array.from({ length: MAX_RECEIPTS }, (_, i) => r(i)), 10)).toMatch(/passen er 6/);
    expect(receiptRoom([r(1, 800_000), r(2, 800_000), r(3, 800_000)], 100_000)).toMatch(/Samen/);
  });
  it("names a camera photo by date and a PDF by its own name", () => {
    const d = new Date("2026-10-12T12:00:00Z");
    expect(receiptName({ name: "image.jpg" }, "foto", d)).toBe("Bon 12 okt 2026");
    expect(receiptName({ name: "Factuur-keuken-0042.pdf" }, "pdf", d)).toBe("Factuur-keuken-0042");
    expect(receiptName({ name: ".pdf" }, "pdf", d)).toBe("Factuur 12 okt 2026");
  });
});
