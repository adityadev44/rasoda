"use client";
/* Kokilaben's screen on the real Zepto. The styles are the app's own, and the photos are Zepto's. */
import { useEffect, useRef, useState } from "react";
import { cap } from "@/core/catalogue";
import { HOUSEHOLD, type Ask } from "@/core/help";
import { css } from "@/ui/css";
import { useWide } from "@/ui/useWide";
import { listen, type Ear } from "../listen";
import { say, unlock } from "../say";
import { ask, drawing, merge, money, post, reply, total, ZEPTO, type FromCook, type Got, type Line, type Quick, type Reply, type Shop } from "./shared";

const BLUE = "#1D3FB8";
const TILE = "flex: none; width: 46px; height: 46px; border-radius: 12px; background: #F3F2F0; display: grid; place-items: center; overflow: hidden";
const LINK = "min-height: 44px; padding: 0 4px; border: 0; background: transparent; color: #14161F; font: inherit; font-size: 16px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer";
const MAIN = `width: 100%; min-height: 54px; border: 0; border-radius: 14px; background: ${BLUE}; color: #FFFFFF; font: inherit; font-size: 20px; font-weight: 700; cursor: pointer`;

function Picture({ line, size }: { line: Line; size: number }) {
  const { art } = drawing(line.name);
  if (line.product?.image) return <img src={line.product.image} alt="" width={size} height={size} style={{ objectFit: "contain" }} />;
  return <svg width={size - 8} height={size - 8} viewBox="0 0 64 64" aria-hidden="true">{(["a", "b", "c", "d", "e"] as const).map((k) => <path key={k} d={art[k]} fill={art[`${k}f`]} />)}</svg>;
}

export function ZeptoOwner({ incoming, framed, tell, shop = ZEPTO }: { incoming?: FromCook | null; framed?: boolean; tell?: (r: Reply) => void; shop?: Shop }) {
  const KEY = `rasoda-${shop.base.slice(1)}`;
  const [quick, setQuick] = useState<Quick | null>(null);
  const [rules, setRules] = useState<string[]>([]);
  const [times, setTimes] = useState("");
  const wide = useWide() && !framed;
  const [question, setQuestion] = useState<Ask>();
  const [family, setFamily] = useState(false);
  useEffect(() => { try { setFamily(localStorage.getItem(`${KEY}-home`) === "1"); } catch {} }, [KEY]);
  const asFamily = () => { try { localStorage.setItem(`${KEY}-home`, family ? "" : "1"); } catch {} setFamily(!family); };
  const [cart, setCart] = useState<Line[]>([]);
  const [title, setTitle] = useState("Your cart");
  const [cook, setCook] = useState("");
  const [tape, setTape] = useState<string>();
  const [playing, setPlaying] = useState(false);
  const [home, setHome] = useState<string[]>([]);
  const [versus, setVersus] = useState<Got | null>(null);
  const [steps, setSteps] = useState<Got["steps"]>([]);
  const [typed, setTyped] = useState("");
  const [heard, setHeard] = useState("");
  const [state, setState] = useState<"idle" | "listening" | "working">("idle");
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState("");
  const [coming, setComing] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);
  const [later, setLater] = useState(false);
  /** Set once the list has gone into the real cart, so the next request starts a new one. */
  const sent = useRef(false);
  const ear = useRef<Ear | null>(null);
  const now = useRef(cart);
  useEffect(() => { now.current = cart; }, [cart]);
  // The list survives a refresh. Her recording doesn't: it is only held while the window is open.
  const loaded = useRef(false);
  useEffect(() => {
    try { const k = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (k?.cart?.length) { setCart(k.cart); setTitle(k.title); setCook(k.cook); setLater(k.later); sent.current = k.sent; } } catch {}
    loaded.current = true;
  }, []);
  useEffect(() => { if (loaded.current) try { localStorage.setItem(KEY, JSON.stringify({ cart, title, cook, later, sent: sent.current })); } catch {} }, [cart, title, cook, later, msg]);

  function take(got: Got, fromCook = "", voice?: string) {
    setSteps(got.steps); setHome(got.atHome.map(cap)); setLater(false); setRules(got.rules ?? []); setQuestion(got.ask);
    const secs = (ms = 0) => (ms / 1000).toFixed(1);
    setTimes(got.ms ? (got.ms - (got.firstMs ?? got.ms) > 200 ? `First answer in ${secs(got.firstMs)} s, finished in ${secs(got.ms)} s` : `Answered in ${secs(got.ms)} s`) : "");
    // The question is already the message.
    if (got.stopped) return setMsg(got.stopped);
    if (got.compare) { setMsg(got.notice ?? ""); return setVersus(got); }
    const lines = got.items.filter((i) => i.product), missing = got.items.filter((i) => !i.product && i.note !== "not searched").map((i) => i.name), unasked = got.items.filter((i) => i.note === "not searched").map((i) => i.name);
    // One list until it has gone into the cart: a new note or dish adds to it.
    const before = sent.current ? [] : now.current;
    if (sent.current) { sent.current = false; setCook(""); setTape(undefined); setTitle("Your cart"); }
    setCart(merge(before, got.people ? lines.map((l) => ({ ...l, people: got.people })) : lines, got.remove));
    if (got.dish && (!before.length || got.lane === "change")) setTitle(got.people ? `${cap(got.dish)} for ${got.people}` : cap(got.dish));
    if (got.lane === "usual" && !before.length) setTitle("Your usual");
    if (fromCook) { setCook(fromCook); setTape(voice); }
    if (got.dish || fromCook) setVersus(null);
    setMsg([got.notice ?? "", missing.length ? `Not found: ${missing.join(", ")}.` : "", unasked.length ? `The shop is limiting searches, so these weren't looked up: ${unasked.join(", ")}. Say it again later.` : ""].filter(Boolean).join(" "));
  }
  const run = async (said: string) => {
    if (!said.trim()) return;
    setState("working"); setMsg(""); setHeard(said); setComing([]); setQuick(null); setQuestion(undefined);
    try { take(await ask(shop, said, now.current.map((l) => ({ id: l.id, hindi: l.hindi, dish: l.dish || undefined, people: l.people, each: l.each })), { listed: setComing, quick: setQuick }, family)); }
    catch (e) { setMsg(`${e instanceof Error ? e.message : "That didn't work"}.`); }
    setComing([]); setState("idle");
  };
  /** On the public shop nothing is written to anyone's real cart: what was added becomes "my usual". */
  const usual = () => {
    if (shop.real || family) return run("my usual");
    let names: string[] = [];
    try { names = JSON.parse(localStorage.getItem(`${KEY}-usual`) ?? "[]"); } catch {}
    if (!names.length) return setMsg("Add something to the cart once and it becomes your usual.");
    run(names.join(", "));
  };
  useEffect(() => { if (incoming) take(incoming.got, incoming.said, incoming.tape); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [incoming]);

  const play = () => { unlock(); setPlaying(true); say({ text: cook, tapes: tape ? [tape] : undefined }, () => setPlaying(false)); };
  const mic = () => {
    if (state === "listening") return ear.current?.stop();
    setState("listening"); setMsg("");
    ear.current = listen({ working: () => setState("working"), done: (h) => run(h.text), trouble: () => { setState("idle"); setTyping(true); setMsg("Didn't catch that. Try again."); } });
  };
  const add = async () => {
    setState("working"); setMsg("");
    if (!shop.real) {
      if (cook && incoming) tell?.(reply(incoming, cart, cart.map((l) => l.product!.variantId)));
      try { localStorage.setItem(`${KEY}-usual`, JSON.stringify(cart.map((l) => l.id).slice(0, 8))); } catch {}
      sent.current = true;
      setMsg(`${cart.length} in the demo cart. Nothing is ordered.`);
      return setState("idle");
    }
    try { const r = await post<{ added: number; inCart: number; ids: string[] }>(shop, { add: cart.map((l) => ({ variantId: l.product!.variantId, packs: l.packs })) }); if (cook && incoming) tell?.(reply(incoming, cart, r.ids));
      sent.current = true;
      setMsg(`${r.added} added. Your Zepto cart has ${r.inCart} items. Nothing is ordered.`); }
    catch (e) { setMsg(e instanceof Error && e.message === "410" ? "This list is old. Ask again to get today's prices." : "That didn't go through. Check your Zepto cart before trying again."); }
    setState("idle");
  };
  const packs = (id: string, n: number) => setCart((all) => all.flatMap((l) => (l.id !== id ? [l] : n > 0 ? [{ ...l, packs: Math.min(10, n) }] : [])));
  const busy = state === "working", listening = state === "listening";

  const card = (
    <section style={css("background: #FFFFFF; border-radius: 18px; padding: 16px 16px 10px; display: flex; flex-direction: column; gap: 8px; color: #14161F")}>
      <div>
        <h1 style={css("margin: 0; font-size: 20px; line-height: 24px; font-weight: 700; letter-spacing: -0.01em")}>{cook ? "Rashi, your cook, sent a voice note" : title}</h1>
        <p style={css("margin: 2px 0 0; font-size: 15px; line-height: 20px; color: #565B6B")}>{cook ? `${title} is ready.` : cart.length ? `From ${shop.name}.` : "Say what you need, a dish or an occasion."}</p>
      </div>
      {cook && (
        <button type="button" onClick={play} aria-label="Play Rashi's voice note" style={css("display: flex; align-items: center; gap: 12px; width: 100%; min-height: 56px; padding: 8px 12px 8px 8px; border: 0; border-radius: 14px; background: #ECEFFF; color: #14161F; font: inherit; text-align: left; cursor: pointer")}>
          <span style={css(`flex: none; width: 40px; height: 40px; border-radius: 50%; background: ${BLUE}; display: grid; place-items: center`)}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d={playing ? "M4 4h10v10H4z" : "M5 3l10 6-10 6z"} fill="#FFFFFF" /></svg>
          </span>
          <span style={css("flex: 1; min-width: 0; font-size: 16px; line-height: 20px; text-wrap: balance")}>“{cook}”</span>
        </button>
      )}
      <div style={css("display: flex; flex-direction: column")}>
        {cart.map((l) => (
          <div key={l.id} style={css("border-bottom: 1px solid #E7E8EC")}>
            <button type="button" aria-expanded={open === l.id} onClick={() => setOpen(open === l.id ? "" : l.id)} style={css("display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:8px 0;border:0;font:inherit;text-align:left;cursor:pointer;color:#14161F;background:transparent")}>
              <span style={css(TILE)}><Picture line={l} size={46} /></span>
              <span style={css("flex: 1; min-width: 0; display: flex; flex-direction: column")}>
                <span style={css("font-size:17px;line-height:21px;font-weight:600")}>{l.product!.name}</span>
                <span style={css("font-size:14px;line-height:18px;color:#565B6B")}>{[`${l.packs} × ${l.product!.pack}`, l.product!.ad ? "Sponsored" : "", l.note].filter(Boolean).join(" · ")}</span>
              </span>
              <span style={css("font-size:17px;line-height:21px;font-weight:600;white-space:nowrap")}>{money(l.packs * l.product!.paise, l.product!.currency)}</span>
            </button>
            {open === l.id && (
              <div style={css("display: flex; align-items: center; justify-content: space-between; padding: 0 0 10px 58px")}>
                <div style={css("display: flex; align-items: center; gap: 4px; background: #ECEFFF; border-radius: 12px")}>
                  <button type="button" onClick={() => packs(l.id, l.packs - 1)} aria-label="One less" style={css(`width: 48px; height: 44px; border: 0; background: transparent; color: ${BLUE}; font: inherit; font-size: 24px; font-weight: 700; cursor: pointer`)}>−</button>
                  <span style={css("min-width: 24px; text-align: center; font-size: 17px; font-weight: 700")}>{l.packs}</span>
                  <button type="button" onClick={() => packs(l.id, l.packs + 1)} aria-label="One more" style={css(`width: 48px; height: 44px; border: 0; background: transparent; color: ${BLUE}; font: inherit; font-size: 24px; font-weight: 700; cursor: pointer`)}>+</button>
                </div>
                <button type="button" onClick={() => packs(l.id, 0)} style={css(LINK)}>Remove</button>
              </div>
            )}
            {open === l.id && !!l.shop?.length && (
              <div style={css("margin: 0 0 10px; padding: 8px 10px; border-radius: 14px; background: #F3F2F0")}>
                <p style={css("margin: 0 0 4px; font-size: 13px; font-weight: 700; color: #565B6B")}>The shop&apos;s own results, in its order</p>
                {l.shop.map((r, at) => (
                  <div key={r.product.variantId} style={css("display: flex; align-items: center; gap: 8px; min-height: 48px; border-top: 1px solid #E0DFDC")}>
                    <span style={css("flex: none; width: 20px; font-size: 13px; color: #565B6B")}>{at + 1}</span>
                    <span style={css("flex: 1; min-width: 0; display: flex; flex-direction: column")}>
                      <span style={css("font-size: 14px; line-height: 18px; font-weight: 600")}>{r.product.name}</span>
                      <span style={css("font-size: 13px; color: #565B6B")}>{[r.product.pack, money(r.product.paise, r.product.currency), r.product.ad ? "Sponsored" : "", r.product.variantId === l.product!.variantId ? "" : r.why === "picked" ? "first pick" : r.why].filter(Boolean).join(" · ")}</span>
                    </span>
                    {r.product.variantId === l.product!.variantId
                      ? <strong style={css(`font-size: 13px; color: ${BLUE}`)}>In cart</strong>
                      : <button type="button" disabled={r.product.stock <= 0} onClick={() => setCart((all) => all.map((x) => (x.id === l.id ? { ...x, product: r.product, note: "you chose it" } : x)))} style={css(`min-height: 44px; padding: 0 10px; border: 1.5px solid ${BLUE}; border-radius: 12px; background: #fff; color: ${BLUE}; font: inherit; font-size: 14px; font-weight: 700; cursor: pointer`)}>Use</button>}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      {cart.some((l) => l.product?.savedAt) && (
        <p style={css("margin: 0; font-size: 14px; line-height: 19px; font-weight: 600")}>The shop is limiting searches, so some prices were saved on {new Date(Math.min(...cart.flatMap((l) => l.product?.savedAt ?? []))).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}.</p>
      )}
      {quick && busy && (
        <div style={css("padding: 8px 10px; border-radius: 14px; background: #F3F2F0")}>
          <p style={css("margin: 0 0 4px; font-size: 13px; font-weight: 700; color: #565B6B")}>Shop search for “{quick.phrase}”, while the list is worked out</p>
          {quick.products.map((p) => <p key={p.variantId} style={css("margin: 0; font-size: 14px; line-height: 22px")}>{p.name} · {money(p.paise, p.currency)}</p>)}
        </div>
      )}
      {coming.map((n) => (
        <div key={n} style={css("display:flex;align-items:center;gap:12px;min-height:62px;border-bottom:1px solid #E7E8EC;color:#565B6B")}>
          <span style={css(TILE)} />
          <span style={css("flex:1;font-size:17px;line-height:21px;font-weight:600")}>{cap(n)}</span>
          <span style={css("font-size:14px")}>Finding it…</span>
        </div>
      ))}
      {home.length > 0 && cart.length > 0 && <p style={css("margin: 0; font-size: 14px; line-height: 20px; color: #565B6B")}>Check at home: {home.join(", ")}. Not added.</p>}
      <p role="status" style={css(`margin: 0; font-size: 15px; line-height: 20px; font-weight: 600; ${msg ? "" : "display: none"}`)}>{msg}</p>
      {question && !busy && (
        <div style={css("display: flex; flex-direction: column; gap: 6px")}>
          {question.question !== msg && <p style={css("margin: 0; font-size: 16px; font-weight: 700")}>{question.question}</p>}
          <div style={css("display: flex; flex-wrap: wrap; gap: 8px")}>
            {question.options.map((o) => <button key={o.say} type="button" onClick={() => run(o.say)} style={css(`min-height:44px;min-width:56px;padding:0 14px;border-radius:12px;border:1.5px solid ${BLUE};background:#fff;color:${BLUE};font:inherit;font-size:16px;font-weight:700;cursor:pointer`)}>{o.label}</button>)}
          </div>
        </div>
      )}
      <button type="button" onClick={mic} disabled={busy} style={css(`display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:8px 10px;margin-top:2px;border:1.5px solid ${listening ? BLUE : "#C9CCD6"};border-radius:14px;background:#fff;color:#14161F;font:inherit;cursor:pointer`)}>
        <span style={css(`flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:${listening ? BLUE : "#ECEFFF"}`)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={listening ? "#fff" : BLUE} strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill={listening ? "#fff" : BLUE} /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>
        </span>
        <span style={css("flex: 1; min-width: 0; display: flex; flex-direction: column; text-align: left")}>
          <span style={css("font-size:14px;line-height:20px;font-weight:500;color:#565B6B")}>{listening ? "Listening. Tap when you finish." : busy ? "Got it. One second." : cart.length ? "Change anything? Say" : "Say"}</span>
          <span style={css("font-size:16px;line-height:20px;font-weight:600")}>{listening ? "Your voice is turned into text, not saved." : `“${busy ? heard : cart.length ? "Doodh bhi daal do" : "Paneer butter masala for six"}”`}</span>
        </span>
      </button>
      {typing && (
        <form onSubmit={(e) => { e.preventDefault(); run(typed); setTyped(""); }} style={css(`box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:6px 6px 6px 14px;border:1.5px solid ${BLUE};border-radius:14px`)}>
          <input autoFocus aria-label="Type what you need" value={typed} maxLength={300} onChange={(e) => setTyped(e.target.value)} placeholder="Type it here" style={css("flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font: inherit; font-size: 16px; font-weight: 600; color: #14161F")} />
          <button type="submit" disabled={busy} style={css(`flex: none; min-width: 64px; min-height: 44px; border: 0; border-radius: 12px; background: #ECEFFF; color: ${BLUE}; font: inherit; font-size: 16px; font-weight: 700; cursor: pointer`)}>Done</button>
        </form>
      )}
      <div style={css("display: flex; gap: 16px")}>
        {!typing && <button type="button" onClick={() => setTyping(true)} style={css(LINK)}>Type instead</button>}
        {!cart.length && <button type="button" onClick={usual} disabled={busy} style={css(LINK)}>My usual</button>}
      </div>
      {!shop.real && (
        <button type="button" aria-pressed={family} onClick={asFamily} style={css(`min-height:48px;padding:6px 12px;border-radius:14px;border:1.5px solid ${family ? BLUE : "#C9CCD6"};background:${family ? "#ECEFFF" : "#fff"};color:#14161F;font:inherit;font-size:14px;line-height:19px;text-align:left;cursor:pointer`)}>
          <strong>{family ? "✓ " : ""}Shop as a made-up family of {HOUSEHOLD.people}</strong><br />Past orders: Nanak paneer, Aashirvaad atta, Amul ghee, Daawat rice.
        </button>
      )}
      {cart.length > 0 && <button type="button" onClick={add} disabled={busy} style={css(MAIN)}>{shop.real ? "Add to Zepto cart" : "Add to cart"} · {money(total(cart), cart[0]?.product?.currency)}</button>}
      <div style={css("display: flex; align-items: center; justify-content: space-between; gap: 12px")}>
        {cart.length > 0 ? <button type="button" onClick={() => { if (cook && incoming) tell?.(reply(incoming, [], [])); setLater(true); }} style={css(LINK)}>Not now</button> : <a href={`${shop.base}/status`} style={css(`${LINK};display:flex;align-items:center`)}>Status</a>}
        <span style={css("font-size: 13px; color: #5F6472")}>Real shop prices. Nothing is ordered.</span>
      </div>
    </section>
  );
  const folded = (
    <button type="button" onClick={() => setLater(false)} style={css("display:flex;justify-content:space-between;align-items:center;width:100%;min-height:64px;padding:12px 16px;border:0;border-radius:18px;background:#fff;color:#14161F;font:inherit;font-size:17px;font-weight:700;cursor:pointer")}>
      <span>{cook ? "Rashi's list is waiting" : "Your list is waiting"}</span><span aria-hidden="true">›</span>
    </button>
  );

  const store = (versus || steps.length > 0) && (
    <div style={css(`box-sizing:border-box;display:flex;flex-direction:column;gap:16px;${wide ? "flex:999 1 560px;min-width:0;padding:24px 28px 40px" : "padding:18px 16px 40px"}`)}>
      {versus && (<>
        <h2 style={css("margin: 0; font-size: 22px; line-height: 26px; font-weight: 700")}>Which {versus.compare!.join(" or ")}?</h2>
        <p style={css("margin: 0; font-size: 15px; color: #565B6B")}>In the shop&apos;s order. It gives no ratings, so this doesn&apos;t say which is better.</p>
        <div style={css(`display:grid;gap:18px 14px;grid-template-columns:repeat(auto-fill,minmax(${wide ? 168 : 140}px,1fr))`)}>
          {versus.items.map((i) => (
            <article key={i.id} style={css("display: flex; flex-direction: column; gap: 6px")}>
              <div style={css("aspect-ratio: 1; border-radius: 16px; background: #F3F2F0; display: grid; place-items: center")}><Picture line={i} size={wide ? 132 : 108} /></div>
              <h3 style={css("margin: 0; font-size: 15px; line-height: 19px; font-weight: 600")}>{i.product!.name}</h3>
              <span style={css("font-size: 13px; line-height: 17px; color: #565B6B")}>{[i.product!.pack, i.product!.ad ? "Sponsored" : "", i.note].filter(Boolean).join(" · ")}</span>
              <div style={css("display: flex; align-items: center; justify-content: space-between; margin-top: auto")}>
                <strong>{money(i.product!.paise, i.product!.currency)}</strong>
                <button type="button" onClick={() => setCart((all) => merge(all, [{ ...i, id: i.name, packs: 1, note: "you chose it" }]))} aria-label={`Add ${i.product!.name}, ${i.product!.pack}`} style={css(`min-height:44px;min-width:64px;padding:0 10px;border-radius:12px;font:inherit;font-size:16px;font-weight:700;cursor:pointer;border:1.5px solid ${BLUE};background:#fff;color:${BLUE}`)}>Add</button>
              </div>
            </article>
          ))}
        </div>
      </>)}
      {steps.length > 0 && (
        <details open={wide} style={css("font-size: 15px; line-height: 21px; color: #14161F")}>
          <summary style={css("cursor: pointer; font-weight: 700; min-height: 32px")}>Who did what{times ? ` · ${times}` : ""}</summary>
          <ol style={css("padding-left: 20px")}>{steps.map((s) => <li key={s.name} style={css("margin-bottom: 8px")}><strong>{s.by ?? "Code rule"}</strong>: {s.name}<br /><span style={css("color: #565B6B; font-size: 14px")}>{(s.ms / 1000).toFixed(1)} s · {s.detail}</span></li>)}</ol>
          {rules.length > 0 && <><p style={css("margin: 8px 0 0; font-weight: 700")}>Limits that applied</p><ul style={css("padding-left: 20px; margin: 4px 0")}>{rules.map((r) => <li key={r}>{r}</li>)}</ul></>}
        </details>
      )}
    </div>
  );

  return (
    <div style={css(`box-sizing:border-box;background:#fff;color:#14161F;font-family:'Anek Latin','Anek Devanagari',system-ui,sans-serif;font-size:16px;${wide ? "width:100%;height:100vh" : framed ? "width:390px;max-width:100%;height:844px" : "width:100%;height:100dvh"}`)}>
      <div style={css(wide ? "height:100%;overflow-y:auto;display:flex;align-items:stretch;flex-wrap:wrap" : "height:100%;overflow-y:auto")}>
        <div style={css(`box-sizing:border-box;background:${BLUE};${wide ? "flex:1 1 400px;max-width:100%;padding:8px 24px 28px;min-height:100%" : "padding:0 12px 16px"}`)}>
          <header style={css("display: flex; align-items: center; gap: 12px; height: 52px; color: #FFFFFF")}>
            <img src="/brand/rasoda-logo-on-blue.svg" alt="Rasoda" height={36} />
            <span style={css("font-size: 14px; padding-top: 8px; color: #D3DAFF")}>on {shop.name}</span>
            <a href={`${shop.base}/shopper`} style={css("margin-left:auto;color:#fff;font-size:15px;font-weight:600;min-height:44px;display:flex;align-items:center")}>Watch a shopper</a>
          </header>
          {later && cart.length ? folded : card}
        </div>
        {store}
      </div>
    </div>
  );
}
