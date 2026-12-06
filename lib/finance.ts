import { renovationOf, taskCost } from "./renovation";
import { lineCost, mainItems } from "./shopping";
import type { Fund, Project, Task } from "./types";

/** The ways to pay, in the order they are shown. Own money has no fixed amount: it is what the deposits do not cover. */
export const FUNDS: { id: Fund; label: string; short: string }[] = [
  { id: "eigen", label: "Eigen geld", short: "Eigen" },
  { id: "bouwdepot", label: "Bouwdepot", short: "Bouwdepot" },
  { id: "verduurzaming", label: "Verduurzamingsdepot", short: "Verduurzaming" },
];
export const DEPOTS = FUNDS.filter((f) => f.id !== "eigen") as { id: "bouwdepot" | "verduurzaming"; label: string; short: string }[];
export const fundLabel = (f: Fund | undefined) => FUNDS.find((x) => x.id === (f ?? "eigen"))!.label;

/** Kinds of jobs that usually count as sustainability measures (check with the bank). */
export const GREEN_KINDS = ["isolatie", "kozijnen", "installaties"];

export interface FundSummary {
  id: Fund;
  /** What is in the deposit (undefined: not filled in; own money: never). */
  amount?: number;
  /** Everything chosen or planned from it, ordered or not. */
  planned: number;
  /** Part of that already ordered, delivered or done. */
  spent: number;
  /** Planned but not yet spent. */
  open: number;
  /** What is left of the deposit after everything planned (negative: over). */
  left?: number;
  count: number;
}

/** Where money is on its way: an idea, chosen (or a job planned), ordered (or a job under way), in the house (or a job done). */
export type Stage = "idee" | "gekozen" | "besteld" | "binnen";
export const STAGES: Stage[] = ["idee", "gekozen", "besteld", "binnen"];
export interface StageSum {
  value: number;
  count: number;
}
export type Stages = Record<Stage, StageSum>;

/** A job's stage: until it starts it is "chosen" (it is on the list), then ordered, then in the house. */
export const taskStage = (t: Pick<Task, "status">): Stage => (t.status === "klaar" ? "binnen" : t.status === "bezig" ? "besteld" : "gekozen");

export interface Finance {
  funds: Record<Fund, FundSummary>;
  /** Furnishing: chosen, ordered or in the house. */
  items: { planned: number; spent: number; count: number };
  /** Jobs on the list. */
  reno: { planned: number; spent: number; count: number };
  total: { planned: number; spent: number; open: number };
  /** Products still on Idee: not in any total yet. */
  ideas: number;
  /** The money per stage, for furnishing, for jobs and together (ideas are listed but not part of `total`). */
  stages: { items: Stages; reno: Stages; all: Stages };
}

/**
 * The money of the whole house in one pass: what is chosen or planned, what is spent, and
 * which fund pays for it. Products count once they are chosen; jobs count once they are on the list.
 */
export function finance(p: Project): Finance {
  const empty = (id: Fund): FundSummary => ({ id, planned: 0, spent: 0, open: 0, count: 0 });
  const funds: Record<Fund, FundSummary> = { eigen: empty("eigen"), bouwdepot: empty("bouwdepot"), verduurzaming: empty("verduurzaming") };
  const none = (): Stages => ({ idee: { value: 0, count: 0 }, gekozen: { value: 0, count: 0 }, besteld: { value: 0, count: 0 }, binnen: { value: 0, count: 0 } });
  const stages = { items: none(), reno: none(), all: none() };
  const out: Finance = { funds, items: { planned: 0, spent: 0, count: 0 }, reno: { planned: 0, spent: 0, count: 0 }, total: { planned: 0, spent: 0, open: 0 }, ideas: 0, stages };

  const book = (kind: "items" | "reno", fund: Fund | undefined, value: number, stage: Stage) => {
    for (const s of [stages[kind][stage], stages.all[stage]]) (s.value += value), s.count++;
    if (stage === "idee") return;
    const spent = stage === "besteld" || stage === "binnen";
    const f = funds[fund ?? "eigen"];
    f.planned += value;
    f.count++;
    if (spent) f.spent += value;
    out[kind].planned += value;
    out[kind].count++;
    if (spent) out[kind].spent += value;
  };
  for (const i of mainItems(p.items)) book("items", i.fund, lineCost(i).value, i.status);
  out.ideas = stages.items.idee.value;
  for (const t of renovationOf(p).tasks) book("reno", t.fund, taskCost(t).value, taskStage(t));

  for (const f of Object.values(funds)) {
    f.open = f.planned - f.spent;
    if (f.id !== "eigen") {
      f.amount = p.funds?.[f.id];
      f.left = f.amount === undefined ? undefined : f.amount - f.planned;
    }
  }
  out.total = { planned: out.items.planned + out.reno.planned, spent: out.items.spent + out.reno.spent, open: 0 };
  out.total.open = out.total.planned - out.total.spent;
  return out;
}

/** Is any deposit filled in? (Then the choice "paid from" is worth showing.) */
export const hasDepots = (p: Project) => DEPOTS.some((d) => (p.funds?.[d.id] ?? 0) > 0);
