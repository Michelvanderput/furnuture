"use client";

import { ArrowRight, Check, Scales, TrendDown, Tray } from "@phosphor-icons/react";
import { renovationOf, renoTotals } from "@/lib/renovation";
import { patchItem } from "@/lib/items";
import { priceChange } from "@/lib/products";
import { roomPhotos } from "@/lib/rooms";
import { href } from "@/lib/route";
import { euro, itemsIn, mainItems, suggestSplit, totals } from "@/lib/shopping";
import type { Project } from "@/lib/types";
import { useApp } from "./app";
import { HouseHero } from "./HouseView";
import { PlanningCard } from "./Delivery";
import { Ruler } from "./Ruler";
import { NotificationSuggestion } from "./Notifications";
import { HouseStarter } from "./StandardList";
import { I, RoomIcon } from "./icons";
import { Img } from "./Img";
import { ItemRow } from "./ItemRow";
import { BudgetBar, EuroInput } from "./ui";

export function Dashboard() {
  const { project, update, toast } = useApp();
  const t = totals(project.items);
  const reno = renovationOf(project);
  const rt = renoTotals(reno.tasks);
  const budget = project.budget;
  const allBudget = (budget ?? 0) + (reno.budget ?? 0);
  const committed = t.planned + rt.total;
  const left = allBudget ? allBudget - committed : undefined;
  const drops = mainItems(project.items).filter((i) => (priceChange(i) ?? 0) < 0);
  const loose = mainItems(itemsIn(project.items, null));
  const combined = { ...t, planned: committed, estimated: t.estimated + rt.estimated, spent: t.spent + rt.done };

  return (
    <section className="page">
      <HouseHero link />
      <Ruler />
      <NextSteps project={project} />
      <NotificationSuggestion />
      <div className="starter">
        <HouseStarter project={project} />
      </div>
      <PlanningCard />

      <div className="grid two" style={{ alignItems: "start" }}>
        <div className="card stack budget-card" style={{ gap: 16 }}>
          <h2>Geld</h2>
          <div className="stack tight">
            <span className="money-big num">{euro(committed)}</span>
            <span className={`small ${left !== undefined && left < 0 ? "error strong" : "muted"}`}>
              {left === undefined ? "gekozen, besteld en geklust. Stel een budget in om te zien wat er nog over is." : left >= 0 ? `van ${euro(allBudget)} budget · nog ${euro(left)} te besteden` : `${euro(-left)} boven je budget van ${euro(allBudget)}`}
            </span>
          </div>
          <BudgetBar totals={combined} budget={allBudget || undefined} />
          {t.ideas > 0 && (
            <p className="small muted">
              Kies je alle ideeën ook, dan is het ± {euro(committed + t.ideas)}
              {allBudget ? (committed + t.ideas <= allBudget ? ` en blijft er ${euro(allBudget - committed - t.ideas)} over.` : `: ${euro(committed + t.ideas - allBudget)} boven je budget.`) : "."}
            </p>
          )}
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
          <dl className="split">
            <div>
              <dt>Inrichting</dt>
              <dd className="num">{euro(t.planned)}</dd>
            </div>
            <div>
              <dt>Verbouwing</dt>
              <dd className="num">{euro(rt.total)}</dd>
            </div>
            <div>
              <dt>Al besteld of klaar</dt>
              <dd className="num">{euro(t.spent + rt.done)}</dd>
            </div>
            {t.ideas > 0 && (
              <div>
                <dt title="Producten op Idee tellen pas mee als je ze kiest">Nog ideeën</dt>
                <dd className="num muted">{euro(t.ideas)}</dd>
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

        <div className="card stack" style={{ gap: 8 }}>
          <div className="row between">
            <h2>Per kamer</h2>
            <a className="small strong row" style={{ gap: 4 }} href="#/kamers">
              Alle kamers <I icon={ArrowRight} size={14} />
            </a>
          </div>
          {project.rooms.map((r) => {
            const rt = totals(itemsIn(project.items, r.id));
            const photo = roomPhotos(project.listing, r.id)[0];
            return (
              <a key={r.id} className="room-row" href={href({ view: "kamer", id: r.id })}>
                <span className="thumb">{photo ? <Img src={photo.url} width={160} alt="" loading="lazy" /> : <RoomIcon type={r.type} size={22} />}</span>
                <span className="grow stack" style={{ gap: 6 }}>
                  <span className="row between">
                    <strong className="clip">{r.name}</strong>
                    <span className="num strong">{euro(rt.planned)}</span>
                  </span>
                  <BudgetBar totals={rt} budget={r.budget} />
                  <span className="tiny muted">
                    {rt.count ? `${rt.bought} van ${rt.count} gekocht` : "nog leeg"}
                    {rt.ideaCount ? ` · ${rt.ideaCount} nog idee` : ""}
                    {r.budget ? ` · budget ${euro(r.budget)}` : ""}
                  </span>
                </span>
              </a>
            );
          })}
        </div>
      </div>

      {(drops.length > 0 || loose.length > 0) && (
        <div className="grid two" style={{ alignItems: "start" }}>
          {drops.length > 0 && (
            <div className="stack">
              <div className="row" style={{ gap: 10 }}>
                <span className="icon-badge" style={{ color: "var(--ok)" }}>
                  <I icon={TrendDown} size={20} />
                </span>
                <h2>Prijs gedaald</h2>
              </div>
              <div className="items">
                {drops.map((i) => (
                  <ItemRow key={i.id} item={i} showRoom />
                ))}
              </div>
            </div>
          )}
          {loose.length > 0 && (
            <div className="stack">
              <div className="row" style={{ gap: 10 }}>
                <span className="icon-badge">
                  <I icon={Tray} size={20} />
                </span>
                <div>
                  <h2>Nog geen kamer</h2>
                  <p className="tiny muted">Kies rechts de kamer</p>
                </div>
              </div>
              <div className="items">
                {loose.slice(0, 6).map((i) => (
                  <div key={i.id} className="row" style={{ gap: 0, paddingRight: 12 }}>
                    <div className="grow">
                      <ItemRow item={i} />
                    </div>
                    <select
                      aria-label={`Kamer voor ${i.title}`}
                      style={{ width: 130 }}
                      value=""
                      onChange={(e) => e.target.value && update(patchItem(i.id, { roomId: e.target.value }))}
                    >
                      <option value="">Naar…</option>
                      {project.rooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

    </section>
  );
}

/** Scrolls to a field on the page and puts the cursor in it. */
function jumpTo(selector: string) {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return;
  el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  if (el instanceof HTMLInputElement) setTimeout(() => el.focus({ preventScroll: true }), 400);
}

/** A short to-do for a fresh project; disappears when everything is done. */
function NextSteps({ project }: { project: Project }) {
  const r = renovationOf(project);
  const steps = [
    { done: project.rooms.some((r) => r.area), label: "Kamers controleren", hint: "namen, m² en foto's", href: "#/kamers" },
    { done: !!(r.keyDate && r.moveDate), label: "Sleutel en verhuisdag", hint: "voor de planning", action: () => jumpTo(".ruler-card .countdowns") },
    { done: project.budget !== undefined, label: "Budget instellen", hint: "voor de inrichting", action: () => jumpTo(".budget-card input") },
    { done: project.items.length > 0, label: "Lijst per kamer maken", hint: "standaardlijst of een webshoplink", action: () => jumpTo(".starter") },
    { done: project.items.some((i) => i.status !== "idee"), label: "Iets kiezen of bestellen", hint: "tik op de status" },
  ];
  if (steps.every((s) => s.done)) return null;
  return (
    <div className="stack">
      <h2>Aan de slag</h2>
      <div className="steps">
        {steps.map((s, n) => {
          const inner = (
            <>
              <span className="n">{s.done ? <I icon={Check} size={13} weight="bold" /> : n + 1}</span>
              <span>
                {s.label}
                {!s.done && <span className="hint">{s.hint}</span>}
              </span>
            </>
          );
          if (s.action && !s.done)
            return (
              <button key={s.label} className="step" onClick={s.action}>
                {inner}
              </button>
            );
          return s.href && !s.done ? (
            <a key={s.label} className="step" href={s.href}>
              {inner}
            </a>
          ) : (
            <span key={s.label} className={`step${s.done ? " done" : ""}`} style={{ cursor: "default" }}>
              {inner}
            </span>
          );
        })}
      </div>
    </div>
  );
}
