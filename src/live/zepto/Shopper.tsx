"use client";
/* A made-up household shops in front of you, through the same server as a person, and each answer is checked. */
import { useRef, useState } from "react";
import { HOUSEHOLDS, PUBLIC_HOUSEHOLDS, type Household } from "@/sim/households";
import { faults } from "@/sim/score";
import { css } from "@/ui/css";
import { ask, merge, money, total, ZEPTO, type Line, type Shop } from "./shared";

const CARD = "background:#fff;border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:8px";
const SMALL = "font-size:14px;line-height:19px;color:#565B6B";
type Row = { say: string; lane: string; ms: number; lines: string[]; said: string; cart: number; money: string; faults: string[] };

export function Shopper({ shop = ZEPTO }: { shop?: Shop }) {
  const homes = shop.real ? HOUSEHOLDS : PUBLIC_HOUSEHOLDS;
  const [rows, setRows] = useState<Row[]>([]);
  const [who, setWho] = useState<Household | null>(null);
  const [now, setNow] = useState("");
  const run = useRef(0);
  async function play(h: Household) {
    const mine = ++run.current;
    setWho(h); setRows([]);
    let cart: Line[] = [];
    for (const turn of h.turns) {
      setNow(turn.say);
      let row: Row;
      try {
        const got = await ask(shop, turn.say, cart.map((l) => ({ id: l.id, hindi: l.hindi })));
        if (!got.compare) cart = merge(cart, got.items.filter((i) => i.product), got.remove);
        const lines = got.items.filter((i) => i.product).map((i) => `${i.packs} × ${i.product!.name}`);
        row = { say: turn.say, lane: got.lane, ms: got.ms ?? 0, lines, said: got.stopped ?? (got.remove.length ? `Took off ${got.remove.join(", ")}` : ""), cart: cart.length, money: money(total(cart), cart[0]?.product?.currency), faults: faults(turn, got) };
      } catch (e) {
        row = { say: turn.say, lane: "failed", ms: 0, lines: [], said: e instanceof Error ? e.message : "failed", cart: cart.length, money: "", faults: ["the request failed"] };
      }
      if (run.current !== mine) return;
      setRows((all) => [...all, row]);
    }
    setNow("");
  }
  const passed = rows.filter((r) => !r.faults.length).length;
  return (
    <main style={css("min-height:100dvh;box-sizing:border-box;background:#1D3FB8;padding:16px 12px;font-family:'Anek Latin','Anek Devanagari',system-ui,sans-serif;color:#14161F")}>
      <div style={css("max-width:620px;margin:0 auto;display:flex;flex-direction:column;gap:12px")}>
        <section style={css(CARD)}>
          <h1 style={css("margin:0;font-size:22px")}>Watch a shopper</h1>
          <p style={css(`margin:0;${SMALL}`)}>Made-up households on the real shop. Each line goes through the same server as yours, and code checks the answer.</p>
          {homes.map((h) => (
            <button key={h.name} type="button" disabled={!!now} onClick={() => play(h)} style={css(`min-height:56px;padding:8px 12px;text-align:left;border-radius:14px;border:1.5px solid #1D3FB8;background:${who?.name === h.name ? "#ECEFFF" : "#fff"};color:#14161F;font:inherit;cursor:pointer`)}>
              <strong style={css("font-size:17px")}>{h.name}</strong><br /><span style={css(SMALL)}>{h.about} · {h.turns.length} lines</span>
            </button>
          ))}
        </section>
        {rows.map((r, i) => (
          <section key={i} style={css(CARD)}>
            <strong style={css("font-size:17px")}>“{r.say}”</strong>
            <span style={css(SMALL)}>{r.lane} · {(r.ms / 1000).toFixed(1)} s · cart {r.cart} items {r.money}</span>
            {r.lines.map((l) => <span key={l} style={css("font-size:15px")}>{l}</span>)}
            {r.said && <span style={css("font-size:15px")}>{r.said}</span>}
            <strong style={css(`font-size:15px;color:${r.faults.length ? "#B3261E" : "#1B6E3C"}`)}>{r.faults.length ? `✕ ${r.faults.join("; ")}` : "✓ Passed its checks"}</strong>
          </section>
        ))}
        {who && <p role="status" style={css("margin:0;color:#fff;font-weight:700;text-align:center")}>{now ? `Saying: “${now}”…` : `${passed} of ${rows.length} passed`}</p>}
        <a href={shop.base} style={css("color:#fff;font-weight:600;text-align:center;min-height:44px")}>Shop yourself</a>
      </div>
    </main>
  );
}
