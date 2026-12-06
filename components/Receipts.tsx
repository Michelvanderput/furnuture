"use client";

import { FilePdf, Paperclip, Plus, Trash } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { MAX_RECEIPTS, ReceiptError, readReceipt } from "@/lib/receipts";
import type { Receipt } from "@/lib/types";
import { useApp } from "./app";
import { I } from "./icons";
import { Lightbox } from "./ui";

/** A PDF opens in the browser's own viewer through a short-lived blob address (a data address is blocked as a page). */
function PdfLink({ receipt }: { receipt: Receipt }) {
  const [href, setHref] = useState<string>();
  useEffect(() => {
    let made: string | undefined;
    fetch(receipt.url)
      .then((r) => r.blob())
      .then((b) => setHref((made = URL.createObjectURL(b))))
      .catch(() => setHref(undefined));
    return () => {
      if (made) URL.revokeObjectURL(made);
    };
  }, [receipt.url]);
  return (
    <a className="receipt-open" href={href} target="_blank" rel="noreferrer" aria-disabled={!href} download={href ? `${receipt.name}.pdf` : undefined}>
      <span className="receipt-thumb pdf">
        <I icon={FilePdf} size={26} />
      </span>
      <span className="grow clip">
        <strong className="small">{receipt.name}</strong>
        <span className="tiny muted block">PDF, tik om te openen</span>
      </span>
    </a>
  );
}

/**
 * Receipts and invoices kept with a purchase or a job: a photo from the camera or the
 * library, or a PDF. Stored with the item, so they travel with the house.
 */
export function Receipts({ list = [], onChange, title = "Bonnetje of factuur", empty }: { list?: Receipt[]; onChange: (next: Receipt[]) => void; title?: string; empty?: string }) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<number | null>(null);
  const photos = list.filter((r) => r.kind === "foto");

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    let next = list;
    try {
      for (const file of [...files]) next = [...next, await readReceipt(file, next)];
      onChange(next);
      toast(files.length > 1 ? `${files.length} bestanden bewaard` : "Bewaard bij dit product");
    } catch (e) {
      if (next !== list) onChange(next);
      toast(e instanceof ReceiptError ? e.message : "Bewaren lukte niet.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack tight receipts">
      <div className="section-head">
        <h2 style={{ fontSize: 18 }} className="row">
          <I icon={Paperclip} size={18} /> {title}
        </h2>
        {list.length < MAX_RECEIPTS && (
          <label className={`btn small${busy ? " busy" : ""}`} aria-disabled={busy}>
            {busy ? <span className="spinner" /> : <I icon={Plus} />} Foto of PDF
            <input type="file" accept="image/*,application/pdf" multiple hidden disabled={busy} onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          </label>
        )}
      </div>
      {list.length === 0 ? (
        <p className="tiny muted">{empty ?? "Nog niets bewaard."}</p>
      ) : (
        <ul className="receipt-list">
          {list.map((r) => (
            <li key={r.id}>
              {r.kind === "pdf" ? (
                <PdfLink receipt={r} />
              ) : (
                <button type="button" className="receipt-open" onClick={() => setView(photos.findIndex((p) => p.id === r.id))} aria-label={`${r.name} bekijken`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="receipt-thumb" src={r.url} alt="" />
                  <span className="grow clip">
                    <strong className="small">{r.name}</strong>
                    <span className="tiny muted block">Foto, tik om te vergroten</span>
                  </span>
                </button>
              )}
              <button
                type="button"
                className="ghost icon small"
                aria-label={`${r.name} verwijderen`}
                onClick={() => {
                  onChange(list.filter((x) => x.id !== r.id));
                  toast("Verwijderd", () => onChange(list));
                }}
              >
                <I icon={Trash} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="tiny muted">Wordt bewaard bij je woning: iedereen die de naam van de woning kent, kan het zien.</p>
      {view !== null && view >= 0 && <Lightbox photos={photos.map((p) => p.url)} index={view} onClose={() => setView(null)} />}
    </div>
  );
}
