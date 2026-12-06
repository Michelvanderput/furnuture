import { afterEach, describe, expect, it, vi } from "vitest";
import { applyChanges } from "@/lib/db/supabase";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("saving the deposits before the database has the column", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("retries the house without `funds` so everything else still saves", async () => {
    process.env.SUPABASE_URL = "https://db.example";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";
    const bodies: Record<string, unknown>[] = [];
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body ?? "{}")));
      return bodies.length === 1 ? json(400, { code: "PGRST204", message: "Could not find the 'funds' column of 'houses' in the schema cache" }) : json(200, [{ updated_at: "2026-12-01T10:00:00Z" }]);
    });
    vi.stubGlobal("fetch", fetchMock);
    const version = await applyChanges("0b1d5f2e-1a2b-4c3d-8e9f-a1b2c3d4e5f6", { house: { name: "Test", budget: 100, funds: { bouwdepot: 5000 } }, upserts: [], deletes: [] });
    expect(version).toBe("2026-12-01T10:00:00Z");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(bodies[0]).toHaveProperty("funds");
    expect(bodies[1]).not.toHaveProperty("funds");
    expect(bodies[1]).toMatchObject({ name: "Test", budget: 100 });
  });

  it("does not hide other errors", async () => {
    process.env.SUPABASE_URL = "https://db.example";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";
    vi.stubGlobal("fetch", vi.fn(async () => json(400, { code: "22P02", message: "invalid input syntax for type numeric" })));
    await expect(applyChanges("0b1d5f2e-1a2b-4c3d-8e9f-a1b2c3d4e5f6", { house: { name: "Test", funds: { bouwdepot: 1 } }, upserts: [], deletes: [] })).rejects.toThrow(/numeric/);
  });
});
