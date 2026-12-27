"use client";
/* The Menu sheet: Rashi's link, past orders, this home on another phone, and Start over.
   It looks like the "How AI made this order" sheet. */
import { useEffect, useState, type CSSProperties } from "react";
import { P, qty, rs } from "@/core/catalogue";
import type { Home } from "@/core/home";
import { STAGE, stageOf } from "@/core/stage";
import { ask } from "./link";

type Past = { id: string; total: number; placedAt: string; cancelled: boolean; lines: { productId: string; packs: number }[] };
type Props = {
  sheet: Exclude<Home["sheet"], "">; code: string; linked: boolean; own: boolean;
  go: (sheet: Home["sheet"]) => void; onLink: () => void; onOwn: () => void; onAgain: (lines: Past["lines"]) => void; onClear: () => void;
};

const blue = "#1D3FB8", grey = "#565B6B";
const solid: CSSProperties = { width: "100%", minHeight: 52, border: 0, borderRadius: 14, background: blue, color: "#FFFFFF", font: "inherit", fontSize: 18, fontWeight: 700, cursor: "pointer" };
const line: CSSProperties = { ...solid, background: "#FFFFFF", color: blue, border: `1.5px solid ${blue}` };
const quiet: CSSProperties = { alignSelf: "center", minHeight: 48, padding: "0 12px", border: 0, background: "transparent", color: "#14161F", font: "inherit", fontSize: 16, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer" };
const text: CSSProperties = { margin: 0, fontSize: 16, lineHeight: "22px", color: grey };
const NONE = "Can't reach your home right now. Try again.";

export function HomeSheet(p: Props) {
  const title = { menu: "Your home", rashi: "Rashi's phone", orders: "Past orders", phone: "Open on another phone", clear: "Start over?" }[p.sheet];
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") p.go(""); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 1, background: "rgba(12,18,48,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <section role="dialog" aria-modal="true" aria-label={title} style={{ boxSizing: "border-box", width: "100%", maxWidth: 520, maxHeight: "92%", overflowY: "auto", background: "#FFFFFF", borderRadius: "22px 22px 0 0", padding: "22px 20px 16px", color: "#14161F", display: "flex", flexDirection: "column", gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 24, lineHeight: "28px", fontWeight: 700 }}>{title}</h2>
        {p.sheet === "menu" && <Menu {...p} />}
        {p.sheet === "rashi" && <Rashi {...p} />}
        {p.sheet === "orders" && <Orders {...p} />}
        {p.sheet === "phone" && <Phone code={p.code} />}
        {p.sheet === "clear" && (<>
          <p style={text}>This clears your cart, your rules and your past orders.{p.linked ? " Rashi's link still works." : ""} It can&apos;t be undone.</p>
          <button type="button" style={solid} onClick={p.onClear}>Yes, start over</button>
        </>)}
        <button type="button" style={p.sheet === "menu" ? solid : line} onClick={() => p.go(p.sheet === "menu" ? "" : "menu")}>{p.sheet === "menu" ? "Close" : "Back"}</button>
      </section>
    </div>
  );
}

function Row({ name, sub, go }: { name: string; sub: string; go: () => void }) {
  return (
    <button type="button" onClick={go} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", minHeight: 62, padding: "8px 0", border: 0, borderBottom: "1px solid #E7E8EC", background: "transparent", color: "#14161F", font: "inherit", textAlign: "left", cursor: "pointer" }}>
      <span style={{ display: "flex", flexDirection: "column" }}><span style={{ fontSize: 17, lineHeight: "21px", fontWeight: 600 }}>{name}</span><span style={{ fontSize: 14, lineHeight: "18px", color: grey }}>{sub}</span></span>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={blue} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </button>
  );
}
function Menu({ go, linked, own }: Props) {
  return (
    <div>
      <Row name={own ? "Rashi's phone" : "Add Rashi's phone"} sub={linked ? "See or replace her link" : "Her voice notes become your cart"} go={() => go("rashi")} />
      <Row name="Past orders" sub="Order the same again" go={() => go("orders")} />
      <Row name="Open on another phone" sub="Your cart and orders, wherever you are" go={() => go("phone")} />
      <Row name="Start over" sub={own ? "Clear this home" : "Go back to the example"} go={() => go("clear")} />
    </div>
  );
}

function Share({ url, note, onUse }: { url: string; note: string; onUse?: () => void }) {
  const [done, setDone] = useState("");
  const copy = async () => {
    onUse?.();
    try { await navigator.clipboard.writeText(url); setDone("Copied"); } catch { setDone("Press and hold the link to copy it"); }
  };
  const share = async () => {
    onUse?.();
    try { await navigator.share({ text: note, url }); } catch { /* She closed it. */ }
  };
  const can = typeof navigator !== "undefined" && !!navigator.share;
  return (<>
    <p style={{ margin: 0, padding: "12px 14px", borderRadius: 14, background: "#ECEFFF", fontSize: 15, lineHeight: "20px", overflowWrap: "anywhere", userSelect: "all" }}>{url}</p>
    {can && <button type="button" style={solid} onClick={share}>Send the link</button>}
    <button type="button" style={can ? line : solid} onClick={copy} aria-live="polite">{done || "Copy the link"}</button>
  </>);
}

function Rashi({ code, onLink, onOwn }: Props) {
  const [got, setGot] = useState<{ link: string; opened: boolean } | null>(null);
  const [bad, setBad] = useState(false), [sure, setSure] = useState(false);
  const make = async (replace: boolean) => {
    setBad(false);
    const r = await ask<{ link: string; opened: boolean }>(`/api/link/${code}`, "POST", { replace });
    if (r?.status !== 200) return setBad(true);
    setGot(r.body); setSure(false); onLink();
    if (r.body.opened) onOwn();
  };
  useEffect(() => { void make(false); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  const waiting = got && !got.opened ? got.link : "";
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(async () => {
      const r = await ask<{ link: string | null; opened: boolean }>(`/api/link/${code}`);
      if (r?.status === 200 && r.body.link && r.body.opened) { setGot({ link: r.body.link, opened: true }); onOwn(); }
    }, 2000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting]);
  if (bad) return (<><p role="alert" style={text}>{NONE}</p><button type="button" style={solid} onClick={() => void make(false)}>Try again</button></>);
  if (!got) return <p style={text}>Making her link.</p>;
  if (sure) return (<>
    <p style={text}>The link Rashi has now will stop working at once. Send her the new one.</p>
    <button type="button" style={solid} onClick={() => void make(true)}>Yes, make a new link</button>
  </>);
  return (<>
    <p style={text}>Send this to Rashi. She opens it, taps the mic and says what has run out. It can only send you lists. It can&apos;t order.</p>
    <Share url={`${location.origin}/cook?h=${got.link}`} note="राशि, इस लिंक से रसोड़ा खोलो।" onUse={onOwn} />
    <p role="status" style={{ ...text, fontWeight: 600, color: got.opened ? "#0B6B3A" : "#14161F" }}>{got.opened ? "Rashi's phone is linked." : "Waiting for Rashi to open it."}</p>
    <button type="button" style={quiet} onClick={() => setSure(true)}>Make a new link</button>
  </>);
}

function Phone({ code }: { code: string }) {
  return (<>
    <p style={text}>This link is the key to your home. Anyone who has it can see your orders and place new ones, so keep it to yourself. Save it too: it brings everything back if you change phones.</p>
    <Share url={`${location.origin}/?h=${code}`} note="My Rasoda" />
  </>);
}

function Orders({ code, onAgain }: Props) {
  const [all, setAll] = useState<Past[] | null>(null), [bad, setBad] = useState(false), [now, setNow] = useState(Date.now());
  const read = async () => {
    setBad(false);
    const r = await ask<{ orders: Past[] }>(`/api/orders/${code}`);
    if (r?.status === 200) setAll(r.body.orders); else setBad(true);
  };
  useEffect(() => { void read(); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  if (bad) return (<><p role="alert" style={text}>{NONE}</p><button type="button" style={solid} onClick={() => void read()}>Try again</button></>);
  if (!all) return <p style={text}>Getting your orders.</p>;
  if (!all.length) return <p style={text}>No orders yet. The first one will show here.</p>;
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>
      {all.map((o) => (
        <li key={o.id} style={{ display: "flex", flexDirection: "column", gap: 6, padding: "12px 0", borderBottom: "1px solid #E7E8EC" }}>
          <span style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 17, lineHeight: "21px", fontWeight: 600 }}>
            <span>{new Date(o.placedAt).toLocaleString("en-GB", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" })}</span><span>{rs(o.total)}</span>
          </span>
          <span style={{ fontSize: 15, lineHeight: "20px", color: grey }}>{o.lines.map((l) => `${P[l.productId].n}, ${qty(l.productId, l.packs)}`).join(" · ")}</span>
          <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <span style={{ fontSize: 15, lineHeight: "20px", fontWeight: 600 }}>{o.cancelled ? "Cancelled" : STAGE[stageOf(Date.parse(o.placedAt), now)]}</span>
            <button type="button" onClick={() => onAgain(o.lines)} aria-label={`Order again, ${rs(o.total)}`} style={{ ...line, width: "auto", minHeight: 44, padding: "0 14px", fontSize: 16 }}>Order again</button>
          </span>
        </li>
      ))}
    </ul>
  );
}
