"use client";
/* Rashi's screen, live. The look is RashiView, and every rule is in core/cook.ts. */
import { useEffect, useReducer, useRef, useState } from "react";
import { P, qty } from "@/core/catalogue";
import { cookLoad, cookNext, cookSave, cookSent, cookStart, type Cook, type CookEvent, type Step } from "@/core/cook";
import type { ToCook, ToOwner } from "@/core/messages";
import { NOTICE, replySounds, spokenCheck, spokenList, spokenMissing, spokenOff, spokenReply, type Reply } from "@/core/replies";
import { RashiView } from "@/ui/RashiView";
import { BadLink } from "./BadLink";
import { follow, homeCode, post, store } from "./link";
import { listen, type Ear } from "./listen";
import { getVoice, hush, say, unlock } from "./say";
import { understand } from "./understand";

const PIC: Partial<Record<Step, { w: number; box: string; line: number; p: string; f: string }>> & { sent: { w: number; box: string; line: number; p: string; f: string } } = {
  sent: { w: 150, box: "0 0 100 100", line: 7, p: "M10 52L90 12L62 90L46 60z M46 60L90 12", f: "" },
  coming: { w: 225, box: "0 0 150 100", line: 7, p: "M36 90a13 13 0 1 0 0-26a13 13 0 1 0 0 26z M116 90a13 13 0 1 0 0-26a13 13 0 1 0 0 26z M49 78h30c8 0 9-9 12-16l5-10 M103 78c-1-12-6-30-13-52h-13 M54 56h36", f: "M14 20h40v30H14z" },
  delivered: { w: 150, box: "0 0 100 100", line: 9, p: "M14 54l24 24L86 24", f: "" },
  later: { w: 150, box: "0 0 100 100", line: 7, p: "M50 90a40 40 0 1 0 0-80a40 40 0 1 0 0 80z M50 26v26l17 11", f: "" },
  cancelled: { w: 150, box: "0 0 100 100", line: 9, p: "M16 16l68 68M84 16L16 84", f: "" },
  unseen: { w: 150, box: "0 0 100 100", line: 7, p: "M10 42c20 30 60 30 80 0 M22 56l-8 12 M41 65l-4 14 M59 65l4 14 M78 56l8 12", f: "" },
};
const SAY: Partial<Record<Step, string>> = { sent: "कोकिलाबेन को भेज दिया।", coming: "आ रहा है।", delivered: "सामान आ गया।", cancelled: "दाल अब नहीं आ रही।", later: "अभी नहीं। कोकिलाबेन बाद में देखेंगी।", unseen: "कोकिलाबेन ने अभी देखा नहीं है।" };
const lines = (s: Cook) => s.ids.map(([productId, packs]) => ({ productId, packs }));
/** What she is about to send, in words: what is needed, what comes off, and what the store doesn't have. */
const checked = (s: Cook) => [...(s.ids.length ? [spokenList(lines(s))] : []), ...(s.gone.length ? [spokenOff(s.gone)] : []), ...(s.missing.length ? [spokenMissing(s.missing)] : []), ...(s.check.length ? [spokenCheck(s.check)] : [])].join(" ");
/** Below this height the screen shrinks to fit, so no button is ever cut off. */
const TALL = 720;

export type CookProps = {
  page?: boolean; code?: string;
  /** Begin with Rashi's first note already sent, as /both does. */
  sent?: boolean;
  /** On /both the two screens talk directly. */
  notify?: (list: ToOwner) => void;
  replies?: ToCook[];
};

const asText = (audio: Blob) => new Promise<string | null>((done) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.onerror = () => done(null); r.readAsDataURL(audio); });

export function RashiLive({ page, code: asked, sent, notify, replies }: CookProps) {
  const ref = useRef<Cook>(null as unknown as Cook);
  ref.current ??= sent ? cookSent(0) : cookStart();
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const [ready, setReady] = useState(false);
  const [beat, setBeat] = useState(0);
  const [level, setLevel] = useState<number | null>(null);
  const [loud, setLoud] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [ended, setEnded] = useState(false);
  const code = useRef("");
  const ear = useRef<Ear | null>(null), turn = useRef(0), note = useRef<Blob | undefined>(undefined);
  /** She has no text box, so when the server can't hear her the phone's own listening takes the next try. */
  const own = useRef(false);
  /** How many answers from the other half of /both have been used. */
  const used = useRef(0);
  const s = ref.current;

  const go = (ev: CookEvent) => {
    const was = ref.current, now = (ref.current = cookNext(was, ev));
    if (now === was) return;
    if (code.current) store.set(`rasoda:${code.current}:cook`, cookSave(now));
    draw();
  };
  const speak = () => {
    const now = ref.current, step = now.step as Reply | "check" | "unsold" | "late" | "absent" | "dish", missing = now.missing, off = now.gone;
    if (step === "late" || step === "absent" || step === "dish") { setLoud(true); return void say({ text: NOTICE[step], ask: { notice: step } }, () => setLoud(false)); }
    if (step !== "check" && step !== "unsold" && !SAY[step as Step] && step !== "missed") return;
    setLoud(true);
    void say(step === "unsold" ? { text: spokenMissing(missing), ask: { missing } } : step === "check" ? { text: checked(now), ask: { lines: lines(now), off, missing, check: now.check } } : { text: spokenReply(step, now.gone), files: replySounds(step, now.gone), ask: { reply: step, gone: now.gone } }, () => setLoud(false));
  };

  useEffect(() => {
    code.current = homeCode(asked);
    // Tells Kokilaben's page on this device that there is a cook to listen to.
    if (!asked) store.set("rasoda:cook", "1");
    const kept = cookLoad(store.get(`rasoda:${code.current}:cook`));
    ref.current = kept ?? (sent ? cookSent(Date.now()) : cookStart());
    setReady(true);
    void getVoice();
    const fit = () => setZoom(page ? Math.min(1, innerHeight / TALL) : 1);
    fit();
    addEventListener("resize", fit);
    return () => { removeEventListener("resize", fit); turn.current++; ear.current?.cancel(); hush(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answered = (all: ToCook[]) => {
    let news = false;
    for (const r of all) {
      const was = ref.current;
      go({ type: "reply", reply: r, now: Date.now() });
      // A change to the list is only shown. Saying each one aloud would never end.
      if (r.type !== "cart" && ref.current !== was && ref.current.held === was.held) news = r.type !== "restart";
    }
    if (news) speak();
  };
  useEffect(() => {
    if (!ready || notify) return;
    const known = !!store.get(`rasoda:${code.current}:cook`);
    // A phone that has only just joined doesn't replay old answers.
    return follow<ToCook>(code.current, "cook", (all, first) => { if (!first || known) answered(all.map((m) => m.message)); }, { ended: () => setEnded(true) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready && replies && replies.length > used.current) { const more = replies.slice(used.current); used.current = replies.length; answered(more); } }, [replies, ready]);

  // Not seen after 5 minutes.
  useEffect(() => {
    const t = setInterval(() => { const was = ref.current.step; go({ type: "clock", now: Date.now() }); if (ref.current.step !== was) speak(); }, 2000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (s.step !== "listening" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setBeat((n) => n + 1), 150);
    return () => clearInterval(t);
  }, [s.step]);
  // The bar runs down for 5 seconds. Doing nothing sends the list.
  const checking = s.step === "check", said = s.said;
  useEffect(() => {
    if (!checking) return;
    const t = setInterval(() => go({ type: "tick" }), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checking, said]);
  const over = checking && s.left === 0;
  useEffect(() => { if (over) void send(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [over, said]);

  const send = async () => {
    const list = ref.current.said, mine = turn.current;
    if (!list) return;
    const message: ToOwner = { type: "list", ...list, audio: note.current && note.current.size < 2_000_000 ? await asText(note.current) : null };
    let ok = true;
    if (notify) notify(message);
    else {
      ok = false;
      for (let i = 0; i < 3 && !ok; i++) {
        if (i) await new Promise((r) => setTimeout(r, 1000));
        if (mine !== turn.current) return;
        const got = await post(code.current, "owner", message);
        if (got === "bad") return setEnded(true);
        ok = got === "ok";
      }
    }
    if (mine !== turn.current) return;
    // "Sent" is only ever shown once it has really gone.
    go(ok ? { type: "sent", now: Date.now() } : { type: "missed" });
    speak();
  };

  const mic = () => {
    unlock();
    if (ref.current.step === "listening") return ear.current?.stop();
    turn.current++; ear.current?.cancel(); hush(); setLoud(false); setLevel(null);
    note.current = undefined;
    go({ type: "talk" });
    const mine = turn.current, still = () => mine === turn.current;
    ear.current = listen({
      browser: own.current,
      level: setLevel,
      working: () => { if (still()) go({ type: "working" }); },
      done: async (h) => {
        if (!still()) return;
        go({ type: "working" });
        const got = await understand(h.text, ref.current.list.map(([productId, packs]) => ({ productId, packs })), "cook");
        if (!still()) return;
        note.current = h.audio;
        go({ type: "heard", said: { text: h.text, changes: got.changes, source: got.how, model: got.model, heardBy: h.heardBy, costPaise: got.costPaise + h.costPaise } });
        speak();
      },
      trouble: (why) => { if (still()) { own.current = why === "busy" && !own.current; go({ type: why === "refused" ? "blocked" : "missed" }); speak(); } },
    });
  };

  return ended ? <BadLink cook /> : <RashiView v={values()} />;

  /* The prototype's renderVals(), fed by the real state. */
  function values() {
    const on = s.step === "listening", talk = on || ["idle", "working", "missed", "unsold", "late", "absent", "dish", "blocked"].includes(s.step), check = s.step === "check", go_ = s.step === "coming", here = s.step === "delivered";
    const all: [string, number][] = [...s.ids, ...(go_ || check || s.step === "sent" ? s.gone : []).map((id) => [id, 0] as [string, number])], n = Math.max(1, all.length);
    const now = s.list.length ? s.list : s.way;
    const size = n === 1 ? 130 : n === 2 ? (check ? 132 : 100) : n > 6 || (n > 3 && !talk && !check) ? 50 : 78, tight = size === 50, pic = PIC[s.step] ?? PIC.sent;
    const still = typeof matchMedia !== "undefined" && ready && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wave = (i: number) => Math.abs(Math.sin(beat * 0.8 + i * 1.1 + 0.7)), tall = (i: number) => 34 + Math.round(90 * (level === null || still ? wave(i) : Math.min(1, level * (0.6 + 0.6 * wave(i)))));
    // The pictures already show a long list, so the words only add what they can't.
    const brief = check && n > 6 && s.check.length > 0;
    const words = brief ? spokenCheck(s.check) : check ? [...(s.ids.length ? [spokenList(lines(s))] : []), ...(s.gone.length ? [spokenOff(s.gone)] : [])].join(" ") : (SAY[s.step] ?? "");
    return {
      frame: page ? `width:100%;max-width:480px;margin:0 auto;height:${zoom < 1 ? `calc(100dvh / ${zoom.toFixed(3)});zoom:${zoom.toFixed(3)}` : "100dvh"};` : "width:390px;max-width:100%;height:844px;",
      ground: go_ ? "#0B6B3A" : "#FFC93C", ink: go_ ? "#FFFFFF" : "#14161F", picW: tight ? pic.w / 2 : pic.w, picH: tight ? 75 : 150, picBox: pic.box, picLine: pic.line, pic: pic.p, picFill: pic.f,
      talk, listening: on, idle: talk && !on, shows: !talk, checking: check, after: !talk && !check,
      talkText: on ? "सुन रही हूँ" : ({ working: "एक सेकंड", missed: "फिर से बोलिए", unsold: spokenMissing(s.missing), late: NOTICE.late, absent: NOTICE.absent, dish: NOTICE.dish, blocked: "माइक चालू कीजिए" } as Partial<Record<Step, string>>)[s.step] ?? "बोलिए", micLabel: on ? "बोलना हो गया" : "बोलिए",
      mic, again: mic, hear: () => { unlock(); speak(); },
      talkStyle: talk && now.length ? "justify-content:flex-start;gap:26px;min-height:0;overflow-y:auto" : "justify-content:center;gap:36px", talkTextStyle: talk && now.length ? "font-size:38px;line-height:48px" : "font-size:52px;line-height:64px",
      now: now.length ? { title: s.list.length ? "अभी की लिस्ट" : "आ रहा है", items: now.map(([id, k]) => ({ art: P[id].art, h: P[id].h, q: qty(id, k) })) } : null,
      micStyle: `flex:none;width:${now.length ? 190 : 290}px;height:${now.length ? 190 : 290}px;${now.length ? "margin-top:20px;" : ""}border:0;border-radius:50%;background:#1D3FB8;display:grid;place-items:center;cursor:pointer;box-shadow:0 0 0 ${on ? 20 : 0}px rgba(29,63,184,.28)`,
      bars: [0, 1, 2, 3, 4].map((i) => ({ style: `display:block;width:16px;border-radius:8px;background:#fff;height:${on ? tall(i) : 40}px` })),
      items: all.map(([id, k]) => ({
        art: P[id].art, h: P[id].h, q: k ? qty(id, k) : "नहीं", no: !k, size, imgStyle: `display:block;opacity:${k ? 1 : 0.35}`,
        style: `box-sizing:border-box;min-width:0;background:#fff;border-radius:24px;padding:${tight ? "8px 4px 6px" : "18px 4px 16px"};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${tight ? 0 : 4}px;color:#14161F`,
      })),
      // A long list can scroll, so "गलत है" always stays on screen.
      itemsStyle: `display:grid;gap:12px;grid-template-columns:repeat(${Math.min(n, 3)},minmax(0,1fr));${n > 2 ? "" : check ? "min-height:300px" : "min-height:200px"}${n > 3 ? "min-height:120px;overflow-y:auto" : ""}`,
      say: words, sub: go_ ? "8 मिनट में" + (s.gone.length ? "। " + s.gone.map((id) => P[id].h).join(", ") + " नहीं।" : "।") : check ? [...(s.missing.length ? [spokenMissing(s.missing)] : []), ...(s.check.length && !brief ? [spokenCheck(s.check)] : [])].join(" ") : "", sayStyle: `font-size:${go_ ? 52 : here ? 44 : check ? (n > 6 ? 22 : 26) : 32}px;line-height:${go_ ? 62 : here ? 54 : check ? (n > 6 ? 30 : 36) : 42}px;font-weight:${check ? 700 : 800};text-align:left`,
      waves: loud ? "M15 9.2a4 4 0 0 1 0 5.6M17.6 6.6a7.6 7.6 0 0 1 0 10.8" : "M15 9.2a4 4 0 0 1 0 5.6",
      barStyle: `height:100%;border-radius:7px;background:#14161F;width:${(s.left / s.total) * 100}%;transition:width .9s linear`,
      wrong: mic,
    };
  }
}
