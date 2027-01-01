"use client";
/* Rashi's screen on the real Zepto. The look is the app's RashiView, unchanged. */
import { useEffect, useRef, useState } from "react";
import { RashiView } from "@/ui/RashiView";
import { listen, type Ear } from "../listen";
import { say, unlock } from "../say";
import { NOTICE } from "@/core/replies";
import { ask, drawing, ZEPTO, type FromCook, type Got, type Reply, type Shop } from "./shared";

const WAIT = 6;
const TICK = { w: 150, box: "0 0 100 100", line: 9, p: "M14 54l24 24L86 24" };
const SEND = { w: 150, box: "0 0 100 100", line: 7, p: "M10 52L90 12L62 90L46 60z M46 60L90 12" };

export function ZeptoCook({ send, reply, shop = ZEPTO }: { send: (note: FromCook) => void; reply?: Reply | null; shop?: Shop }) {
  const [step, setStep] = useState<"idle" | "listening" | "working" | "missed" | "check" | "sent">("idle");
  const [note, setNote] = useState<FromCook | null>(null);
  const [wait, setWait] = useState(WAIT);
  const ear = useRef<Ear | null>(null);
  const [asked, setAsked] = useState(false);

  const found = (note?.got.items ?? []).filter((i) => i.product);
  const name = (i: { name: string; hindi?: string }) => drawing(i.name, i.hindi).hindi;
  const absent = (note?.got.items ?? []).filter((i) => !i.product).map(name);
  const unfound = absent.length ? `${absent.join(", ")} नहीं मिला।` : "";
  // The answer to the note on screen. One for an older note is ignored.
  const back = step === "sent" && reply && reply.no === note?.no ? reply : null;
  const left = found.filter((i) => back?.left.includes(i.id)).map(name);
  const answer = !back ? "" : back.added.length ? "कार्ट में डाल दिया" : "अभी कार्ट में नहीं डाला";
  const dropped = back?.added.length && left.length ? `${left.join(", ")} नहीं डाला।` : "";
  const words = back ? [answer, dropped].filter(Boolean).join("। ") : [found.map(name).join(", "), unfound].filter(Boolean).join("। ");
  const speak = () => say({ text: words });
  const mic = () => {
    unlock();
    if (step === "listening") return ear.current?.stop();
    setNote(null); setAsked(false); setStep("listening");
    ear.current = listen({
      working: () => setStep("working"),
      trouble: () => setStep("missed"),
      done: async (h) => {
        setStep("working");
        const got: Got | null = await ask(shop, h.text).catch(() => null);
        if (got?.stopped?.startsWith("Which dish")) { setAsked(true); say({ text: NOTICE.dish }); return setStep("missed"); }
        if (!got || got.compare || got.stopped || !got.items.some((i) => i.product)) return setStep("missed");
        setNote({ no: Date.now(), said: h.text, tape: h.audio ? URL.createObjectURL(h.audio) : undefined, got }); setWait(WAIT); setStep("check");
      },
    });
  };
  useEffect(() => { if (step === "check") speak(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [step]);
  useEffect(() => { if (back) speak(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [back]);
  useEffect(() => {
    if (step !== "check" || !note) return;
    const t = setTimeout(() => { if (wait > 0) return setWait(wait - 1); send(note); setStep("sent"); }, 1000);
    return () => clearTimeout(t);
  }, [step, wait, note, send]);

  const talk = ["idle", "listening", "working", "missed"].includes(step), on = step === "listening", n = Math.max(1, found.length);
  const size = n === 1 ? 130 : n === 2 ? 132 : n > 3 ? 50 : 78, tight = size === 50;
  const pic = back?.added.length ? TICK : SEND;
  return (
    <RashiView v={{
      frame: "width:390px;max-width:100%;height:844px;", ground: "#FFC93C", ink: "#14161F",
      talk, listening: on, idle: talk && !on, shows: !talk, checking: step === "check", after: step === "sent",
      talkText: on ? "सुन रही हूँ" : step === "working" ? "एक सेकंड" : step === "missed" ? (asked ? "कौन सी डिश?" : "फिर से बोलिए") : "बोलिए",
      micLabel: on ? "बोलना हो गया" : "बोलिए", mic, again: mic, hear: () => { unlock(); speak(); }, wrong: mic, now: null,
      talkStyle: "justify-content:center;gap:36px", talkTextStyle: "font-size:52px;line-height:64px",
      micStyle: `flex:none;width:290px;height:290px;border:0;border-radius:50%;background:#1D3FB8;display:grid;place-items:center;cursor:pointer;box-shadow:0 0 0 ${on ? 20 : 0}px rgba(29,63,184,.28)`,
      bars: [40, 90, 120, 90, 40].map((h) => ({ style: `display:block;width:16px;border-radius:8px;background:#fff;height:${h}px` })),
      items: found.map((i) => ({
        art: drawing(i.name).art, h: name(i), q: back?.left.includes(i.id) ? "नहीं" : `${i.packs} × ${i.product!.pack.replace(/\s*(\(.*\)|-\s*\d.*)$/, "")}`, no: !!back?.left.includes(i.id), size, imgStyle: `display:block;opacity:${back?.left.includes(i.id) ? 0.35 : 1}`,
        style: `box-sizing:border-box;min-width:0;background:#fff;border-radius:24px;padding:${tight ? "8px 4px 6px" : "18px 4px 16px"};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${tight ? 0 : 4}px;color:#14161F`,
      })),
      itemsStyle: `display:grid;gap:12px;grid-template-columns:repeat(${Math.min(n, 3)},minmax(0,1fr));${n > 3 ? "min-height:120px;overflow-y:auto" : "min-height:200px"}`,
      picW: tight ? pic.w / 2 : pic.w, picH: tight ? 75 : 150, picBox: pic.box, picLine: pic.line, pic: pic.p, picFill: "",
      say: back ? answer : step === "sent" ? "भेज दिया" : "गलत हो तो बताइए", sub: back ? dropped : step === "check" ? unfound : "", sayStyle: "font-size:32px;line-height:42px;font-weight:800;text-align:left",
      waves: "M15 9.2a4 4 0 0 1 0 5.6", barStyle: `height:100%;border-radius:7px;background:#14161F;width:${(wait / WAIT) * 100}%;transition:width .9s linear`,
    }} />
  );
}
