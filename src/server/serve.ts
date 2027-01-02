/* One request, answered a line at a time: the shop's own results first if the AI will take a while,
   then what will be shopped for, then the finished list. */
import { z } from "zod";
import { adjusting } from "../core/help";
import { DISH, route } from "../core/real";
import { fail, read } from "./http";
import { addToCart, quick, shop, type Store } from "./shop";
import { warm } from "./redis";
import { why } from "./trace";

const Body = z.union([
  z.object({ text: z.string().min(1).max(300), cart: z.array(z.object({ id: z.string().max(120), hindi: z.string().max(30).optional(), dish: z.string().max(80).optional(), people: z.number().int().min(1).max(100).optional(), each: z.object({ n: z.number().positive().max(1000), unit: z.enum(["g", "ml", "piece"]), also: z.string().max(40).optional() }).optional() })).max(30).optional(), home: z.boolean().optional() }),
  z.object({ add: z.array(z.object({ variantId: z.string().max(80), packs: z.number().int().min(1).max(10) })).min(1).max(30) }),
]);
const FILLER = /\b(banana|banani|banane|banaani|hai|hain|for|ke|liye|log|people|person|\d+|one|two|three|four|five|six|seven|eight|nine|ten|chhe|chaar|do|teen|paanch|make|making|cook|i|want|to|tonight|aaj|please)\b|बनानी|बनाना|है|के|लिए|लोग/gi;
/** What to type into the shop's own search while the AI is still thinking. */
export const phraseFor = (text: string) => text.replace(FILLER, " ").replace(/\s+/g, " ").trim();

export async function serve(req: Request, store: Store) {
  const body = await read(req, Body);
  if (!body) return fail("bad_request");
  if ("add" in body) {
    if (store !== "zepto") return fail("bad_request");
    try { const done = await addToCart(body.add); return done ? Response.json(done) : fail("ended"); } catch { return fail("busy"); }
  }
  if (store === "public") void warm();
  const out = new TextEncoder();
  return new Response(new ReadableStream({
    async start(c) {
      let open = true;
      const send = (x: object) => { if (open) c.enqueue(out.encode(JSON.stringify(x) + "\n")); };
      try {
        const first = route(body.text), phrase = phraseFor(body.text);
        // The shop's search never waits for the AI. A failure here changes nothing else.
        const early = first.lane === "agent" && first.why === "a dish" && DISH.test(body.text.trim()) && !adjusting(body.text) && phrase.length > 2 ? quick(phrase, store).then((products) => { if (open && products.length) send({ quick: { phrase, products } }); }).catch(() => {}) : null;
        const got = await shop(body.text, body.cart, (listed) => send({ listed }), store, body.home);
        await early;
        send({ got });
      } catch (e) {
        send({ error: why(e) });
      }
      open = false;
      c.close();
    },
  }), { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
