"use client";
/* Kokilaben's screen, live. The look is KokilabenView, and every rule is in core/home.ts.
   This file only listens to taps, runs the clock, calls the server and hands the view its values. */
import { useEffect, useReducer, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { P, cap, list, qty, rs, bigOf } from "@/core/catalogue";
import { addDays, indiaDay, longDay } from "@/core/dates";
import { MISSED, ONLY_ITEMS, WORKING, cartTotal, fresh, live, load, next, phrase, price, room, save, type Event, type Home, type Told } from "@/core/home";
import type { ToOwner } from "@/core/messages";
import { ARRIVES } from "@/core/stage";
import { plain } from "@/core/matcher";
import { MORE } from "@/core/products";
import { NOTES, replySounds, spokenReply } from "@/core/replies";
import { KokilabenView } from "@/ui/KokilabenView";
import { HomeSheet } from "./HomeSheet";
import { keeper } from "./keep";
import { ask, follow, homeCode, newId, post, store } from "./link";
import { listen, type Ear } from "./listen";
import { getVoice, hush, say, unlock } from "./say";
import { understand } from "./understand";
import { how } from "./how";

const ICON = { play: "M5 3l10 6-10 6z", stop: "M4 4h4v10H4zM10 4h4v10h-4z" };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export type OwnerProps = {
  today: string;
  page?: boolean; wide?: boolean;
  /** The home in the link, if two phones share one. */
  code?: string;
  note?: "cashews";
  /** On /both the two screens talk directly. */
  notify?: (told: Told) => void;
  incoming?: ToOwner | null;
};

export function KokilabenLive(props: OwnerProps) {
  const { page, wide, note, notify, incoming } = props;
  const ref = useRef<Home>(null as unknown as Home);
  ref.current ??= fresh(props.today, note);
  const shown = useRef(ref.current);
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const [today, setToday] = useState(props.today);
  const [beat, setBeat] = useState(0);
  const [loud, setLoud] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const code = useRef("");
  const ear = useRef<Ear | null>(null);
  /** Goes up whenever a tap makes an answer that is still on its way out of date. */
  const turn = useRef(0);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const keep = useRef<ReturnType<typeof keeper> | null>(null);
  /** "Start over" is still clearing the server. An order waits for it. */
  const clearing = useRef<Promise<unknown>>(Promise.resolve());
  const s = ref.current;

  const go = (ev: Event) => {
    const was = ref.current, now = (ref.current = next(was, ev));
    if (now === was) return now;
    if (code.current) { store.set(`rasoda:${code.current}`, save(now)); keep.current?.changed(); }
    draw();
    return now;
  };
  const later = (name: string, f: () => void, ms: number) => { clearTimeout(timers.current[name]); timers.current[name] = setTimeout(f, ms); };
  /** Finishes any highlight that is still showing. */
  const settle = () => { clearTimeout(timers.current.gone); clearTimeout(timers.current.fresh); go({ type: "goneSettled" }); go({ type: "freshSettled" }); };
  const quietEar = () => { turn.current++; ear.current?.cancel(); ear.current = null; setLoud(null); };

  /** Two phones share a code, or Rashi's page has been opened on this device. */
  const linked = () => !!props.code || ref.current.linked || !!store.get("rasoda:cook");
  /** On /both the home is only this browser's, but its orders still need a name of their own. */
  const shop = () => { if (!notify) return code.current; const kept = store.get("rasoda:both") ?? newId().slice(0, 18); store.set("rasoda:both", kept); return kept; };

  // Come back to the same screen after a refresh.
  useEffect(() => {
    const known = !!props.code || !!store.get("rasoda:home");
    code.current = homeCode(props.code);
    const kept = load(store.get(`rasoda:${code.current}`));
    const day = indiaDay();
    setToday(day);
    if (kept) ref.current = kept; else ref.current = fresh(day);
    if (note) {
      go({ type: "restart", today: day, note });
      // Taken once, so a refresh comes back to where she was.
      const url = new URL(location.href); url.searchParams.delete("note"); history.replaceState(history.state, "", url);
    }
    // What Rashi was told was once counted outside the screen.
    const told = Number(store.get(`rasoda:${code.current}:told`)) || 0;
    if (told > ref.current.toldTo) ref.current = { ...ref.current, toldTo: told };
    const open = () => { shown.current = ref.current; document.getElementById("rasoda-wait")?.remove(); setReady(true); draw(); };
    const mine = notify ? null : (keep.current = keeper(code.current, () => ref.current,
      (got) => { quietEar(); ref.current = { ...got, sheet: ref.current.sheet, query: ref.current.query }; store.set(`rasoda:${code.current}`, save(got)); draw(); },
      (left) => go({ type: "left", left })));
    // A home this device hasn't seen waits for the server. Otherwise she sees her own copy at once.
    const look = known ? mine?.pull() : undefined;
    if (kept || !look) open(); else void Promise.race([look, new Promise((r) => setTimeout(r, 3000))]).then(open);
    const back = () => { if (!document.hidden) void mine?.pull(); };
    document.addEventListener("visibilitychange", back);
    addEventListener("online", back);
    void getVoice();
    const all = timers.current;
    return () => { mine?.stop(); document.removeEventListener("visibilitychange", back); removeEventListener("online", back); quietEar(); hush(); Object.values(all).forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The date moves on if the page is left open past midnight.
  useEffect(() => { const t = setInterval(() => setToday(indiaDay()), 60_000); return () => clearInterval(t); }, []);

  // Every order goes through the server, tapped or silent. One that was on its way when the page closed is asked for again.
  const pending = ready ? s.pending?.id : undefined;
  useEffect(() => {
    const p = ref.current.pending;
    if (!pending || !p) return;
    const day = indiaDay();
    (async () => {
      try {
        await clearing.current;
        const r = await fetch("/api/order", { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(12_000), body: JSON.stringify({ id: p.id, home: shop(), lines: p.lines, expectedTotal: p.total }) });
        const got = await r.json();
        if (r.ok) go({ type: "ordered", id: p.id, lines: got.order.lines, total: got.order.total, today: day });
        else if (r.status === 409) go({ type: "repriced", id: p.id, lines: got.lines, left: got.left });
        else throw new Error();
      } catch { go({ type: "orderFailed", id: p.id }); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  // The order arrives, counted from when it was placed, also after a refresh.
  const coming = ready && !s.delivered && (s.mode === "placed" || (s.mode === "auto" && s.own)) ? s.placedAt : 0;
  useEffect(() => {
    if (!coming) return;
    const t = setTimeout(() => go({ type: "delivered" }), Math.min(ARRIVES, Math.max(0, coming + ARRIVES - Date.now())));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coming]);

  // An open sheet takes the focus, so the next Tab is inside it and not in the store behind it. Closing gives it back.
  const sheet = !ready ? "" : s.why ? "why" : s.sheet;
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!sheet) { if (opener.current?.isConnected) opener.current.focus({ preventScroll: true }); opener.current = null; return; }
    const box = document.querySelector<HTMLElement>('[role="dialog"], section[aria-label="Why"]');
    if (!box) return;
    if (!opener.current && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) opener.current = document.activeElement;
    box.tabIndex = -1;
    box.style.outline = "none";
    box.focus({ preventScroll: true });
  }, [sheet]);

  // Undo also cancels the order in the store. It keeps trying until that is done.
  const undone = ready ? s.toCancel : "";
  useEffect(() => {
    if (!undone) return;
    let over = false, t: ReturnType<typeof setTimeout>;
    const cancel = async () => {
      const got = await ask("/api/order", "DELETE", { home: shop(), id: undone });
      if (over) return;
      if (got) { go({ type: "cancelSent" }); void keep.current?.pull(); } else t = setTimeout(cancel, 3000);
    };
    void cancel();
    return () => { over = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [undone]);

  // What Rashi is told, once each and in order.
  const lastTold = ready ? (s.told.at(-1)?.n ?? 0) : 0;
  const telling = useRef(false);
  const tellRashi = async () => {
    if (telling.current || (!notify && !linked())) return;
    telling.current = true;
    for (;;) {
      const t = ref.current.told.find((x) => x.n > ref.current.toldTo);
      if (!t) break;
      if (notify) notify(t); else if ((await post(code.current, "cook", { type: t.type, ids: t.ids, gone: t.gone })) === "again") break;
      go({ type: "toldTo", n: t.n });
    }
    telling.current = false;
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (lastTold) void tellRashi(); }, [lastTold]);

  const receive = (m: ToOwner, seq?: number) => {
    const day = indiaDay();
    quietEar(); hush();
    // The same list gives the same order id on every phone, so it can't be ordered twice.
    go({ type: "incoming", id: seq ? `list-${seq}` : newId(), today: day, text: m.text, changes: m.changes, how: m.source, heardBy: m.heardBy, model: m.model, costPaise: m.costPaise, recording: m.audio, seq, join: !!notify });
  };
  useEffect(() => {
    if (!ready || notify || !linked()) return;
    return follow<ToOwner>(code.current, "owner", (all) => all.forEach((m) => receive(m.message, m.seq)), { from: Math.max(ref.current.seq, Number(store.get(`rasoda:${code.current}:owner:seq`)) || 0), tick: () => void tellRashi() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, props.code, s.linked]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready && incoming) receive(incoming); }, [ready, incoming]);

  // The bars move while she talks: with her voice if it is being recorded, or as drawn if the browser listens.
  useEffect(() => {
    if (!s.listening || calm()) return;
    const t = setInterval(() => setBeat((n) => n + 1), 150);
    return () => clearInterval(t);
  }, [s.listening]);
  useEffect(() => {
    if (!s.msg || s.msg === WORKING) return;
    const t = setTimeout(() => go({ type: "msgSettled" }), s.check.length ? 30_000 : 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.msg, s.lines]);

  /** Her words, spoken or typed, take the same path from here. */
  const heard = async (text: string, by: { heardBy: string; costPaise: number }) => {
    const mine = turn.current;
    go({ type: "heard", text });
    const [got] = await Promise.all([understand(text, live(ref.current), "owner"), new Promise((r) => setTimeout(r, 650))]);
    if (mine !== turn.current) return;
    go({ type: "understood", text, ...got, heardBy: by.heardBy, costPaise: got.costPaise + by.costPaise });
    later("gone", () => go({ type: "goneSettled" }), 2000);
    later("fresh", () => go({ type: "freshSettled" }), 2800);
  };
  const mic = () => {
    unlock();
    if (ref.current.listening) return ear.current?.stop();
    if (ref.current.pending) return;
    settle(); quietEar(); hush();
    go({ type: "listen" });
    const mine = turn.current, still = () => mine === turn.current;
    ear.current = listen({
      level: (n) => { if (!calm()) setLoud(n); },
      working: () => { if (still()) { setLoud(null); go({ type: "working" }); } },
      done: (h) => { if (still()) { ear.current = null; void heard(h.text, h); } },
      trouble: (why) => { if (still()) { ear.current = null; setLoud(null); go({ type: why }); } },
    });
  };
  /** A tap that ends whatever she was saying. */
  const tap = (ev: Event) => { unlock(); quietEar(); hush(); return go(ev); };
  const sound = (what: "note" | "reply", play: Parameters<typeof say>[0]) => {
    unlock();
    if (ref.current.playing === what) { hush(); return go({ type: "playing", what: "" }); }
    go({ type: "playing", what });
    void say(play, () => go({ type: "playing", what: "" }));
  };

  return <KokilabenView v={values()} />;

  /* The prototype's renderVals(), fed by the real state. */
  function values() {
    // A silent order shows nothing until it has really been placed.
    if (s.pending?.kind !== "auto") shown.current = s;
    const v = s.pending?.kind === "auto" ? shown.current : s;
    const blue = "#1D3FB8", card = v.mode === "card", cook = v.from === "cook";
    const now = live(v), names = v.placed.map((l) => P[l.productId].s);
    const gone = v.orig.filter((o) => !v.placed.some((l) => l.productId === o.productId)).map((o) => o.productId);
    const dal = v.placed.find((l) => l.productId === "dal");
    const q = plain(v.query.trim());
    const found = Object.keys(P).filter((id) => !q || P[id].n.toLowerCase().includes(q) || P[id].s.includes(q) || MORE[id].aliases.some((a) => plain(a).startsWith(q)));
    const words = phrase(v), sent = v.note?.text ?? "", example = Object.entries(NOTES).find(([, n]) => v.note?.how === "saved" && n.quote === sent);
    const tall = (i: number) => (loud === null ? 7 + Math.round(13 * Math.abs(Math.sin(beat * 0.9 + i * 1.3 + 0.8))) : 7 + Math.round(13 * Math.min(1, loud * (0.7 + 0.5 * Math.abs(Math.sin(beat * 0.9 + i * 1.3))))));
    return {
      rootStyle: `position:relative;box-sizing:border-box;overflow:hidden;background:#fff;color:#14161F;font-family:'Anek Latin','Anek Devanagari',system-ui,sans-serif;font-size:16px;${wide ? "width:100%;min-height:100vh;height:100vh" : page ? "width:100%;height:100dvh" : "width:390px;max-width:100%;height:844px"}`,
      scrollStyle: wide ? "height:100%;overflow-y:auto;display:flex;align-items:stretch;flex-wrap:wrap" : "height:100%;overflow-y:auto;scrollbar-width:none",
      fieldStyle: `box-sizing:border-box;background:${blue};${wide ? "flex:1 1 400px;max-width:100%;padding:8px 24px 28px;min-height:100%" : "padding:0 12px 16px"}`,
      storeStyle: `box-sizing:border-box;display:flex;flex-direction:column;gap:16px;${wide ? "flex:999 1 560px;min-width:0;padding:24px 28px 40px" : "padding:18px 16px 40px"}`,
      gridStyle: `display:grid;gap:18px 14px;grid-template-columns:repeat(auto-fill,minmax(${wide ? 168 : 150}px,1fr))`,
      autoStyle: `display:flex;flex-direction:column;gap:14px;color:#fff;padding:${wide ? "56px 0 40px" : "44px 6px 60px"}`,
      told: v.delivered ? "“Saamaan aa gaya.”" : "“Aa raha hai, 8 minute mein." + (gone.length ? " " + cap(gone.map((id) => P[id].s).join(", ")) + " nahi." : "") + "”",
      placedSub: rs(v.placedTotal) + (v.delivered ? ". Demo time is sped up." : ". Arriving in 8 minutes."),
      offerText: dal ? `Toor dal, ${qty("dal", dal.packs)}, ${rs(price(v, "dal") * dal.packs)}. At most once a week.` : "",
      autoTitle: `Dal is on its way. ${rs(v.placedTotal)}.`,
      dateText: longDay(addDays(today, 7 * (v.week - 1))),
      autoQuote: `Rashi: “${sent}”`, whyNote: how(v).note,
      typing: v.typing, typed: v.typed, typeNote: v.typeNote, typeHint: words,
      typeRowStyle: "box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:8px 8px 8px 14px;margin-top:2px;border:1.5px solid #1D3FB8;border-radius:14px;background:#fff;color:#14161F",
      onType: (e: ChangeEvent<HTMLInputElement>) => go({ type: "typed", text: e.target.value }),
      sendTyped: (e: FormEvent) => { e.preventDefault(); const text = ref.current.typed.trim(); if (text && !ref.current.pending) { settle(); quietEar(); void heard(text.slice(0, 300), { heardBy: "typed", costPaise: 0 }); } },
      isCard: card, isPlaced: v.mode === "placed", isWaiting: v.mode === "waiting", isAuto: v.mode === "auto", isCancelled: v.mode === "cancelled",
      fromCook: cook,
      cardTitle: cook ? "Rashi, your cook, sent a voice note" : "Your cart",
      cardSub: cook ? "Your cart is ready." : "Ready when you are.",
      quote: `“${sent}”`, playIcon: v.playing === "note" ? ICON.stop : ICON.play, replyIcon: v.playing === "reply" ? ICON.stop : ICON.play,
      play: () => sound("note", example ? { text: example[1].spoken, files: [`note-${example[0]}`] } : { text: sent, tapes: v.tapes }),
      playReply: () => sound("reply", v.delivered ? { text: spokenReply("delivered"), files: replySounds("delivered"), ask: { reply: "delivered", gone: [] } } : { text: spokenReply("coming", gone), files: replySounds("coming", gone), ask: { reply: "coming", gone } }),
      lines: v.lines.map((l) => ({
        art: P[l.productId].art, label: P[l.productId].n + ", " + qty(l.productId, l.packs), price: rs(price(v, l.productId) * l.packs), packs: l.packs, reason: l.flash ?? l.reason,
        open: v.open === l.productId && !l.gone,
        rowStyle: `display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:8px 0;border:0;font:inherit;text-align:left;cursor:pointer;color:#14161F;background:${l.fresh ? "#FFF3C4" : "transparent"};border-radius:${l.fresh ? "10px" : "0"};opacity:${l.gone ? 0.85 : 1};transition:background .3s`,
        nameStyle: `font-size:17px;line-height:21px;font-weight:600;text-decoration:${l.gone ? "line-through" : "none"}`,
        whyStyle: "font-size:14px;line-height:18px;color:#565B6B",
        toggle: () => { if (!l.gone) go({ type: "toggle", id: l.productId }); },
        less: () => go({ type: "packs", id: l.productId, packs: l.packs - 1 }), more: () => go({ type: "packs", id: l.productId, packs: l.packs + 1 }), drop: () => go({ type: "drop", id: l.productId }),
      })),
      listening: v.listening, notListening: !v.listening,
      bars: [0, 1, 2, 3].map((i) => ({ style: `display:block;width:4px;border-radius:2px;background:#fff;height:${v.listening ? tall(i) : 8}px` })),
      micRowStyle: `display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:8px 10px;margin-top:2px;border:1.5px solid ${v.listening ? blue : "#C9CCD6"};border-radius:14px;background:${v.heard ? "#FFF3C4" : "#fff"};color:#14161F;font:inherit;cursor:pointer`,
      micDotStyle: `flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:${v.listening ? blue : "#ECEFFF"}`,
      micTop: v.msg ? v.msg : v.listening ? "Listening. Tap when you finish." : v.heard ? "You said" : "Change anything? Say",
      micMain: v.listening ? "Your voice is turned into text, not saved." : "“" + (v.heard || words) + "”",
      micTopStyle: `font-size:${v.listening ? 16 : 14}px;line-height:20px;font-weight:${v.listening ? 700 : 500};color:${v.listening ? "#14161F" : "#565B6B"}`,
      micMainStyle: `font-size:${v.listening ? 14 : 16}px;line-height:20px;font-weight:${v.listening ? 400 : 600};color:${v.listening ? "#565B6B" : "#14161F"}`,
      mic, order: () => tap({ type: "order", id: newId() }), orderText: "Order " + rs(cartTotal(v)),
      laterText: cook ? "Not now" : "Empty cart",
      notNow: () => tap({ type: "notNow" }),
      reopen: () => tap({ type: "reopen" }),
      placedTitle: cap(list(names)) + (v.delivered ? " delivered." : (names.length === 1 && !/s$/.test(names[0]) ? " is" : " are") + " on the way."),
      offer: v.offer, always: () => tap({ type: "always" }), keepAsking: () => tap({ type: "keepAsking" }),
      canSkip: v.mode === "placed" && !v.offer && !v.ended && !v.own,
      savedText: v.rules.length ? "Next time she asks, dal will just come." : "Okay. You'll be asked every time.",
      savedStyle: `margin:4px 4px 0;font-size:17px;line-height:23px;color:#fff;display:${v.offered ? "block" : "none"}`,
      nextWeek: () => tap({ type: "nextWeek", id: newId(), today: indiaDay() }),
      undo: () => tap({ type: "undo" }),
      canStop: !v.stopped, stopped: v.stopped, stopRule: () => tap({ type: "stopRule" }),
      menuText: notify ? "Start over" : "Menu",
      openMenu: () => { if (notify) { settle(); tap({ type: "restart", today: indiaDay() }); clearing.current = ask(`/api/state/${shop()}`, "DELETE"); return; } quietEar(); if (ref.current.listening) go({ type: "stopListening" }); go({ type: "sheet", sheet: "menu" }); },
      sheet: v.sheet && !notify ? <HomeSheet sheet={v.sheet} code={code.current} linked={v.linked} own={v.own} go={(sheet) => go({ type: "sheet", sheet })}
        onLink={() => go({ type: "linked" })} onOwn={() => go({ type: "own" })} onAgain={(again) => { unlock(); go({ type: "again", lines: again }); }}
        onClear={() => { settle(); tap({ type: "restart", today: indiaDay() }); clearing.current = ask(`/api/state/${code.current}`, "DELETE"); }} /> : null,
      why: v.why, openWhy: () => go({ type: "why", open: true }), closeWhy: () => go({ type: "why", open: false }),
      whyRows: how(v).rows,
      query: v.query, search: (e: ChangeEvent<HTMLInputElement>) => go({ type: "search", text: e.target.value }), noMatch: !found.length,
      storeMic: !card,
      storeMicStyle: `flex:none;width:50px;height:50px;border:0;border-radius:14px;background:${blue};display:grid;place-items:center;cursor:pointer`,
      storeMicText: v.msg && !v.listening ? (v.msg === MISSED || v.msg === ONLY_ITEMS || v.check.length ? `${v.msg} “${words}”` : v.msg) : v.listening ? "Listening. Tap when you finish." : v.heard ? "You said “" + v.heard + "”" : "Or tap the mic and say what you need: “" + words + "”",
      products: found.map((id) => {
        const name = bigOf(id) === id ? P[id].n : `${P[id].n}, ${P[id].pk}`; // Two sizes of milk are two buttons, so each says which.
        const n = card ? (now.find((l) => l.productId === id)?.packs ?? 0) : 0, none = !n && room(v, id) < 1;
        return {
          n: P[id].n, pk: P[id].pk, price: rs(price(v, id)), art: P[id].art, add: () => { unlock(); go({ type: "add", id }); },
          addText: none ? "Out of stock" : n ? n + " in cart" : "Add", addLabel: none ? `${P[id].n}, out of stock` : n ? `${P[id].n}, ${n} in cart. Add one more` : `Add ${name}`,
          name, mark: !!P[id].mark, count: n, less: () => { unlock(); go({ type: "packs", id, packs: n - 1 }); }, more: () => { unlock(); go({ type: "packs", id, packs: n + 1 }); }, full: n >= room(v, id),
          addStyle: `min-height:44px;min-width:64px;padding:0 10px;border-radius:12px;font:inherit;font-size:${n || none ? 14 : 16}px;font-weight:700;white-space:nowrap;cursor:pointer;border:1.5px solid ${none ? "#C9CCD6" : blue};background:${n ? blue : "#fff"};color:${none ? "#565B6B" : n ? "#fff" : blue}`,
        };
      }),
    };
  }
}
