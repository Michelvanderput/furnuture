"use client";

import { ArrowRight, CalendarCheck, Hammer, Key, Package, ShoppingCart, Truck, Warning } from "@phosphor-icons/react";
import { useState } from "react";
import { addDays, deliveryIssue, deliveryPlan, expectedDelivery, leadLabel, orderAdvice, roomReady, shortDate, URGENT_DAYS } from "@/lib/delivery";
import { patchItem } from "@/lib/items";
import { daysBetween, KINDS, lateTasks, renovationOf, renoTotals, today } from "@/lib/renovation";
import { shortName } from "@/lib/shopping";
import type { Item, Project } from "@/lib/types";
import { useApp } from "./app";
import { CategoryIcon, I, RenoIcon } from "./icons";
import { Img } from "./Img";

const roomName = (p: Project, id: string | null) => p.rooms.find((r) => r.id === id)?.name ?? "de kamer";

// ---------------------------------------------------------------------------
// In the product sheet

/** Delivery time, order date and expected delivery, with advice on when to order. */
export function DeliveryFields({ item }: { item: Item }) {
  const { update } = useApp();
  const set = (patch: Partial<Item>) => update(patchItem(item.id, patch));
  const [unit, setUnit] = useState<1 | 7>(item.leadDays && item.leadDays >= 14 && item.leadDays % 7 === 0 ? 7 : item.leadDays ? 1 : 7);
  const ordered = item.status === "besteld" || item.status === "binnen";
  const computed = item.orderedAt && item.leadDays !== undefined ? addDays(item.orderedAt, item.leadDays) : undefined;

  return (
    <div className="stack tight delivery">
      <div className="field-row">
        <div className="field">
          <label htmlFor={`lead-${item.id}`}>Levertijd</label>
          <div className="row" style={{ gap: 6 }}>
            <input
              id={`lead-${item.id}`}
              inputMode="numeric"
              placeholder="?"
              style={{ width: 80 }}
              value={item.leadDays !== undefined ? Math.round((item.leadDays / unit) * 10) / 10 : ""}
              onChange={(e) => {
                const n = Number(e.target.value.replace(",", "."));
                set({ leadDays: e.target.value && n >= 0 ? Math.round(n * unit) : undefined });
              }}
            />
            <div className="segmented" role="group" aria-label="Eenheid">
              {([1, 7] as const).map((u) => (
                <button key={u} className={unit === u ? "on" : ""} aria-pressed={unit === u} onClick={() => setUnit(u)}>
                  {u === 1 ? "dagen" : "weken"}
                </button>
              ))}
            </div>
          </div>
          {item.leadText && <span className="tiny muted">Volgens {item.shop ?? "de winkel"}: {item.leadText}</span>}
        </div>
        {ordered && (
          <label className="field">
            Besteld op
            <input type="date" value={item.orderedAt ?? ""} onChange={(e) => set({ orderedAt: e.target.value || undefined })} />
          </label>
        )}
        {ordered && (
          <label className="field">
            {item.status === "binnen" ? "Geleverd op" : "Wordt geleverd op"}
            <input type="date" value={item.deliveryDate ?? computed ?? ""} onChange={(e) => set({ deliveryDate: e.target.value || undefined })} />
            {!item.deliveryDate && computed && <span className="tiny muted">berekend: besteldatum + levertijd</span>}
          </label>
        )}
      </div>
      <DeliveryAdvice item={item} />
    </div>
  );
}

function DeliveryAdvice({ item }: { item: Item }) {
  const { project } = useApp();
  const r = renovationOf(project);
  if (item.status === "binnen") return null;
  if (item.status === "besteld") {
    const date = expectedDelivery(item);
    if (!date) return <p className="tiny muted">Vul de levertijd of leverdatum in, dan komt het in de planning op het overzicht.</p>;
    const issue = deliveryIssue(project, item, date);
    const ready = roomReady(project, item.roomId).date;
    if (issue === "na-verhuizing") return <Advice bad>Komt {shortDate(date)}, na de verhuizing ({shortDate(r.moveDate!)}). Vraag of het eerder kan, of regel iets tijdelijks.</Advice>;
    if (issue === "voor-klaar")
      return <Advice warn>Komt {shortDate(date)}, maar {roomName(project, item.roomId)} is pas {shortDate(ready!)} klaar (verbouwing). Vraag of het later bezorgd kan worden, of zet het ergens anders neer.</Advice>;
    return <Advice ok>Komt {shortDate(date)}{r.moveDate ? `, op tijd voor de verhuizing` : ""}.</Advice>;
  }
  if (item.leadDays === undefined) return <p className="tiny muted">Weet je de levertijd? Dan zie je wanneer je uiterlijk moet bestellen.</p>;
  const a = orderAdvice(project, item);
  const parts: React.ReactNode[] = [];
  if (!r.moveDate) return <p className="tiny muted">Vul de verhuisdatum in (Verbouwing of Overzicht), dan zie je wanneer je uiterlijk moet bestellen.</p>;
  if (a.late) parts.push(`Bestel vandaag: ook dan komt het pas rond ${shortDate(addDays(today(), item.leadDays))}, na de verhuizing.`);
  else parts.push(`Bestel uiterlijk ${shortDate(a.latest!)} om het vóór de verhuizing (${shortDate(r.moveDate)}) in huis te hebben.`);
  if (a.earliest && a.ready) parts.push(` Liever niet vóór ${shortDate(a.earliest)}: ${roomName(project, item.roomId)} is pas ${shortDate(a.ready)} klaar.`);
  const soon = a.latest && daysBetween(today(), a.latest) <= URGENT_DAYS;
  return (
    <Advice bad={a.late} warn={!a.late && !!soon} ok={!a.late && !soon}>
      {parts}
    </Advice>
  );
}

function Advice({ children, ok, warn, bad }: { children: React.ReactNode; ok?: boolean; warn?: boolean; bad?: boolean }) {
  return (
    <p className={`advice small${bad ? " bad" : warn ? " warn" : ok ? " ok" : ""}`}>
      <I icon={bad || warn ? Warning : CalendarCheck} size={16} weight="bold" />
      <span>{children}</span>
    </p>
  );
}

// ---------------------------------------------------------------------------
// In lists

/** A small chip: when it arrives, or when to order it. */
export function DeliveryChip({ item }: { item: Item }) {
  const { project } = useApp();
  if (item.alternativeOf || item.status === "binnen") return null;
  if (item.status === "besteld") {
    const date = expectedDelivery(item);
    if (!date) return null;
    const issue = deliveryIssue(project, item, date);
    return (
      <span className={`chip ${issue === "na-verhuizing" ? "danger" : issue === "voor-klaar" ? "estimate" : ""}`} title={issue === "na-verhuizing" ? "Na de verhuizing" : issue === "voor-klaar" ? "Vóór de kamer klaar is" : "Verwachte levering"}>
        <I icon={Truck} size={13} /> {shortDate(date)}
      </span>
    );
  }
  if (item.leadDays === undefined) return null;
  const a = orderAdvice(project, item);
  if (a.late) return <span className="chip danger"><I icon={ShoppingCart} size={13} /> nu bestellen</span>;
  if (a.latest && daysBetween(today(), a.latest) <= 21)
    return (
      <span className={`chip ${daysBetween(today(), a.latest) <= URGENT_DAYS ? "danger" : "accent"}`}>
        <I icon={ShoppingCart} size={13} /> vóór {shortDate(a.latest)}
      </span>
    );
  return null;
}

// ---------------------------------------------------------------------------
// On the dashboard

/** What needs doing now: the next job, what to order, what is on its way. Only the parts that have something. */
export function PlanningCard() {
  const { project, openTask, openItem } = useApp();
  const r = renovationOf(project);
  const plan = deliveryPlan(project);
  const rt = renoTotals(r.tasks);
  const late = lateTasks(r);
  const next = r.tasks
    .filter((x) => x.status !== "klaar")
    .sort((a, b) => (a.start ?? "9999").localeCompare(b.start ?? "9999") || KINDS[a.kind].phase - KINDS[b.kind].phase)[0];
  const now = today();

  const orderNow = plan.toOrder.filter((o) => o.advice.late || (o.advice.latest && daysBetween(now, o.advice.latest) <= URGENT_DAYS));
  const issues = late.length + plan.incoming.filter((d) => d.issue).length + orderNow.length;
  const showReno = rt.count > 0;
  const showOrder = plan.toOrder.length > 0 || plan.noLead.length > 0;
  const showIncoming = plan.incoming.length > 0 || plan.undated.length > 0;
  if (!showReno && !showOrder && !showIncoming) return null;

  return (
    <div className="card stack planning">
      <div className="section-head">
        <h2>Nu te doen</h2>
        <span className="row" style={{ gap: 12 }}>
          {issues > 0 ? (
            <span className="chip danger">
              <I icon={Warning} size={13} weight="bold" /> {issues} aandachtspunt{issues > 1 ? "en" : ""}
            </span>
          ) : (
            <span className="chip ok">Alles op schema</span>
          )}
          <a className="small strong row" style={{ gap: 4 }} href="#/planning">
            Hele planning <I icon={ArrowRight} size={14} />
          </a>
        </span>
      </div>

      <div className="plan-cols">
        {showReno && (
          <div className="stack tight">
            <span className="plan-title">
              <I icon={Hammer} size={16} /> Verbouwing
            </span>
            <div className="bar" aria-label={`${rt.doneCount} van ${rt.count} klussen klaar`}>
              <span className="spent" style={{ width: `${(rt.doneCount / rt.count) * 100}%` }} />
            </div>
            <span className="tiny muted">
              {rt.doneCount} van {rt.count} klussen klaar
            </span>
            {next && (
              <button className="plan-line" onClick={() => openTask(next.id)}>
                <span className="icon-badge small-badge">
                  <RenoIcon kind={next.kind} size={18} />
                </span>
                <span className="grow clip">{next.title}</span>
                <span className="tiny muted nowrap">{next.start ? shortDate(next.start) : "nog plannen"}</span>
              </button>
            )}
            {late.length > 0 && (
              <span className="tiny error row" style={{ gap: 4 }}>
                <I icon={Warning} size={14} weight="bold" /> {late.length} {late.length === 1 ? "klus is" : "klussen zijn"} niet klaar vóór de verhuizing
              </span>
            )}
          </div>
        )}

        {showOrder && (
          <div className="stack tight">
            <span className="plan-title">
              <I icon={ShoppingCart} size={16} /> Bestellen
            </span>
            {plan.toOrder.slice(0, 4).map(({ item, advice }) => {
              const urgent = advice.late || (advice.latest && daysBetween(now, advice.latest) <= URGENT_DAYS);
              return (
                <button key={item.id} className="plan-line" onClick={() => openItem(item.id)}>
                  <MiniThumb item={item} />
                  <span className="grow clip">{shortName(item.title, 34)}</span>
                  <span className={`tiny nowrap ${urgent ? "error strong" : "muted"}`}>
                    {advice.late ? "nu!" : advice.latest ? `vóór ${shortDate(advice.latest)}` : leadLabel(item.leadDays!)}
                  </span>
                </button>
              );
            })}
            {plan.toOrder.length > 4 && <span className="tiny muted">en nog {plan.toOrder.length - 4}</span>}
            {plan.noLead.length > 0 && (
              <span className="tiny muted">
                {plan.noLead.length} gekozen product{plan.noLead.length > 1 ? "en" : ""} zonder levertijd
              </span>
            )}
          </div>
        )}

        {showIncoming && (
          <div className="stack tight">
            <span className="plan-title">
              <I icon={Package} size={16} /> Onderweg
            </span>
            {plan.incoming.slice(0, 4).map(({ item, date, issue }) => (
              <button key={item.id} className="plan-line" onClick={() => openItem(item.id)}>
                <MiniThumb item={item} />
                <span className="grow clip">{shortName(item.title, 34)}</span>
                <span className={`tiny nowrap ${issue === "na-verhuizing" ? "error strong" : issue === "voor-klaar" ? "warn strong" : "muted"}`} title={issue === "voor-klaar" ? "Vóór de kamer klaar is" : issue ? "Na de verhuizing" : undefined}>
                  {shortDate(date)}
                </span>
              </button>
            ))}
            {plan.incoming.length > 4 && <span className="tiny muted">en nog {plan.incoming.length - 4}</span>}
            {plan.undated.length > 0 && <span className="tiny muted">{plan.undated.length} besteld zonder leverdatum</span>}
          </div>
        )}
      </div>
    </div>
  );
}

export function DateBox({ icon, label, date, days, min, onChange }: { icon: typeof Key; label: string; date?: string; days?: number; min?: string; onChange: (d?: string) => void }) {
  return (
    <label className="countdown">
      <span className="icon-badge small-badge">
        <I icon={icon} size={18} />
      </span>
      <span className="stack" style={{ gap: 0 }}>
        <span className="tiny muted">{label}</span>
        <strong className="small">{date ? shortDate(date) : "Kies een datum"}</strong>
        {date && days !== undefined && (
          <span className="tiny muted">{days > 1 ? `over ${days} dagen` : days === 1 ? "morgen" : days === 0 ? "vandaag" : "geweest"}</span>
        )}
      </span>
      <input type="date" aria-label={`Datum ${label.toLowerCase()}`} value={date ?? ""} min={min} onChange={(e) => onChange(e.target.value || undefined)} />
    </label>
  );
}

/** A product photo in a line (not a button: the line itself is one). */
function MiniThumb({ item }: { item: Item }) {
  const src = item.thumb ?? item.image;
  return <span className="plan-thumb">{src ? <Img src={src} width={64} alt="" loading="lazy" /> : <CategoryIcon category={item.category} size={16} />}</span>;
}
