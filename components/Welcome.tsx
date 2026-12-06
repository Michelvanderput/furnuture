"use client";

import { useEffect, useRef, useState } from "react";
import { fileToDataUrl } from "@/lib/images";
import type { FundaResult } from "@/lib/types";
import { ArrowLeft, ArrowRight, Camera } from "@phosphor-icons/react";
import { I, RulerMark } from "./icons";
import { PasteButton } from "./PasteButton";

/** Loads a house from Funda (via our server, or the fallbacks when Funda blocks that). */
export async function fetchFunda(url: string, html?: string): Promise<FundaResult> {
  const res = await fetch("/api/funda", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(html ? { url, html } : { url }),
  });
  const data = (await res.json().catch(() => ({}))) as FundaResult & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Ophalen mislukt");
  if (!data.photos?.length) throw new Error("Geen foto's gevonden op deze pagina.");
  return data;
}

/** The house's name is known but it has no house yet: load it from Funda, or start without. */
export function Welcome({
  name,
  onImport,
  onBlank,
  onBack,
  children,
}: {
  name: string;
  onImport: (url: string, data: FundaResult) => void | Promise<void>;
  onBlank: (photos: string[]) => void | Promise<void>;
  onBack?: () => void;
  /** Other ways to start (a house from the bookmarklet, what is already on this device). */
  children?: React.ReactNode;
}) {
  const [url, setUrl] = useState("");
  const [html, setHtml] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load(withHtml = false) {
    setBusy(true);
    setError("");
    try {
      await onImport(url, await fetchFunda(url, withHtml ? html : undefined));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WelcomeLayout>
        {onBack && (
          <button className="back ghost" onClick={onBack} style={{ alignSelf: "flex-start", paddingLeft: 0 }}>
            <I icon={ArrowLeft} /> Andere naam
          </button>
        )}
        <div className="stack" style={{ gap: 16 }}>
          <h1>Welkom, {name}.</h1>
          <p className="intro">Deze woning is nieuw. Start met een standaardindeling (woonkamer, keuken, slaapkamer…) die je zelf aanpast, of haal de indeling en foto&apos;s uit Funda.</p>
        </div>
        <BlankStart onBlank={onBlank} />
        {children}
        <div className="stack tight">
          <strong>Of haal de woning uit Funda</strong>
          <p className="small hide-touch">
            Sleep <FundaBookmarklet /> naar je bladwijzerbalk, open de woning op Funda en klik erop. Dit werkt in je eigen browser, zonder dat onze server Funda
            hoeft te benaderen.
          </p>
          <p className="small show-touch">
            Op een telefoon of iPad werkt de bladwijzer lastig. Gebruik daarvoor de computer, of plak hieronder de link of de paginabron.
          </p>
        </div>
        <details open={!!error}>
          <summary>Link of paginabron plakken</summary>
          <div className="stack">
            <p className="tiny muted">
              De route hieronder haalt de pagina via onze server op, wat niet overeenkomt met de gebruiksvoorwaarden van Funda — gebruik 'm alleen als de
              bladwijzer niet werkt.
            </p>
            <form
              className="url-bar"
              onSubmit={(e) => {
                e.preventDefault();
                load();
              }}
            >
              <input type="url" required placeholder="https://www.funda.nl/detail/koop/…" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Funda-link" />
              <PasteButton label="Plak" onPaste={(t) => setUrl(t.match(/https?:\/\/\S+/)?.[0] ?? t)} />
              <button className="accent" disabled={busy}>
                {busy ? <span className="spinner" /> : <>Start <I icon={ArrowRight} weight="bold" /></>}
              </button>
            </form>
            {error && (
              <p className="error small" role="alert">
                {error}
              </p>
            )}
            <div className="stack tight">
              <p className="small">
                <strong>Of via de paginabron:</strong> open de woning op Funda, <kbd>Ctrl</kbd>+<kbd>U</kbd>, alles kopiëren en hier plakken:
              </p>
              <textarea rows={3} value={html} onChange={(e) => setHtml(e.target.value)} placeholder="<!DOCTYPE html>…" />
              <div>
                <button disabled={!html || busy} onClick={() => load(true)}>
                  Uit paginabron halen
                </button>
              </div>
            </div>
          </div>
        </details>
    </WelcomeLayout>
  );
}

/** The welcome screens' frame: brand and content on the left, an interior photo on the right. */
export function WelcomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="welcome">
      <main className="panel">
        <div className="brand">
          <RulerMark size={34} />
          <span className="wordmark">furnuture</span>
        </div>
        {children}
      </main>
      <div className="art" aria-hidden />
    </div>
  );
}

export function Features() {
  return (
    <div className="features">
      {FEATURES.map((f) => (
        <p className="feature" key={f.title}>
          <strong>{f.title}</strong>
          {f.text}
        </p>
      ))}
    </div>
  );
}

const FEATURES: { title: string; text: string }[] = [
  { title: "Kamers uit Funda", text: "Foto's, m² en indeling van je nieuwe huis." },
  { title: "Lijst per kamer", text: "Plak een link uit elke webshop: foto, prijs en maten komen vanzelf." },
  { title: "Verbouwing gepland", text: "Klussen, offertes en een planning tot de verhuisdag." },
  { title: "Budget in beeld", text: "Inrichting en verbouwing samen, per kamer en per winkel." },
];

function BlankStart({ onBlank }: { onBlank: (photos: string[]) => void | Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const go = async (photos: string[]) => {
    setBusy(true);
    try {
      await onBlank(photos);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="row wrap-row">
        <button className="accent" disabled={busy} onClick={() => go([])}>
          {busy ? <span className="spinner" /> : "Leeg beginnen"}
        </button>
        <label className="btn">
          <I icon={Camera} /> Begin met foto&apos;s
          <input
            type="file"
            accept="image/*"
            multiple
            hidden
            disabled={busy}
            onChange={async (e) => {
              const files = [...(e.target.files ?? [])];
              if (!files.length) return;
              setBusy(true);
              go(await Promise.all(files.map((f) => fileToDataUrl(f))));
            }}
          />
        </label>
    </div>
  );
}

/**
 * A bookmarklet runs on funda.nl in the user's own browser, so Funda's bot protection
 * does not apply. It collects the photo URLs (also from the /media/foto/ page) and
 * opens this app with them in the URL hash (#import=…, read in app/page.tsx).
 */
function FundaBookmarklet() {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const code = `(async()=>{const A=${JSON.stringify(window.location.origin)};const re=/https?:\\/\\/cloud\\.funda\\.nl\\/valentina_media\\/[0-9\\/_x]+\\.(?:jpe?g|png|webp)/g;let h=document.documentElement.innerHTML;try{const u=location.href.split(/[?#]/)[0].replace(/\\/?$/,"/").replace(/media\\/foto\\/$/,"")+"media/foto/";h+=await(await fetch(u)).text()}catch(e){}const p=[...new Set(h.replace(/\\\\\\//g,"/").match(re)||[])];if(!p.length){alert("Geen foto's gevonden. Open eerst een woning op funda.nl.");return}location.href=A+"/#import="+encodeURIComponent(JSON.stringify({u:location.href,t:document.title,p}))})()`;
    // React refuses javascript: URLs in JSX, so set it directly.
    ref.current?.setAttribute("href", `javascript:${encodeURIComponent(code)}`);
  }, []);
  return (
    <a
      ref={ref}
      className="chip accent"
      onClick={(e) => {
        e.preventDefault();
        alert("Sleep deze knop naar je bladwijzerbalk en klik erop als je op een Funda-woning bent.");
      }}
    >
      <I icon={ArrowRight} size={14} /> Naar furnuture
    </a>
  );
}
