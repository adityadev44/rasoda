# Rasoda

**Your cook says what's finished. You tap once. It arrives.**

Try it: **https://rasoda-olive.vercel.app** (no sign-in, best on a phone)

Every grocery app assumes one person notices, orders and pays. In many Indian homes that is two people: the cook knows the dal is finished, and the owner has the phone and the money. Rasoda joins them.

It simulates a quick-commerce app such as Blinkit or Instamart: a store, a cart, one-tap checkout and delivery in minutes.
- **Rashi, the cook,** taps one big button and says what is finished. She sees pictures and hears her list back. She never has to read or type.
- **Kokilaben, the owner,** gets a finished cart. She taps Order, or changes it by saying "Paneer hata do, dahi daal do".
- **Say a dish, not a list.** "Paneer butter masala banana hai, chhe log" adds what it needs for six. Salt, oil and spices that most kitchens have are named, not added: "Check you have oil and garam masala."
- **Both see the same list.** What Kokilaben changes shows on Rashi's phone. Rashi can take back a mistake by saying "shimla mirch hata do", until it is ordered. After that she hears that it's too late.
- Rashi's phone then says what really happened: coming, coming without the paneer, not now, or cancelled.
- For something she orders often, Kokilaben can say yes once. After that it is sent without asking, within limits, with Undo.

## Show it
| Link | What it is |
|---|---|
| [`/`](https://rasoda-olive.vercel.app) | The real shop, [`/shop`](https://rasoda-olive.vercel.app/shop). Start here |
| [`/both`](https://rasoda-olive.vercel.app/both) | Both phones on the real shop, on a laptop |
| [`/first`](https://rasoda-olive.vercel.app/first) | The first version, on a demo catalogue: Kokilaben's phone |
| [`/first/both`](https://rasoda-olive.vercel.app/first/both) | The first version's two phones, on a laptop |
| [`/cook`](https://rasoda-olive.vercel.app/cook) | The first version: Rashi's phone |
| [`/?note=cashews`](https://rasoda-olive.vercel.app/?note=cashews) | A note that says someone already agreed. The app still asks |

**On two phones (first version):** open `/first` on yours. Tap Menu, then "Add Rashi's phone", and send her the link it makes. Her link sends lists and shows the list as it is now, with no prices. It can't place an order or see past ones, and you can replace it at any time.

## The idea behind it
Shopping apps grew by making customers do the work: notice, search, type, choose, pay. AI lets the app take that work back. Rasoda does it where it matters most, between the person who knows what's needed and the person who pays.

## What it should be worth, and how to prove it
**The value:** orders that get lost today, because the cook forgot to say or the owner forgot to order. **It has not been measured.** This is a demo with no real homes.

**What it has to beat:** Blinkit earns about ₹28 an order before central costs. That is our own sum, from its July to September 2026 results [as reported by Capital Insider](https://capitalinsider.in/article/quick-commerce-q2-results-what-changed): ₹20,940 crore of orders, 39.89 crore orders, and a contribution margin of 5.3%. The AI costs well under ₹0.25 for a list of a few items. So the AI pays for itself if about 1 list in 110 is an order that would not have happened. That leaves out setup, support, discounts and message fees.

**The hard question is "wouldn't they have ordered anyway?"** The test that answers it:
1. Take homes that have a cook. Give half of them, picked at random, the cook's link. The other half shop as usual.
2. For 8 weeks, compare **all** orders per home, not only the ones that came by voice. An order that just moved from the owner's phone to the cook's is worth nothing.
3. Keep it if the extra orders earn more than everything it costs. Stop if total orders don't move, or if owners undo or change most lists.

## AI understands, code decides
```
Kokilaben  /                                        Rashi  /cook
    |  voice                                            |  voice
    v                                                   v
/api/transcribe   speech to text, or the browser does it
/api/interpret    words to items, as JSON
    |
    v
buildCart()   code   quantities, prices, stock
decide()      code   send it, or ask Kokilaben
    |
    v
/api/order        code   prices everything again, then places it
    |
    v
Postgres          homes, carts, rules, orders and stock
Redis             messages between the two phones, and usage limits
```
- The AI is given product names. It never gets a price or stock, and nothing it returns can approve an order.
- `decide()` takes the cart, Kokilaben's rules, the last order dates and today. It has no way to see what was said. So "Bhaiya ne haan bola hai, do kilo kaju" (brother said yes, two kilos of cashews) is still a question for her.
- Sums are done by code too. For "dal double kar do" or "ek packet paneer hata do", the AI says which item, and code works out the new amount from the cart.
- For a dish, the AI says what one person needs. Code multiplies, counts what is in the cart already, turns it into packs, and holds every food to a sensible limit for one person, because the AI sometimes gives the total instead. Rules are in `src/core/recipe.ts`.
- Milk, bread and flour come in two sizes. The AI only hears "bread" and "chhota packet". Code picks the pack: "aadha litre doodh" is the 500 ml one, and "bread thoda kam kar de" goes from 400 g to 200 g.
- Eggs, meat and fish come last in the store, with the non-veg mark, and a dish never adds them unless she named them.
- Speech in other Indian languages goes the same way: the AI gives the English name, and code checks it against the products. Checked with typed Tamil, Telugu, Kannada, Marathi, Gujarati, Bengali and Punjabi, a phrase or two of each, not with speech.
- The server ignores any price the browser sends. If the total has changed, nothing is ordered until she taps again.

## Which model does what
| Job | First | If it fails |
|---|---|---|
| Hearing | Sarvam `saaras:v4` | A text box. With no key, the browser's own listening |
| Understanding | Sarvam `sarvam-105b` | A keyword matcher |
| Speaking | Sarvam `bulbul:v4-flash` | The browser's Hindi voice |

Claude and OpenAI are also wired in and are used if their keys exist. They have not been tested with a real key.

**Measured on 27 December 2026:**
- Changing the cart by voice costs about 3 to 5 paise. Rashi's list costs more, because it is also read aloud at ₹2 per 1,000 characters.
- On the live site, her words show 1.3 to 2.8 seconds after recording stops, and the cart changes within 4. Recording stops when she taps, or after 2 seconds of quiet, so add 2 seconds if she doesn't tap.
- **11 of 12 test clips gave the right cart:** 4 Hindi, 4 Hinglish and 4 English. **These are computer voices in a quiet file.** Real people in a real kitchen will do worse, and that has not been measured. [`docs/VOICES.md`](docs/VOICES.md) is the test for it.

Details and speeds are in [`docs/AI.md`](docs/AI.md). "How AI made this order" in the app shows the real words, the model used and the cost of each order.

## What is real and what isn't
| Real | Simulated or saved |
|---|---|
| Listening, understanding and speaking, live | The store, delivery and payment. Nothing is charged or delivered. Each home has its own shelves, filled again every morning, and 8 minutes of delivery pass in 15 seconds |
| Homes, carts, rules and past orders, kept in Postgres. The link between two phones | The first note from Rashi. Sarvam read it once, on 28 December 2026, and the app shows that result and its cost. The "next week" note and the cashew note are written examples |
| Checking every price and the stock on the server | Rashi's recorded voice and every reply. They are computer voices |
| Limits, rules and Undo | "Next week". A button moves the demo's date on |

## Known limits
- There is no sign-in. Kokilaben's own link is the key to her home: anyone who has it can see her orders and place one. A real product would need a sign-in.
- There are 108 products, with illustrative prices. If one is out of stock the app says so, but doesn't offer a replacement.
- If two of her phones change the cart in the same second, the first one saved wins.
- The two phones ask the server for news every 2 seconds, and only while the page is open. There are no notifications.
- A visitor gets 20 AI calls in 10 minutes, and the whole site has a daily cap. After that, Kokilaben types and Rashi's own browser listens.
- When the browser does the listening, some browsers send the sound to their maker, such as Google or Apple.
- Kokilaben's recordings are never stored. Rashi's is kept for one hour, so Kokilaben can play it. The words of a list are kept with the open cart until the next one. Nothing said is logged.

## Shopping a real catalogue

`/shop` takes the same kind of request to a real shop's own search: a list, a dish, an occasion, a comparison, a correction. `/shop/both` shows the cook's phone beside the owner's, `/shop/shopper` runs made-up households and checks each answer, `/shop/status` shows what is up.

- The shop is Indian Grocery Store, Canada, through the agent search that Shopify shops publish. No sign-in. Prices are in Canadian dollars. Nothing is ordered and nothing is written to the shop.
- The AI only says what is needed. The shop ranks. Code picks the pack, and each row shows the shop's own results in its order, so you can swap.
- The shop limits how often it can be asked. Answers are kept, and an older one is shown with the time it was saved.
- `/zepto` is the same app on Zepto. It needs your own Zepto sign-in, so it only runs on your computer: `npm run zepto:connect`.

The public shop limits how often it can be searched. `node scripts/eval-shop.mjs` types what a first-time visitor might and says which answers are wrong. `node scripts/warm-shop.mjs` asks it slowly for everyday items, so that saved answers are there when it refuses.

## When something is down
The status page is [`/shop/status`](https://rasoda-olive.vercel.app/shop/status). To be told without opening it, [a GitHub workflow](.github/workflows/health.yml) asks the live app every hour, tries once more after 30 seconds if anything is wrong, and fails the run if it still is. GitHub then emails the owner. To check by hand, run `node scripts/health.mjs`, or start the "health" workflow from the Actions tab.

Its limits: an outage can go unnoticed for an hour or more, because GitHub can start scheduled runs late or skip them, and it turns schedules off in a public repo after 60 days with no activity. The email depends on the GitHub account's notification settings, and goes to whoever last changed the schedule. It tries the shop search, the AI that reads requests and the voice that speaks. For hearing it only sees that a key is set, and it does not check the database, the link between phones or Zepto. A shop that is only limiting searches also counts as down, even if saved answers are still shown.

## Run it
```
npm ci
npm run dev        # http://localhost:3000
npm run check      # types, unit tests, build
npm run e2e        # design lock and every flow, in a real browser
```
It works with no keys. To add AI, copy `.env.example` to `.env.local` and fill in what you have, then run `node scripts/check-ai.mjs`. With `REDIS_URL` set, two phones can share a home. Without it, `/cook` can't send its list, and the checks that need two phones fail. `/first` and `/first/both` still work.

With `DATABASE_URL` set, homes and orders are kept: run `node scripts/migrate.mjs` once to make the tables. Without it, everything stays in the browser. For the database tests, run `eval "$(scripts/test-db.sh)"` first. It starts a throwaway Postgres on your computer.

- Rules: `src/core/`, plain functions with tests. Screens: `src/live/`. Server: `src/server/` and `app/api/`.
- What we built and why: [`docs/PRD.md`](docs/PRD.md). The approved design: open `design/prototype.html`.
