"use client";

import { Trash, X } from "@phosphor-icons/react";
import { useCallback, useEffect, useState } from "react";
import { FUNDS, hasDepots } from "@/lib/finance";
import { moveItems, patchItems, removeItems } from "@/lib/items";
import { STATUS } from "@/lib/shopping";
import type { Fund, ItemStatus } from "@/lib/types";
import { useApp } from "./app";
import { I } from "./icons";

/** Choosing several products at once: tap rows to select, then change them all in one go. */
export function useSelection() {
  const [on, setOn] = useState(false);
  const [ids, setIds] = useState<Set<string>>(new Set());
  const stop = useCallback(() => {
    setOn(false);
    setIds(new Set());
  }, []);
  const toggle = useCallback((id: string) => setIds((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : new Set([...s, id]))), []);
  /** Selects all of `list`, or when they are all selected already, none of them. */
  const toggleMany = useCallback(
    (list: string[]) =>
      setIds((s) => {
        const all = list.length > 0 && list.every((id) => s.has(id));
        return new Set(all ? [...s].filter((id) => !list.includes(id)) : [...s, ...list]);
      }),
    [],
  );
  useEffect(() => {
    if (!on) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && stop();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [on, stop]);
  return { on, ids, start: () => setOn(true), stop, toggle, toggleMany, has: (id: string) => ids.has(id) };
}
export type Selection = ReturnType<typeof useSelection>;

/** What a row needs to take part: whether selecting is on, and its own state. */
export const rowSelect = (sel: Selection, id: string) => ({ on: sel.on, selected: sel.has(id), toggle: () => sel.toggle(id) });

/** The bar with what can be done to the selection. `visible` are the ids on screen ("Alles" selects those). */
export function SelectBar({ sel, visible }: { sel: Selection; visible: string[] }) {
  const { project, update, toast } = useApp();
  const ids = [...sel.ids].filter((id) => project.items.some((i) => i.id === id));
  if (!sel.on) return null;
  const n = ids.length;
  const what = `${n} ${n === 1 ? "product" : "producten"}`;
  const run = (text: string, change: Parameters<typeof update>[0], keep = true) => {
    const before = project;
    update(change);
    toast(text, () => update(() => before));
    if (!keep) sel.stop();
  };
  const allOn = visible.length > 0 && visible.every((id) => sel.has(id));

  return (
    <div className="selectbar" role="toolbar" aria-label="Producten aanpassen">
      <div className="selectbar-top">
        <strong>{n ? `${n} geselecteerd` : "Tik de producten die je wilt aanpassen"}</strong>
        <span className="row" style={{ gap: 4 }}>
          <button className="small ghost on-dark" onClick={() => sel.toggleMany(visible)}>
            {allOn ? "Geen" : "Alles"}
          </button>
          <button className="small ghost on-dark icon" onClick={sel.stop} aria-label="Klaar met selecteren" title="Klaar">
            <I icon={X} />
          </button>
        </span>
      </div>
      <div className="selectbar-actions">
        <select
          aria-label="Zet op status"
          disabled={!n}
          value=""
          onChange={(e) => {
            const status = e.target.value as ItemStatus;
            if (status) run(`${what} ${{ idee: "weer als idee", gekozen: "gekozen", besteld: "besteld", binnen: "in huis" }[status]}`, patchItems(ids, { status }));
          }}
        >
          <option value="">Zet op…</option>
          {STATUS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        {hasDepots(project) && (
          <select
            aria-label="Betaald uit"
            disabled={!n}
            value=""
            onChange={(e) => {
              const fund = e.target.value as Fund;
              if (fund) run(`${what} betaald uit ${FUNDS.find((f) => f.id === fund)!.label.toLowerCase()}`, patchItems(ids, { fund }));
            }}
          >
            <option value="">Betaald uit…</option>
            {FUNDS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="Naar kamer"
          disabled={!n}
          value=""
          onChange={(e) => {
            if (e.target.value === "") return;
            const room = e.target.value === "-" ? null : e.target.value;
            run(`${what} verplaatst naar ${room ? (project.rooms.find((r) => r.id === room)?.name ?? "de kamer") : "geen kamer"}`, moveItems(ids, room));
          }}
        >
          <option value="">Naar kamer…</option>
          {project.rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
          <option value="-">Nog geen kamer</option>
        </select>
        <button className="small danger-on-dark" aria-label="Verwijderen" title="Verwijderen" disabled={!n} onClick={() => run(`${what} verwijderd`, removeItems(ids), false)}>
          <I icon={Trash} /> <span className="sm-hide">Verwijderen</span>
        </button>
      </div>
    </div>
  );
}
