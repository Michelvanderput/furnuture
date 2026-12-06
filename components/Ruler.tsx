"use client";

import { Key, Truck } from "@phosphor-icons/react";
import { deliveryPlan, shortDate } from "@/lib/delivery";
import { daysBetween, renovationOf, taskEnd, today } from "@/lib/renovation";
import { rulerModel, tickStep } from "@/lib/ruler";
import { patchRenovation } from "@/lib/tasks";
import { useApp } from "./app";
import { DateBox } from "./Delivery";

/**
 * The time between getting the key and moving day, drawn as a folding rule: the yellow part
 * is behind you, the pin is today. Jobs and deliveries sit underneath on the same scale.
 */
export function Ruler() {
  const { project, update, openTask, openItem } = useApp();
  const r = renovationOf(project);
  const plan = deliveryPlan(project);
  const now = today();
  const m = rulerModel(r.keyDate, r.moveDate, now, shortDate);
  const { day } = tickStep(m.total);

  const tasks = m.complete ? r.tasks.filter((t) => t.start).map((t) => ({ t, start: t.start!, end: taskEnd(t)! })) : [];
  // Jobs side by side get their own line (at most three).
  const lines: string[] = [];
  const placed = tasks
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((x) => {
      let n = lines.findIndex((end) => end < x.start);
      if (n < 0) n = lines.length < 3 ? lines.push("") - 1 : lines.indexOf([...lines].sort()[0]);
      lines[n] = x.end;
      return { ...x, line: n };
    });
  const byDay = new Map<string, typeof plan.incoming>();
  if (m.complete) for (const d of plan.incoming) byDay.set(d.date, [...(byDay.get(d.date) ?? []), d]);
  const pct = (d: string) => `${m.at(d)}%`;
  const wide = (a: string, b: string) => `${Math.max(m.at(b) - m.at(a), 1.4)}%`;

  return (
    <section className="card ruler-card" aria-label="Van sleutel tot verhuizing">
      <div className="ruler-head">
        <h2>{m.headline}</h2>
        <p className="small muted">{m.sub}</p>
      </div>

      <div
        className={`ruler${m.complete ? "" : " ghost"}${day ? " days" : ""}`}
        style={{ "--n": m.total, "--now": m.now } as React.CSSProperties}
        role="img"
        aria-label={m.complete ? `${m.headline}. ${m.sub}` : "Tijdlijn van sleutel tot verhuizing, nog zonder datums"}
      >
        <div className="ruler-body">
          {m.complete && <div className="ruler-fill" />}
          <div className="ruler-ticks" />
        </div>
        {m.complete && m.phase !== "voor-sleutel" && (
          <i className={`ruler-pin${m.now < 14 ? " edge-l" : m.now > 86 ? " edge-r" : ""}`}>
            <span>vandaag</span>
          </i>
        )}
      </div>

      {m.complete && (placed.length > 0 || byDay.size > 0) && (
        <div className="ruler-lanes">
          {placed.length > 0 && (
            <div className="ruler-lane" style={{ height: lines.length * 14 + 4 }}>
              {placed.map(({ t, start, end, line }) => (
                <button
                  key={t.id}
                  className={`ruler-bar reno-${t.status}${r.moveDate && t.beforeMove && end > r.moveDate && t.status !== "klaar" ? " late" : ""}`}
                  style={{ left: pct(start), width: wide(start, end), top: 2 + line * 14 }}
                  onClick={() => openTask(t.id)}
                  title={`${t.title}: ${shortDate(start)} – ${shortDate(end)}`}
                  aria-label={`${t.title}, ${shortDate(start)} tot ${shortDate(end)}`}
                />
              ))}
            </div>
          )}
          {byDay.size > 0 && (
            <div className="ruler-lane" style={{ height: 22 }}>
              {[...byDay].map(([date, list]) => {
                const bad = list.some((d) => d.issue === "na-verhuizing");
                const warn = list.some((d) => d.issue === "voor-klaar");
                return (
                  <button
                    key={date}
                    className={`ruler-drop${bad ? " bad" : warn ? " warn" : ""}`}
                    style={{ left: pct(date) }}
                    onClick={() => openItem(list[0].item.id)}
                    title={`${shortDate(date)}: ${list.map((d) => d.item.title).join(", ")}`}
                    aria-label={`Levering ${shortDate(date)}: ${list.map((d) => d.item.title).join(", ")}`}
                  >
                    {list.length > 1 ? list.length : ""}
                  </button>
                );
              })}
            </div>
          )}
          <p className="tiny muted ruler-legend">
            <span className="lg bar" /> klus <span className="lg dot" /> levering
          </p>
        </div>
      )}

      <div className="countdowns">
        <DateBox icon={Key} label="Sleutel" date={r.keyDate} days={r.keyDate ? daysBetween(now, r.keyDate) : undefined} onChange={(keyDate) => update(patchRenovation({ keyDate }))} />
        <DateBox icon={Truck} label="Verhuizing" date={r.moveDate} days={r.moveDate ? daysBetween(now, r.moveDate) : undefined} min={r.keyDate} onChange={(moveDate) => update(patchRenovation({ moveDate }))} />
      </div>
    </section>
  );
}
