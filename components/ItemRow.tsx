"use client";

import { useState } from "react";
import { Bank, Check, Paperclip, Scales, Star, TrendDown, TrendUp } from "@phosphor-icons/react";
import { FUNDS } from "@/lib/finance";
import { categoryLabel } from "@/lib/categories";
import { patchItem } from "@/lib/items";
import { priceChange } from "@/lib/products";
import { euro, isBought, lineCost, nextStatus, shortName, statusLabel } from "@/lib/shopping";
import type { Item } from "@/lib/types";
import { useApp } from "./app";
import { DeliveryChip } from "./Delivery";
import { CategoryIcon, I } from "./icons";
import { Img } from "./Img";
import { StatusPill } from "./ui";

export function ItemThumb({ item, size, onOpen }: { item: Item; size?: number; onOpen?: () => void }) {
  const { openItem } = useApp();
  const [failed, setFailed] = useState(false);
  const src = failed ? undefined : (item.thumb ?? item.image);
  return (
    <button
      type="button"
      className={`thumb${src ? "" : " placeholder"}`}
      style={size ? { width: size, height: size } : undefined}
      onClick={() => (onOpen ? onOpen() : openItem(item.id))}
      aria-label={onOpen ? `${item.title} selecteren` : `${item.title} openen`}
    >
      {src ? (
        <Img src={src} alt="" loading="lazy" onError={(e) => e.currentTarget.src.includes("/api/image") && setFailed(true)} />
      ) : (
        <CategoryIcon category={item.category} size={size ? size / 2 : 30} />
      )}
    </button>
  );
}

export function Price({ item }: { item: Item }) {
  const c = lineCost(item);
  if (!c.known) return <span className="amount none">prijs?</span>;
  return (
    <span className={`amount${c.estimate ? " est" : ""}`} title={c.estimate ? "Schatting" : undefined}>
      {c.estimate ? "± " : ""}
      {euro(c.value, !c.estimate && c.value % 1 !== 0)}
    </span>
  );
}

/** One line of the shopping list. */
export function ItemRow({ item, alternatives = 0, showRoom, alt, check, select }: { item: Item; alternatives?: number; showRoom?: boolean; alt?: boolean; check?: boolean; select?: { on: boolean; selected: boolean; toggle: () => void } }) {
  const { project, update, openItem, toast } = useApp();
  const room = showRoom ? project.rooms.find((r) => r.id === item.roomId) : undefined;
  const change = priceChange(item);
  const bought = isBought(item);
  // Something still to find (no link, no price, no photo): a one-line row, not a card with an empty photo.
  const plain = !item.url && item.price === undefined && !item.image && !item.thumb;
  // While selecting, tapping the row ticks it instead of opening it.
  const picking = !!select?.on && !alt;
  const open = picking ? select!.toggle : () => openItem(item.id);
  return (
    <div className={`item${bought ? " is-bought" : ""}${alt ? " alt" : ""}${plain ? " plain" : ""}${picking && select!.selected ? " picked" : ""}`}>
      {picking && (
        <button type="button" className={`pick${select!.selected ? " on" : ""}`} role="checkbox" aria-checked={select!.selected} aria-label={`${item.title} selecteren`} onClick={select!.toggle}>
          {select!.selected && <I icon={Check} size={16} weight="bold" />}
        </button>
      )}
      {!picking && check && item.status !== "idee" && (
        <button
          className={`check${item.status === "binnen" ? " on" : ""}`}
          onClick={() => {
            const status = item.status === "binnen" ? "gekozen" : "binnen";
            update(patchItem(item.id, { status }));
          }}
          aria-label={`${item.title}: in huis`}
          aria-pressed={item.status === "binnen"}
          title="In huis"
        >
          {item.status === "binnen" && <I icon={Check} size={16} weight="bold" />}
        </button>
      )}
      {plain ? (
        <span className="plain-icon" aria-hidden>
          <CategoryIcon category={item.category} size={22} />
        </span>
      ) : (
        <ItemThumb item={item} onOpen={picking ? open : undefined} />
      )}
      <button type="button" className="info" onClick={open}>
        <span className="title">{item.title}</span>
        <span className="meta">
          {item.shop && <span>{item.shop}</span>}
          {!item.url && item.price === undefined && <span className="chip estimate">nog kiezen</span>}
          {room && <span className="chip">{room.name}</span>}
          {!showRoom && !item.shop && !plain && <span>{categoryLabel(item.category)}</span>}
          {item.must && (
            <span className="chip must">
              <I icon={Star} size={12} weight="fill" /> must-have
            </span>
          )}
          {alternatives > 0 && (
            <span className="chip accent">
              <I icon={Scales} size={13} /> {alternatives} optie{alternatives > 1 ? "s" : ""}
            </span>
          )}
          {change !== null && (
            <span className={`chip ${change < 0 ? "ok" : "danger"}`}>
              <I icon={change < 0 ? TrendDown : TrendUp} size={13} weight="bold" />
              {change < 0 ? `${euro(-change)} goedkoper` : `${euro(change)} duurder`}
            </span>
          )}
          {!alt && <DeliveryChip item={item} />}
          {item.fund && item.fund !== "eigen" && (
            <span className="chip">
              <I icon={Bank} size={13} /> {FUNDS.find((f) => f.id === item.fund)?.short}
            </span>
          )}
          {(item.receipts?.length ?? 0) > 0 && (
            <span className="chip" title="Bonnetje of factuur bewaard">
              <I icon={Paperclip} size={13} /> {item.receipts!.length === 1 ? "bon" : `${item.receipts!.length} bonnen`}
            </span>
          )}
          {alt && <span className="chip">optie</span>}
        </span>
      </button>
      <div className="price">
        <Price item={item} />
        {item.qty > 1 && <span className="tiny muted">{item.qty}×</span>}
        {!alt && (
          <StatusPill
            status={item.status}
            disabled={picking}
            onClick={() => {
              const next = nextStatus(item.status);
              const before = project;
              update(patchItem(item.id, { status: next }));
              // One tap moves the status on, so every step can be taken back; an order offers to keep the receipt.
              if (next === "besteld") toast(`${shortName(item.title)} besteld`, () => update(() => before), (item.receipts?.length ?? 0) === 0 ? { label: "Bon bewaren", run: () => (openItem(item.id), setTimeout(() => document.querySelector(".receipts")?.scrollIntoView({ block: "center", behavior: "smooth" }), 350)) } : undefined);
              else if (next === "binnen") toast(`${shortName(item.title)} staat in huis`, () => update(() => before));
              else if (next === "idee") toast(`${shortName(item.title)} weer als idee`, () => update(() => before));
            }}
          />
        )}
        {alt && <span className="tiny muted">{statusLabel(item.status).label}</span>}
      </div>
    </div>
  );
}
