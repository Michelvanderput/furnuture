import { describe, expect, it } from "vitest";
import { moveItems, patchItems, removeItems } from "@/lib/items";
import type { Item, Project } from "@/lib/types";

const item = (over: Partial<Item>): Item => ({ id: "x", roomId: "r1", title: "Bank", images: [], qty: 1, category: "banken", status: "gekozen", note: "", addedAt: 1, ...over });
const p: Project = {
  listing: null,
  rooms: [],
  items: [item({ id: "a" }), item({ id: "b" }), item({ id: "c", status: "idee" }), item({ id: "d", alternativeOf: "a" })],
};

describe("changing several products at once", () => {
  it("sets status, with the order date when ordering", () => {
    const next = patchItems(["a", "c"], { status: "besteld" })(p);
    expect(next.items.filter((i) => i.status === "besteld").map((i) => i.id)).toEqual(["a", "c"]);
    expect(next.items.find((i) => i.id === "a")!.orderedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(next.items.find((i) => i.id === "b")!.status).toBe("gekozen");
  });
  it("sets the fund of all of them", () => {
    const next = patchItems(["a", "b"], { fund: "bouwdepot" })(p);
    expect(next.items.filter((i) => i.fund === "bouwdepot").map((i) => i.id)).toEqual(["a", "b"]);
  });
  it("moves them, options included", () => {
    const next = moveItems(["a", "b"], "r2")(p);
    expect(next.items.filter((i) => i.roomId === "r2").map((i) => i.id)).toEqual(["a", "b", "d"]);
    expect(next.items.find((i) => i.id === "c")!.roomId).toBe("r1");
  });
  it("removes them; an option of a removed product takes its place", () => {
    const next = removeItems(["a", "c"])(p);
    expect(next.items.map((i) => i.id)).toEqual(["b", "d"]);
    expect(next.items.find((i) => i.id === "d")!.alternativeOf).toBeUndefined();
  });
});
