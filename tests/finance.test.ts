import { describe, expect, it } from "vitest";
import { finance, hasDepots } from "@/lib/finance";
import type { Item, Project, Task } from "@/lib/types";

const item = (over: Partial<Item>): Item => ({ id: "i", roomId: "r1", title: "Bank", images: [], qty: 1, category: "banken", status: "gekozen", note: "", addedAt: 1, ...over });
const task = (over: Partial<Task>): Task => ({ id: "t", title: "Vloer", kind: "vloeren", roomIds: [], who: "vakman", status: "gepland", quotes: [], beforeMove: true, note: "", addedAt: 1, ...over });
const project = (items: Item[], tasks: Task[], funds?: Project["funds"]): Project => ({ listing: null, rooms: [], items, renovation: { tasks }, funds });

describe("finance", () => {
  const p = project(
    [
      item({ id: "a", price: 1000, fund: "bouwdepot", status: "besteld" }),
      item({ id: "b", price: 200, qty: 2, fund: "bouwdepot" }),
      item({ id: "c", price: 300 }),
      item({ id: "d", price: 999, status: "idee", fund: "bouwdepot" }),
      item({ id: "e", price: 50, alternativeOf: "a", fund: "bouwdepot" }),
    ],
    [
      task({ id: "x", estimate: 5000, fund: "bouwdepot", status: "klaar" }),
      task({ id: "y", estimate: 3000, fund: "verduurzaming", kind: "isolatie" }),
      task({ id: "z", estimate: 700 }),
    ],
    { bouwdepot: 10_000, verduurzaming: 2_000 },
  );
  const f = finance(p);

  it("books chosen products and every job to the fund that pays", () => {
    expect(f.funds.bouwdepot).toMatchObject({ planned: 6400, spent: 6000, open: 400, amount: 10_000, left: 3600, count: 3 });
    expect(f.funds.verduurzaming).toMatchObject({ planned: 3000, spent: 0, open: 3000, left: -1000 });
    expect(f.funds.eigen).toMatchObject({ planned: 1000, spent: 0, open: 1000, count: 2 });
    expect(f.funds.eigen.amount).toBeUndefined();
  });
  it("keeps ideas and alternatives out of every total", () => {
    expect(f.ideas).toBe(999);
    expect(f.total).toEqual({ planned: 10_400, spent: 6000, open: 4400 });
    expect(f.items.planned + f.reno.planned).toBe(f.total.planned);
  });
  it("adds up: the funds together are the total", () => {
    const sum = (k: "planned" | "spent") => f.funds.eigen[k] + f.funds.bouwdepot[k] + f.funds.verduurzaming[k];
    expect(sum("planned")).toBe(f.total.planned);
    expect(sum("spent")).toBe(f.total.spent);
  });
  it("lays the money out per stage: ideas apart, jobs mapped to chosen, ordered and in the house", () => {
    expect(f.stages.items.idee).toEqual({ value: 999, count: 1 });
    expect(f.stages.items.gekozen).toEqual({ value: 700, count: 2 });
    expect(f.stages.items.besteld).toEqual({ value: 1000, count: 1 });
    expect(f.stages.reno.gekozen).toEqual({ value: 3700, count: 2 });
    expect(f.stages.reno.binnen).toEqual({ value: 5000, count: 1 });
    const under = finance(project([], [task({ estimate: 800, status: "bezig" })]));
    expect(under.stages.reno.besteld.value).toBe(800);
    expect(under.total.spent).toBe(800);
    const sum = (s: "gekozen" | "besteld" | "binnen") => f.stages.all[s].value;
    expect(sum("gekozen") + sum("besteld") + sum("binnen")).toBe(f.total.planned);
  });
  it("has no left-over until a deposit is filled in", () => {
    const none = finance(project([item({ price: 100, fund: "bouwdepot" })], []));
    expect(none.funds.bouwdepot.left).toBeUndefined();
    expect(hasDepots(p)).toBe(true);
    expect(hasDepots(project([], []))).toBe(false);
    expect(hasDepots(project([], [], { bouwdepot: 0 }))).toBe(false);
  });
});
