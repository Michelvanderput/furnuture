"use client";

import { Scales } from "@phosphor-icons/react";
import { DEPOTS, finance, fundLabel, STAGES, type FundSummary, type Stage, type Stages } from "@/lib/finance";
import { renovationOf } from "@/lib/renovation";
import { euro, suggestSplit } from "@/lib/shopping";
import type { Fund } from "@/lib/types";
import { useApp } from "./app";
import { I } from "./icons";
import { BudgetBar, EuroInput } from "./ui";

/** One deposit: how much is in it, what is spent and planned from it, and what is left. */
function DepotRow({ id, s, onAmount }: { id: "bouwdepot" | "verduurzaming"; s: FundSummary; onAmount: (n: number | undefined) => void }) {
  const over = s.left !== undefined && s.left < 0;
  return (
    <div className={`depot fund-${id}`}>
      <div className="depot-head">
        <strong className="depot-name">
          <i className="fund-dot" /> {fundLabel(id)}
        </strong>
        <label className="depot-amount" aria-label={`Bedrag in het ${fundLabel(id).toLowerCase()}`}>
          <EuroInput value={s.amount} onChange={onAmount} placeholder="Bedrag" />
        </label>
      </div>
      {s.amount !== undefined ? (
        <>
          <BudgetBar totals={{ planned: s.planned, ideas: 0, ideaCount: 0, estimated: 0, spent: s.spent, count: s.count, bought: 0, unpriced: 0, must: 0 }} budget={s.amount} />
          <dl className="split compact">
            <div>
              <dt>Uitgegeven</dt>
              <dd className="num">{euro(s.spent)}</dd>
            </div>
            <div>
              <dt>Gepland erbij</dt>
              <dd className="num">{euro(s.open)}</dd>
            </div>
            <div>
              <dt>{over ? "Te veel" : "Nog over"}</dt>
              <dd className={`num${over ? " bad" : ""}`}>{euro(Math.abs(s.left!))}</dd>
            </div>
          </dl>
        </>
      ) : (
        <p className="tiny muted">
          {s.planned ? `${euro(s.planned)} staat erop. ` : ""}Vul het bedrag in om te zien wat er over is.
        </p>
      )}
    </div>
  );
}

const STAGE_LABEL: Record<Stage, string> = { idee: "Idee", gekozen: "Gekozen", besteld: "Besteld", binnen: "In huis" };
const dash = (n: number) => (n ? euro(n) : "–");

/** Rows furnishing and jobs, columns the four stages of the money: the whole pipeline in one table. */
function StageTable({ items, reno, all }: { items: Stages; reno: Stages; all: Stages }) {
  const row = (label: string, s: Stages, strong?: boolean) => (
    <tr className={strong ? "total" : undefined}>
      <th scope="row">{label}</th>
      {STAGES.map((st) => (
        <td key={st} className={`r num${st === "idee" ? " muted" : ""}`}>
          {dash(s[st].value)}
        </td>
      ))}
    </tr>
  );
  return (
    <div className="stack tight">
      <table className="stagetable">
        <thead>
          <tr>
            <td />
            {STAGES.map((st) => (
              <th key={st} scope="col" className={`r stage-${st}`}>
                {STAGE_LABEL[st]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {row("Inrichting", items)}
          {row("Verbouwing", reno)}
        </tbody>
        <tfoot>{row("Totaal", all, true)}</tfoot>
      </table>
      <p className="tiny muted">Bij klussen: gepland telt als gekozen, bezig als besteld en klaar als in huis. Ideeën tellen niet mee in het totaal.</p>
    </div>
  );
}

/**
 * The money of the house on one card: how much is spent, chosen and still an idea (the pipeline),
 * against the budget, and where it is paid from: the two deposits (with what is left) and your own money.
 */
export function FinanceOverview() {
  const { project, update, toast } = useApp();
  const f = finance(project);
  const reno = renovationOf(project);
  const budget = project.budget;
  const allBudget = (budget ?? 0) + (reno.budget ?? 0);
  const committed = f.total.planned;
  const left = allBudget ? allBudget - committed : undefined;
  const st = f.stages.all;
  const own = f.funds.eigen;
  const sources: { id: Fund; label: string; value: number }[] = [
    { id: "bouwdepot", label: "Bouwdepot", value: f.funds.bouwdepot.planned },
    { id: "verduurzaming", label: "Verduurzamingsdepot", value: f.funds.verduurzaming.planned },
    { id: "eigen", label: "Eigen geld", value: own.planned },
  ];
  const setAmount = (id: "bouwdepot" | "verduurzaming", n: number | undefined) =>
    update((p) => {
      const funds = { ...p.funds, [id]: n };
      return { ...p, funds: funds.bouwdepot === undefined && funds.verduurzaming === undefined ? undefined : funds };
    });
  const everything = committed + st.idee.value;

  return (
    <section className="card finance" aria-label="Financieel overzicht">
      <div className="finance-grid">
        <div className="stack budget-card" style={{ gap: 18 }}>
          <h2>Financieel overzicht</h2>

          <div className="tiles">
            <div className="tile">
              <span className="tile-label">Uitgegeven</span>
              <span className="tile-value num">{euro(f.total.spent)}</span>
              <span className="tile-sub">besteld, bezig of klaar</span>
            </div>
            <div className="tile">
              <span className="tile-label">Gekozen</span>
              <span className="tile-value num">{euro(st.gekozen.value)}</span>
              <span className="tile-sub">nog te bestellen</span>
            </div>
            <div className="tile strong">
              <span className="tile-label">Totaal verwacht</span>
              <span className="tile-value num">{euro(committed)}</span>
              <span className="tile-sub">uitgegeven + gekozen</span>
            </div>
            <div className="tile muted">
              <span className="tile-label">Nog ideeën</span>
              <span className="tile-value num">{euro(st.idee.value)}</span>
              <span className="tile-sub">tellen niet mee</span>
            </div>
          </div>

          {everything > 0 && (
            <div className="stack tight">
              <div className="stagebar" role="img" aria-label={STAGES.map((x) => `${STAGE_LABEL[x]} ${euro(st[x].value)}`).join(", ")}>
                {([...STAGES].reverse() as Stage[]).filter((x) => st[x].value > 0).map((x) => (
                  <span key={x} className={`stage-${x}`} style={{ flexGrow: st[x].value }} />
                ))}
              </div>
              <div className="legend">
                {([...STAGES].reverse() as Stage[]).map((x) => (
                  <span key={x}>
                    <i className={`stage-dot stage-${x}`} />
                    {STAGE_LABEL[x]} {euro(st[x].value)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <StageTable items={f.stages.items} reno={f.stages.reno} all={st} />

          <div className="budgetline">
            {left === undefined ? (
              <p className="small muted">Stel hieronder een budget in om te zien wat er nog over is.</p>
            ) : left >= 0 ? (
              <p className="small">
                Budget <strong className="num">{euro(allBudget)}</strong>: <strong className="num">{euro(left)}</strong> nog te besteden
                {st.idee.value > 0 && (everything <= allBudget ? `. Met alle ideeën erbij blijft er ${euro(allBudget - everything)} over.` : `. Met alle ideeën erbij zit je ${euro(everything - allBudget)} boven je budget.`)}
              </p>
            ) : (
              <p className="small error strong">
                {euro(-left)} boven je budget van {euro(allBudget)}.
              </p>
            )}
          </div>

          <label className="field">
            Budget voor de inrichting
            <EuroInput value={budget} onChange={(b) => update((p) => ({ ...p, budget: b }))} placeholder="bijv. 15000" />
            <span className="hint">Het budget voor de verbouwing stel je in bij Verbouwing.</span>
          </label>
          {budget && project.rooms.length > 0 && (
            <button
              className="soft"
              onClick={() => {
                if (project.rooms.some((r) => r.budget) && !confirm("Het budget per kamer opnieuw verdelen? Wat je per kamer had ingesteld, wordt overschreven.")) return;
                const split = suggestSplit(budget, project.rooms);
                const before = project;
                update((p) => ({ ...p, rooms: p.rooms.map((r) => ({ ...r, budget: split[r.id] })) }));
                toast("Budget verdeeld over de kamers", () => update(() => before));
              }}
            >
              <I icon={Scales} /> Verdeel over de kamers
            </button>
          )}
        </div>

        <div className="stack funding" style={{ gap: 16 }}>
          <div className="stack tight">
            <h2>Waar komt het geld vandaan</h2>
            <p className="small muted">Kies bij elk product en elke klus of het van een depot afgaat. De rest is eigen geld.</p>
          </div>

          {committed > 0 && (
            <div className="stack tight">
              <div className="sourcebar" role="img" aria-label={sources.map((s) => `${s.label} ${euro(s.value)}`).join(", ")}>
                {sources.filter((s) => s.value > 0).map((s) => (
                  <span key={s.id} className={`fund-${s.id}`} style={{ flexGrow: s.value }} />
                ))}
              </div>
              <div className="legend">
                {sources.map((s) => (
                  <span key={s.id} className={`fund-${s.id}`}>
                    <i className="fund-dot" />
                    {s.label} {euro(s.value)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {DEPOTS.map((d) => (
            <DepotRow key={d.id} id={d.id} s={f.funds[d.id]} onAmount={(n) => setAmount(d.id, n)} />
          ))}

          <div className="depot fund-eigen">
            <strong className="depot-name">
              <i className="fund-dot" /> Eigen geld in de woning
            </strong>
            <span className="money-big num">{euro(own.spent)}</span>
            <span className="small muted">al uitgegeven, uit eigen zak</span>
            <dl className="split compact">
              <div>
                <dt>Nog te betalen</dt>
                <dd className="num">{euro(own.open)}</dd>
              </div>
              <div>
                <dt>Totaal als alles doorgaat</dt>
                <dd className="num">{euro(own.planned)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
