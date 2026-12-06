import { describe, expect, it } from "vitest";
import { rulerModel, tickStep } from "@/lib/ruler";

const fmt = (d: string) => d;

describe("ruler", () => {
  it("counts down to moving day and places today between the two dates", () => {
    const m = rulerModel("2026-10-01", "2026-11-01", "2026-10-16", fmt);
    expect(m.phase).toBe("onderweg");
    expect(m.headline).toBe("Nog 16 dagen tot de verhuizing");
    expect(m.sub).toContain("Dag 16 van 31");
    expect(Math.round(m.now)).toBe(48);
    expect(m.at("2026-10-01")).toBe(0);
    expect(m.at("2026-11-01")).toBe(100);
  });
  it("speaks of the key before it is handed over, and keeps today at the start", () => {
    const m = rulerModel("2026-10-10", "2026-11-10", "2026-10-05", fmt);
    expect(m.phase).toBe("voor-sleutel");
    expect(m.headline).toBe("De sleutel is over 5 dagen");
    expect(m.now).toBe(0);
    expect(rulerModel("2026-10-10", undefined, "2026-10-09", fmt).headline).toBe("Morgen krijg je de sleutel");
  });
  it("handles moving day itself, tomorrow and afterwards", () => {
    expect(rulerModel("2026-10-01", "2026-11-01", "2026-11-01", fmt).headline).toBe("Vandaag is de verhuisdag");
    expect(rulerModel("2026-10-01", "2026-11-01", "2026-10-31", fmt).headline).toBe("Morgen is de verhuisdag");
    const after = rulerModel("2026-10-01", "2026-11-01", "2026-11-05", fmt);
    expect(after.phase).toBe("verhuisd");
    expect(after.now).toBe(100);
  });
  it("never leaves the page blank when dates are missing", () => {
    const none = rulerModel(undefined, undefined, "2026-10-01", fmt);
    expect(none.phase).toBe("open");
    expect(none.complete).toBe(false);
    expect(rulerModel(undefined, "2026-11-01", "2026-10-01", fmt).headline).toBe("Nog 31 dagen tot de verhuizing");
  });
  it("draws a tick per day on short rulers only", () => {
    expect(tickStep(40).day).toBe(true);
    expect(tickStep(200).day).toBe(false);
  });
});
