"use client";

import { Bank } from "@phosphor-icons/react";
import { fundLabel, FUNDS, finance, GREEN_KINDS, hasDepots } from "@/lib/finance";
import { euro } from "@/lib/shopping";
import type { Fund } from "@/lib/types";
import { useApp } from "./app";
import { I } from "./icons";

/**
 * "Paid from": own money, the building deposit or the sustainability deposit, with what is left of the
 * chosen deposit. Only shown once a deposit is filled in on the overview; until then a pointer to it.
 *
 * `cost` is what this product or job costs; `counted` says whether it is in the totals already
 * (a product on Idee is not), so the "left" shown is what remains after it either way.
 */
export function FundPicker({ value, onChange, cost = 0, counted = true, furniture, kind }: { value?: Fund; onChange: (f: Fund) => void; cost?: number; counted?: boolean; furniture?: boolean; kind?: string }) {
  const { project } = useApp();
  if (!hasDepots(project)) {
    return (
      <p className="tiny muted row" style={{ gap: 6 }}>
        <I icon={Bank} size={16} /> Betaal je uit een bouw- of verduurzamingsdepot? Vul de bedragen in op het overzicht, dan kies je hier waar dit van af gaat.
      </p>
    );
  }
  const fund = value ?? "eigen";
  const f = finance(project).funds[fund];
  const left = f.left === undefined ? undefined : f.left - (counted ? 0 : cost);
  return (
    <div className="stack tight fund-picker">
      <span className="small strong row" style={{ gap: 6 }}>
        <I icon={Bank} size={16} /> Betaald uit
      </span>
      <div className="segmented fill" role="group" aria-label="Betaald uit">
        {FUNDS.map((x) => (
          <button key={x.id} type="button" className={fund === x.id ? "on" : ""} aria-pressed={fund === x.id} onClick={() => onChange(x.id)}>
            {x.short}
          </button>
        ))}
      </div>
      {fund !== "eigen" && (
        <p className={`small ${left !== undefined && left < 0 ? "error strong" : "muted"}`}>
          {left === undefined
            ? `Vul het bedrag van je ${fundLabel(fund).toLowerCase()} in op het overzicht om te zien wat er over is.`
            : left >= 0
              ? `${fundLabel(fund)}: nog ${euro(left)} over${counted || !cost ? "" : " na dit"}.`
              : `${fundLabel(fund)}: ${euro(-left)} te veel${counted || !cost ? "" : " met dit erbij"}.`}
        </p>
      )}
      {fund === "bouwdepot" && furniture && <p className="tiny muted">Losse meubels mag je meestal niet uit een bouwdepot betalen: vraag het je bank.</p>}
      {fund === "eigen" && kind && GREEN_KINDS.includes(kind) && (
        <p className="tiny muted">Isolatie, glas en installaties vallen vaak onder het verduurzamingsdepot: vraag het je bank.</p>
      )}
    </div>
  );
}
