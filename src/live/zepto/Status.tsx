"use client";
/* What is working and what the last requests did. A broken service is named. Nothing anyone said is kept. */
import { useCallback, useEffect, useState } from "react";
import { css } from "@/ui/css";
import type { Check } from "@/server/status";
import { traces, ZEPTO, type Shop, type Trace as Seen } from "./shared";

const CARD = "background:#fff;border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:4px";
const ROW = "display:flex;justify-content:space-between;gap:12px;min-height:48px;padding:8px 0;border-bottom:1px solid #E7E8EC";
const SMALL = "font-size:14px;line-height:18px;color:#565B6B";
const at = (list: number[], q: number) => (list.length ? [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(q * list.length))] : 0);
const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export function Status({ shop = ZEPTO }: { shop?: Shop }) {
  const [data, setData] = useState<{ checks: Check[]; recent: Seen[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setData(null); setFailed(false);
    fetch(shop.api).then((r) => (r.ok ? r.json() : Promise.reject())).then((d: { checks: Check[] }) => setData({ checks: d.checks, recent: traces() })).catch(() => setFailed(true));
  }, [shop]);
  useEffect(load, [load]);
  const times = (data?.recent ?? []).filter((r) => r.lane !== "failed").map((r) => r.ms);
  const broken = data?.checks.filter((c) => !c.ok) ?? [];
  return (
    <main style={css("min-height:100dvh;box-sizing:border-box;background:#1D3FB8;padding:16px 12px;font-family:'Anek Latin','Anek Devanagari',system-ui,sans-serif;color:#14161F")}>
      <div style={css("max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:12px")}>
        <section style={css(CARD)}>
          <h1 style={css("margin:0;font-size:20px")}>{failed ? "This app's server isn't answering" : !data ? "Checking…" : broken.length ? `Not working: ${broken.map((c) => c.name).join(", ")}` : "Everything is working"}</h1>
          {data?.checks.map((c) => (
            <div key={c.name} style={css(ROW)}>
              <span><strong>{c.ok ? "✓" : "✕"} {c.name}</strong><br /><span style={css(SMALL)}>{c.detail}</span></span>
              <span style={css(SMALL)}>{c.ms ? secs(c.ms) : ""}</span>
            </div>
          ))}
          <button type="button" onClick={load} style={css("min-height:48px;margin-top:8px;border:0;border-radius:14px;background:#1D3FB8;color:#fff;font:inherit;font-size:17px;font-weight:700;cursor:pointer")}>Check again</button>
        </section>
        {data && (
          <section style={css(CARD)}>
            <h2 style={css("margin:0;font-size:18px")}>Last {data.recent.length} requests</h2>
            <p style={css(`margin:0;${SMALL}`)}>{times.length ? `Half finish within ${secs(at(times, 0.5))}, 19 in 20 within ${secs(at(times, 0.95))}.` : "None yet from this browser."}</p>
            {data.recent.slice(0, 20).map((r, i) => (
              <details key={`${r.at}-${i}`} style={css("border-bottom:1px solid #E7E8EC;padding:10px 0")}>
                <summary>{new Date(r.at).toLocaleTimeString("en-IN")} · {r.lane} · {secs(r.ms)}<br /><span style={css(SMALL)}>{r.outcome}</span></summary>
                {r.steps.map((s) => <div key={s.name} style={css(SMALL)}>{s.name}: {s.ms} ms</div>)}
              </details>
            ))}
          </section>
        )}
        <a href={shop.base} style={css("color:#fff;font-weight:600;text-align:center;min-height:44px")}>Back to the list</a>
      </div>
    </main>
  );
}
