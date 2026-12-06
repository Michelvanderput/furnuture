"use client";

import { Scales } from "@phosphor-icons/react";
import { DEPOTS, finance, fundLabel, type FundSummary } from "@/lib/finance";
import { renovationOf, renoTotals } from "@/lib/renovation";
import { euro, suggestSplit, totals } from "@/lib/shopping";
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

/**
 * The money of the house on one card: what has been chosen against the budget, and where it
 * is paid from: the two deposits (with what is left) and your own money.
 */
export function FinanceOverview() {
  const { project, update, toast } = useApp();
  const f = finance(project);
  const t = totals(project.items);
  const reno = renovationOf(project);
  const rt = renoTotals(reno.tasks);
  const budget = project.budget;
  const allBudget = (budget ?? 0) + (reno.budget ?? 0);
  const committed = f.total.planned;
  const left = allBudget ? allBudget - committed : undefined;
  const combined = { ...t, planned: committed, estimated: t.estimated + rt.estimated, spent: f.total.spent };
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

  return (
    <section className="card finance" aria-label="Financieel overzicht">
      <div className="finance-grid">
        <div className="stack budget-card" style={{ gap: 16 }}>
          <h2>Geld</h2>
          <div className="stack tight">
            <span className="money-big num">{euro(committed)}</span>
            <span className={`small ${left !== undefined && left < 0 ? "error strong" : "muted"}`}>
              {left === undefined ? "gekozen, besteld en geklust. Stel een budget in om te zien wat er nog over is." : left >= 0 ? `van ${euro(allBudget)} budget · nog ${euro(left)} te besteden` : `${euro(-left)} boven je budget van ${euro(allBudget)}`}
            </span>
          </div>
          <BudgetBar totals={combined} budget={allBudget || undefined} />
          <div className="legend">
            <span>
              <i style={{ background: "var(--ok)" }} />
              Besteld of klaar
            </span>
            <span>
              <i style={{ background: "var(--ink)" }} />
              Gekozen
            </span>
            <span>
              <i style={{ background: "var(--accent)" }} />
              Geschat
            </span>
          </div>
          {f.ideas > 0 && (
            <p className="small muted">
              Kies je alle ideeën ook, dan is het ± {euro(committed + f.ideas)}
              {allBudget ? (committed + f.ideas <= allBudget ? ` en blijft er ${euro(allBudget - committed - f.ideas)} over.` : `: ${euro(committed + f.ideas - allBudget)} boven je budget.`) : "."}
            </p>
          )}
          <dl className="split">
            <div>
              <dt>Inrichting</dt>
              <dd className="num">{euro(f.items.planned)}</dd>
            </div>
            <div>
              <dt>Verbouwing</dt>
              <dd className="num">{euro(f.reno.planned)}</dd>
            </div>
            <div>
              <dt>Al uitgegeven</dt>
              <dd className="num">{euro(f.total.spent)}</dd>
            </div>
            {f.ideas > 0 && (
              <div>
                <dt title="Producten op Idee tellen pas mee als je ze kiest">Nog ideeën</dt>
                <dd className="num muted">{euro(f.ideas)}</dd>
              </div>
            )}
          </dl>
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
