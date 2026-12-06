import { daysBetween } from "./renovation";

/** What the ruler on the dashboard shows: where today sits between key handover and moving day. */
export interface RulerModel {
  /** Both dates known: a ruler with a start and an end. */
  complete: boolean;
  /** Days from key to moving day (at least 1). */
  total: number;
  /** Position of `date` on the ruler, 0..100 (clamped). */
  at: (date: string) => number;
  /** Where today is, 0..100. */
  now: number;
  headline: string;
  sub: string;
  phase: "voor-sleutel" | "onderweg" | "verhuisd" | "open";
}

const days = (n: number) => (n === 1 ? "1 dag" : `${n} dagen`);

/**
 * Words and positions for the ruler. Missing dates still give a sentence, so the
 * dashboard never shows a blank: it says what to fill in.
 */
export function rulerModel(keyDate: string | undefined, moveDate: string | undefined, now: string, fmt: (d: string) => string): RulerModel {
  const total = keyDate && moveDate ? Math.max(1, daysBetween(keyDate, moveDate)) : 1;
  const clamp = (n: number) => Math.max(0, Math.min(100, n));
  const at = (date: string) => (keyDate && moveDate ? clamp((daysBetween(keyDate, date) / total) * 100) : 0);
  const base = { complete: !!(keyDate && moveDate), total, at, now: at(now) };

  if (keyDate && daysBetween(now, keyDate) > 0) {
    const toKey = daysBetween(now, keyDate);
    return {
      ...base,
      phase: "voor-sleutel",
      headline: toKey === 1 ? "Morgen krijg je de sleutel" : `De sleutel is over ${days(toKey)}`,
      sub: moveDate ? `Verhuizen op ${fmt(moveDate)}, ${days(total)} na de sleutel.` : "Vul de verhuisdag in om de tijd tot dan te zien.",
    };
  }
  if (moveDate) {
    const left = daysBetween(now, moveDate);
    if (left < 0)
      return { ...base, phase: "verhuisd", headline: "Je bent verhuisd", sub: `Sinds ${fmt(moveDate)}.` };
    return {
      ...base,
      phase: "onderweg",
      headline: left === 0 ? "Vandaag is de verhuisdag" : left === 1 ? "Morgen is de verhuisdag" : `Nog ${days(left)} tot de verhuizing`,
      sub: keyDate ? `Dag ${Math.min(total, daysBetween(keyDate, now) + 1)} van ${total}, sinds de sleutel op ${fmt(keyDate)}.` : "Vul de sleuteldatum in voor de hele tijdlijn.",
    };
  }
  if (keyDate) return { ...base, phase: "onderweg", headline: `Sleutel sinds ${fmt(keyDate)}`, sub: "Vul de verhuisdag in om de tijd tot dan te zien." };
  return { ...base, phase: "open", headline: "Wanneer krijg je de sleutel?", sub: "Met de sleutel- en verhuisdatum plant furnuture klussen en leveringen tot de verhuizing." };
}

/** Which tick marks fit a ruler of `total` days: every day when short, every week when long. */
export function tickStep(total: number): { day: boolean; weekDays: number } {
  return { day: total <= 90, weekDays: 7 };
}
