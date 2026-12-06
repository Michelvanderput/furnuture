import { newId } from "./rooms";
import type { Receipt } from "./types";

/** Receipts live in the database row of their item or job, so they stay small. */
export const MAX_RECEIPTS = 6;
export const MAX_FILE_CHARS = 900_000;
export const MAX_TOTAL_CHARS = 2_400_000;

export class ReceiptError extends Error {}

/** Why one more file of `chars` characters cannot be kept next to `list`, or null when it fits. */
export function receiptRoom(list: Receipt[], chars: number): string | null {
  if (list.length >= MAX_RECEIPTS) return `Er passen er ${MAX_RECEIPTS} per product of klus. Verwijder er eerst één.`;
  if (chars > MAX_FILE_CHARS) return "Dit bestand is te groot. Maak er een foto van, of gebruik een kleiner PDF-bestand (max. ± 650 kB).";
  if (list.reduce((n, r) => n + r.url.length, 0) + chars > MAX_TOTAL_CHARS) return "Samen zijn de bestanden te groot. Verwijder er eerst één.";
  return null;
}

const dateName = (d: Date) => d.toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" });

/** A readable name: the file's own when it has one, else "Bon 12 okt 2026" (camera photos are all called image.jpg). */
export function receiptName(file: { name: string }, kind: Receipt["kind"], now = new Date()): string {
  const own = file.name.replace(/\.[a-z0-9]{2,4}$/i, "").trim();
  if (kind === "pdf" && own) return own.slice(0, 60);
  return `${kind === "pdf" ? "Factuur" : "Bon"} ${dateName(now)}`;
}

const read = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new ReceiptError("Het bestand kon niet worden gelezen."));
    r.readAsDataURL(file);
  });

/** A photo, shrunk step by step until it is small enough (a legible receipt needs more pixels than a product photo). */
async function shrink(file: File): Promise<string> {
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new ReceiptError("Deze foto kon niet worden geopend."));
      el.src = src;
    });
    for (const [side, quality] of [[1800, 0.8], [1500, 0.75], [1200, 0.7], [1000, 0.65]] as const) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL("image/jpeg", quality);
      if (url.length <= MAX_FILE_CHARS * 0.8) return url;
    }
    throw new ReceiptError("Deze foto is te groot om te bewaren.");
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** A chosen file as a receipt to keep, or a ReceiptError saying why not. */
export async function readReceipt(file: File, current: Receipt[]): Promise<Receipt> {
  const pdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (!pdf && !file.type.startsWith("image/")) throw new ReceiptError("Kies een foto of een PDF-bestand.");
  const early = receiptRoom(current, pdf ? Math.ceil(file.size * 1.37) : 0);
  if (early) throw new ReceiptError(early);
  const url = pdf ? await read(file) : await shrink(file);
  const late = receiptRoom(current, url.length);
  if (late) throw new ReceiptError(late);
  const kind = pdf ? "pdf" : "foto";
  return { id: newId(), name: receiptName(file, kind), kind, url, addedAt: Date.now() };
}
