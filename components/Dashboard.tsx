"use client";

import { ArrowRight, Check, TrendDown, Tray } from "@phosphor-icons/react";
import { finance } from "@/lib/finance";
import { patchItem } from "@/lib/items";
import { renovationOf } from "@/lib/renovation";
import { priceChange } from "@/lib/products";
import { roomPhotos } from "@/lib/rooms";
import { href } from "@/lib/route";
import { euro, itemsIn, mainItems, totals } from "@/lib/shopping";
import type { Project } from "@/lib/types";
import { useApp } from "./app";
import { HouseHero } from "./HouseView";
import { PlanningCard } from "./Delivery";
import { FinanceOverview } from "./FinanceOverview";
import { Ruler } from "./Ruler";
import { NotificationSuggestion } from "./Notifications";
import { HouseStarter } from "./StandardList";
import { I, RoomIcon } from "./icons";
import { Img } from "./Img";
import { ItemRow } from "./ItemRow";
import { BudgetBar } from "./ui";

export function Dashboard() {
  const { project, update } = useApp();
  // With money in play the overview comes right after the ruler; before that the first steps matter more.
  const money = finance(project);
  // (Not the amounts typed into the card itself: the card must not move while you type.)
  const hasMoney = money.total.planned > 0 || money.ideas > 0;
  const drops = mainItems(project.items).filter((i) => (priceChange(i) ?? 0) < 0);
  const loose = mainItems(itemsIn(project.items, null));

  return (
    <section className="page">
      <HouseHero link />
      <Ruler />
      {hasMoney && <FinanceOverview />}
      <NextSteps project={project} />
      <NotificationSuggestion />
      <div className="starter">
        <HouseStarter project={project} />
      </div>
      <PlanningCard />

      {!hasMoney && <FinanceOverview />}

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
