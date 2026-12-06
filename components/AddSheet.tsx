"use client";

import { useEffect, useRef, useState } from "react";
import { CATEGORIES, guessCategory } from "@/lib/categories";
import { firstWorkingThumb } from "@/lib/images";
import { addItems, addOrFill, makeOptionOf, patchItem, rivalOf } from "@/lib/items";
import { itemFromLink, sameLink } from "@/lib/products";
import { newId } from "@/lib/rooms";
import { extractLinks, shortName } from "@/lib/shopping";
import type { Category, Fund, Item } from "@/lib/types";
import { LinkSimple, PencilSimple } from "@phosphor-icons/react";
import { useApp } from "./app";
import { I } from "./icons";
import { PasteButton } from "./PasteButton";
import { FundPicker } from "./FundPicker";
import { ProductBookmarklet } from "./ProductBookmarklet";
import { EuroInput, Sheet, type ToastAction } from "./ui";

/** "Als optie": the new product goes next to the one it competes with (only the chosen one counts). */
function useOptionAction() {
  const { update, toast } = useApp();
  return (id: string, rival: Item): ToastAction => ({
    label: "Als optie",
    run: () => {
      update(makeOptionOf(id, rival.id));
      toast(`Staat nu als optie naast ${shortName(rival.title, 28)}`);
    },
  });
}

type Mode = "link" | "zelf";

export function AddSheet({ roomId: initialRoom, alternativeOf, links: initialLinks, onClose }: { roomId?: string | null; alternativeOf?: string; links?: string[]; onClose: () => void }) {
  const optionAction = useOptionAction();
  const { project, update, toast } = useApp();
  const main = alternativeOf ? project.items.find((i) => i.id === alternativeOf) : undefined;
  const [roomId, setRoomId] = useState<string | null>(main?.roomId ?? initialRoom ?? null);
  const [mode, setMode] = useState<Mode>("link");
  // Paid from: an option follows the product it competes with.
  const [fund, setFund] = useState<Fund | undefined>(main?.fund);
  const [text, setText] = useState(initialLinks?.join("\n") ?? "");
  const [busy, setBusy] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const started = useRef(false);

  const links = extractLinks(text);

  /** Gets the product data behind each link (one at a time: kind to the shops), then adds them. */
  async function addLinks(list = links) {
    if (!list.length) return;
    setErrors([]);
    const added: Item[] = [];
    const failed: string[] = [];
    for (const [n, url] of list.entries()) {
      if (!alternativeOf && project.items.some((i) => i.url && sameLink(i.url, url))) {
        failed.push(`Staat al op je lijst: ${url.slice(0, 60)}…`);
        continue;
      }
      setBusy(list.length > 1 ? `Ophalen ${n + 1} van ${list.length}…` : "Ophalen…");
      const { item, error, notAProduct, blocked } = await itemFromLink(url, roomId);
      if (notAProduct) {
        failed.push(`${error} Niet toegevoegd.`);
        continue;
      }
      if (error) failed.push(blocked ? `${error} Hij staat al op je lijst.` : `${error} De link staat op je lijst; vul naam en prijs zelf in.`);
      added.push({ ...item, alternativeOf, must: main?.must, fund });
    }
    setBusy("");
    if (added.length) {
      const before = project;
      // A product for something still to find ("Bank (3-zits)", ± € 800) takes its place instead of standing next to it.
      const { apply, replaced: planned } = addOrFill(added);
      apply(project); // what will be replaced, for the message; applied to the latest state below
      const replaced = planned.map((r) => ({ item: r.product, placeholder: r.placeholder }));
      const fresh = added.filter((a) => !replaced.some((r) => r.item.id === a.id));
      update(apply);
      // Thumbnails in the background: instant list, and the photo survives an expiring shop link.
      for (const it of [...fresh, ...replaced.map((r) => ({ ...r.item, id: r.placeholder.id }))]) {
        const urls = [it.image, ...it.images].filter((u): u is string => !!u);
        if (urls.length) firstWorkingThumb(urls).then((r) => r && update(patchItem(it.id, { thumb: r.thumb, image: r.image })));
      }
      const text =
        replaced.length === 1 && !fresh.length
          ? `${shortName(replaced[0].item.title)} vervangt "${shortName(replaced[0].placeholder.title, 24)}"`
          : added.length === 1
            ? `${shortName(added[0].title, 40)} toegevoegd`
            : `${added.length} producten toegevoegd${replaced.length ? `, ${replaced.length} op de plek van een "nog te vinden"` : ""}`;
      // One new product next to one for the same thing: offer to make it an option (only the chosen one counts).
      const rival = fresh.length === 1 && !replaced.length && !alternativeOf ? rivalOf(project.items, fresh[0]) : undefined;
      toast(rival ? `${shortName(fresh[0].title, 28)} toegevoegd. Optie naast ${shortName(rival.title, 24)}?` : text, () => update(() => before), rival ? optionAction(fresh[0].id, rival) : undefined);
    }
    if (failed.length) setErrors(failed);
    else onClose();
  }

  // Links that came with opening (pasted on the page) are fetched right away.
  useEffect(() => {
    if (initialLinks?.length && !started.current) {
      started.current = true;
      addLinks(initialLinks);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Sheet
      title={main ? `Optie voor ${shortName(main.title)}` : "Toevoegen"}
      onClose={onClose}
      footer={
        mode === "link" ? (
          <>
            <button className="ghost" onClick={onClose}>
              Annuleren
            </button>
            <button className="primary" disabled={!links.length || !!busy} onClick={() => addLinks()}>
              {busy ? (
                <>
                  <span className="spinner" /> {busy}
                </>
              ) : links.length > 1 ? (
                `${links.length} links toevoegen`
              ) : (
                "Toevoegen"
              )}
            </button>
          </>
        ) : undefined
      }
    >
      <div className="row wrap-row between">
        <div className="segmented" role="tablist">
          <button className={mode === "link" ? "on" : ""} onClick={() => setMode("link")}>
            <I icon={LinkSimple} /> Link
          </button>
          <button className={mode === "zelf" ? "on" : ""} onClick={() => setMode("zelf")}>
            <I icon={PencilSimple} /> Zelf
          </button>
        </div>
        {!main && (
          <select value={roomId ?? ""} onChange={(e) => setRoomId(e.target.value || null)} style={{ width: "auto" }} aria-label="Kamer">
            {project.rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
            <option value="">Nog geen kamer</option>
          </select>
        )}
      </div>

      {!main && <FundPicker value={fund} onChange={setFund} furniture />}

      {mode === "link" && (
        <div className="stack">
          <div className="stack tight">
            <textarea
              autoFocus
              rows={3}
              placeholder={"Plak een of meer productlinks, bijvoorbeeld\nhttps://www.ikea.com/nl/nl/p/…"}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="row between">
              <span className="tiny muted">
                {links.length ? `${links.length} link${links.length > 1 ? "s" : ""} gevonden` : "Werkt met bijna elke webshop: foto, prijs en maten komen vanzelf."}
              </span>
              <PasteButton onPaste={(t) => setText((x) => (x ? `${x}\n${t}` : t))} />
            </div>
          </div>
          {errors.length > 0 && (
            <div className="stack tight">
              {errors.map((e) => (
                <p key={e} className="small error">
                  {e}
                </p>
              ))}
            </div>
          )}
          <p className="tiny muted">Tip: kopieer een link en plak hem ergens op de pagina (Ctrl/⌘+V): dan komt hij direct in de kamer die je bekijkt.</p>
          <details open={errors.some((e) => e.includes("Product naar furnuture"))}>
            <summary className="small">Webshop blokkeert het ophalen (Karwei, GAMMA, bol…)?</summary>
            <div className="stack tight" style={{ paddingTop: 8 }}>
              <p className="small">
                Sommige winkels laten hun pagina&apos;s alleen zien aan een echte browser. Sleep <ProductBookmarklet /> naar je bladwijzerbalk. Open daarna het
                product in de webshop en klik op de bladwijzer: naam, prijs en foto komen dan vanuit je eigen browser in furnuture.
              </p>
              <p className="tiny muted">
                Zonder bladwijzer: de link komt toch op je lijst met de naam uit de link. Vul de prijs dan zelf in.
              </p>
            </div>
          </details>
        </div>
      )}

      {mode === "zelf" && <Manual roomId={roomId} alternativeOf={alternativeOf} fund={fund} onDone={onClose} />}
    </Sheet>
  );
}

/** Typed in: something to find later ("Eettafel ± € 400"), with a link added when you found it. */
function Manual({ roomId, alternativeOf, fund, onDone }: { roomId: string | null; alternativeOf?: string; fund?: Fund; onDone: () => void }) {
  const { update, toast } = useApp();
  const [title, setTitle] = useState("");
  const [estimate, setEstimate] = useState<number | undefined>();
  const [category, setCategory] = useState<Category | "">("");
  const [qty, setQty] = useState(1);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        const item: Item = {
          id: newId(),
          roomId,
          title: title.trim(),
          images: [],
          estimate,
          qty,
          category: category || guessCategory(title),
          status: "idee",
          note: "",
          addedAt: Date.now(),
          source: "manual",
          alternativeOf,
          fund,
        };
        update(addItems([item]));
        toast(`${shortName(item.title, 40)} toegevoegd`);
        onDone();
      }}
    >
      <label className="field">
        Wat?
        <input autoFocus placeholder="Bijv. eettafel, gordijnen, bureaulamp" value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <div className="field-row">
        <label className="field">
          Richtprijs per stuk
          <EuroInput value={estimate} onChange={setEstimate} placeholder="0" />
        </label>
        <label className="field">
          Aantal
          <input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} />
        </label>
        <label className="field">
          Soort
          <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            <option value="">Automatisch</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="primary" disabled={!title.trim()}>
          Op de lijst
        </button>
      </div>
    </form>
  );
}
