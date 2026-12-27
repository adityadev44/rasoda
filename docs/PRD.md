# PRD: Rasoda

*Rasoda means kitchen. Other food apps use nearly the same name, so treat it as a demo name and keep it in one constant.*

**The design is finished and locked.** It is already in this repo as working React. The job is to make it real, not to redraw it.

| Path | What it is |
|---|---|
| `design/prototype.html` | The approved prototype. Open it in a browser. It has every screen and every click, with simulated voice |
| `design/screens/` | A picture of every screen |
| `src/ui/` | The approved screens as React. Do not restyle, reword or reorder them |
| `src/prototype/` | The prototype's logic. It shows exactly how each tap behaves. The live app replaces it |
| `src/core/catalogue.ts` | The first 16 products, prices and drawn icons. `shelf.ts` has 84 more |
| `e2e/design.spec.ts` | The design lock. It fails if a live screen stops matching the prototype |

If this document and the prototype disagree about how something looks, reads or responds to a tap, the prototype wins. This document wins on what happens behind the screen.

**One line:** Your cook says what's finished. You tap once. It arrives.

**What we are building:** a live web app that simulates a quick-commerce store. Its one new idea: the person who knows what the kitchen needs can ask, and the person who pays decides.

---

## 1. The problem

Every grocery app assumes one person notices, orders and pays. In many Indian homes that is two people.

- The **cook** knows the dal is finished. She has no account and no way to pay, and the app is not built for her.
- The **owner** has the app and the money, but does not know the dal is finished.

Today they are joined by a missed message. The dal gets bought late, from somewhere else, or not at all.

**Status:** a hypothesis from lived experience, not yet tested with users. See section 13.

## 2. Principles

Use these to settle any design question.

1. **One screen, one decision.** If a screen has two main buttons, one is wrong.
2. **AI does the work. The owner makes the choice.** Show a finished cart, never a question AI could have answered.
3. **AI understands, code decides.** AI never sets a price, stock level, quantity limit or permission.
4. **Trust is earned item by item.** Nothing is automatic until the owner says so for that item.
5. **Rashi is respected.** The app never implies that she is careless or dishonest.
6. **Nothing to learn.** No tour, no setup, no settings page.

## 3. Personas

Working assumptions, not research findings.

### Kokilaben, the owner (main user; every visitor to the demo is Kokilaben)
- 34, works full time, orders groceries on her phone most weeks.
- **Knows:** what she is willing to pay for.
- **Doesn't know:** what ran out this morning.
- **Pain:** sees "dal khatam" two hours late, then searches, compares packs, adds items and pays, during a meeting.
- **Wants:** to say yes and get back to her day.
- **Fear:** her money being spent without her knowing.

### Rashi, the cook
- 42, cooks in three homes. Speaks Hindi. Sends WhatsApp voice notes daily. Reads little English.
- **Knows:** exactly what is finished and what tonight needs.
- **Pain:** cannot order, waits for a reply, then gets asked why there is no dal.
- **Wants:** to say it once and know it is coming.
- **Fear:** pressing the wrong thing and being blamed.

### The first-time visitor
- Opens the link on a phone with no context and about a minute of patience.
- Sees Kokilaben's screen. Is never asked to act a part or play Rashi.
- **Must understand in 5 seconds:** my cook asked for something, and the cart is ready.

## 4. How AI removes each pain

| Pain | What AI does | What code does | What the person does |
|---|---|---|---|
| Rashi can't use a grocery app | Turns her speech into text | Nothing | Talks |
| "Dal" could be many products | Picks a match from the list it is given | Prefers this home's usual pack | Nothing |
| "Chhe log hain" is not a quantity | Understands six people | Works out 6 x 100 g = 600 g of paneer | Nothing |
| Kokilaben has to build a cart | Turns one sentence into items | Adds price, stock and total | Taps Order |
| Changing a cart takes many taps | Understands "Paneer hata do, dahi daal do" | Applies it and recalculates | Says it once |
| The same approval every week | Nothing | Remembers "send dal when she asks", within limits | Taps "Yes, send it" once |
| Rashi never hears back | Speaks the reply | Picks the reply from the order status | Listens |

## 5. The experience

### 5.1 First open

A familiar grocery store with one card on top.

```
+--------------------------------------+
|  [logo] Rasoda    Sun 27 Dec  Reset  |
|                                      |
|  +--------------------------------+  |
|  | Rashi, your cook,  5 min ago  |  |
|  | sent a voice note.             |  |
|  | Your cart is ready.            |  |
|  |                                |  |
|  | (>) "Dal khatam. Paneer bhi,   |  |
|  |      chhe log hain."           |  |
|  |                                |  |
|  | [img] Toor dal, 1 kg   Rs 170  |  |
|  |       Your usual               |  |
|  | [img] Paneer, 600 g    Rs 285  |  |
|  |       For 6 people             |  |
|  |                                |  |
|  | (mic) Change anything? Say     |  |
|  |  "Paneer hata do, dahi daal do"|  |
|  |                                |  |
|  | [       Order   Rs 455      ]  |  |
|  |                                |  |
|  | Not now                        |  |
|  | Demo store. Nothing is charged.|  |
|  +--------------------------------+  |
|                                      |
|  Search                              |
|  [product] [product] [product]       |
+--------------------------------------+
```

- The cart is already built. In real life, the note was processed when Rashi sent it.
- One main button, with the price on it.
- The mic row comes before Order, because people change things before they commit. It is styled as a quiet row, so Order stays the only main button.
- No sound plays until the visitor taps something that plays sound.

### 5.2 Changing it by voice: the live AI moment

The mic sits inside the card and shows the exact words to try.

1. Tap once. It listens and shows "Listening".
2. It stops when she taps again or pauses for 2 seconds.
3. Her words appear.
4. Paneer is struck out, curd drops in, and the button changes from Rs 455 to Rs 215.

**First use:** the browser asks for the microphone. Once allowed, listening starts straight away with no second tap.

**The mic row in every state.** The last four exist only in the live app. They are already drawn in `src/ui/` and shown in the prototype's screen menu.

| State | Small line | Main line |
|---|---|---|
| Ready | Change anything? Say | "Paneer hata do, dahi daal do" |
| Listening | Listening. Tap when you finish. | Your voice is turned into text, not saved. |
| Heard | You said | Her exact words |
| Working | Got it. One second. | The suggestion |
| Not understood | Didn't catch that. Try again. | The suggestion |
| Microphone refused | Type it instead. | A text box and Done |
| Voice down, or over the limit | Voice is busy. Type it instead. | A text box and Done |

- The suggestion always fits the cart. The prototype's `phrase()` has the rules.
- "Not understood" returns to Ready after 6 seconds, or on the next tap.
- Typed words follow the same path as spoken ones, starting from `/api/interpret`.

### 5.3 After she orders

1. The card folds to: **"Dal and paneer are on the way. Rs 455. Arriving in 8 minutes."**
2. Below it: **Rashi was told: "Aa raha hai, 8 minute mein."** (>) If something she asked for was dropped, it adds "Paneer nahi." Sound plays only if Kokilaben taps the icon.
3. If the order included dal, one offer:

> **Next time Rashi says dal is finished, send it?**
> Toor dal, 1 kg, Rs 170. At most once a week.
> **[ Yes, send it ]**   Keep asking me

4. If she says yes: "Next time she asks, dal will just come."
5. Once any offer is answered, one button: **"See next week"**. This follows every order until the silent dal order (5.4) has been shown.

### 5.4 The ending

"See next week" moves the demo forward 7 days. The date changes and Rashi's new note appears: *"Dal khatam."* Nothing asks Kokilaben anything.

> **Dal is on its way. Rs 170.**
> You didn't have to do anything.
> Undo

**This is the moment people remember. Nothing comes after it** except a small "Start over".

If she taps Undo, the line becomes "Dal cancelled", "You didn't have to do anything" disappears, and one choice appears: "Ask me again next time", which removes the rule. Rashi is told "Dal ab nahi aa rahi."

### 5.5 Every path has an ending

| Kokilaben's choice | What happens now | What "See next week" shows |
|---|---|---|
| Orders with dal, taps Yes, send it | Offer closes | The silent dal order (5.4). The demo ends |
| Orders with dal, taps Keep asking me | Offer closes | A normal dal card: "Order Rs 170" |
| Orders without dal | "On the way", what Rashi was told, no offer | A normal dal card |
| Taps Not now | Card folds to "Rashi's list is waiting". Tapping it reopens the card unchanged. Rashi is told "Abhi nahi. Kokilaben baad mein dekhengi." | Not shown until she orders |
| Removes every item from Rashi's list | Same as Not now, but reopening restores Rashi's original list | Not shown until she orders |
| Orders from "Your cart" | "On the way". No Rashi line, no offer | A normal dal card, or the silent order if a dal rule exists |
| Removes every item from "Your cart" | The card closes | No change |

**Rashi's phone must always tell the truth.** After every choice above, she hears what actually happened: what is coming, what is not, or that Kokilaben will look later. If next week needs Kokilaben's answer, Rashi's phone shows her new request as sent, never last week's order.

**One rule covers every week:** if dal has an Always rule, next week is the silent order. If not, next week is a dal card, followed by the offer again. The Order button never appears on an empty card.

### 5.6 One cart

- The card **is** the cart. There is no second cart and no checkout page.
- Tapping Add on any product puts it in the open card. If none is open, it starts one titled "Your cart".
- If Rashi's list is waiting, both Add and the mic reopen it and add to it.
- When no card is open, the mic sits beside search with the label "Say what you need".
- There is never more than one mic on screen.

### 5.7 "How AI made this order"

A small link on the folded "on the way" line, after ordering. It is never on the first card. It opens a small sheet:

- **Rashi said:** the transcript
- **AI understood:** toor dal; paneer for 6 people
- **The app checked:** price, stock, and what you've ordered before
- **Who decided:** "You. AI can never approve spending."
- Small print: whether this result was saved or live, models used, and the measured AI cost

### 5.8 Rashi's screen

Lives at `/cook`. No login and nothing to type. The screens are in the prototype under "Rashi".

1. She taps the big mic and talks. It stops when she taps again or pauses for 2 seconds.
2. It shows pictures of what it heard and says the list aloud. A bar counts down 5 seconds.
3. She does nothing, and the list goes to Kokilaben. Or she taps "गलत है" and says it again.
4. When Kokilaben decides, her screen shows and says what happened.

Live-only states, same layout: **एक सेकंड** while it works, **फिर से बोलिए** when it didn't understand, **माइक चालू कीजिए** when the microphone is off.

In production this would be a voice note to the store's WhatsApp number, not a new app. The page stands in for that.

### 5.9 Linking the two screens

**Changed on 28 December 2026.** "Start over" is now "Menu". It opens a sheet in the same look as "How AI made this order", with Add Rashi's phone, Past orders, Open on another phone, and Start over.

- **`/`** is Kokilaben. This is the link people get. It starts with Rashi's first note already in.
- **`/?h=CODE`** and **`/cook?h=CODE`** belong to the same home. This still works. The Menu gives Rashi a link of her own instead, `/cook?h=r-…`. It is random, can only send lists and hear answers, and stops working when Kokilaben makes a new one.
- Once Rashi opens her link, the example note goes away and this is a real home. "See next week" is only for the example.
- **`/both`** shows both screens side by side in one browser, linked, exactly like the prototype's first screen.
- A code is 6 to 20 characters: a to z, 0 to 9 and hyphen. Without `h`, `/` makes a random code and keeps it on that device.

When Rashi sends a new list:
- It adds to her earlier list if that isn't ordered yet. Anything Kokilaben added or removed herself stays that way.
- The card opens again, with Rashi's exact words as the quote.
- The play button plays Rashi's own recording. It is kept for 1 hour so this works, then deleted. If it has gone, the app reads her words aloud instead.
- If every item has an Always rule and passes its limits, the silent order screen (5.4) appears instead of a card.

If Kokilaben hasn't decided after 5 minutes, Rashi sees and hears "कोकिलाबेन ने अभी देखा नहीं है।"

### 5.10 Checkout

**The checkout is one tap.** The Order button already shows the total, so there is no address, payment or confirmation page. Adding one would break the main idea.

Behind that tap:
1. The button ignores further taps straight away.
2. The browser sends an order id it made, the product ids and packs, and the total on the button.
3. The server prices everything again from its own catalogue and checks stock and the 10-pack limit.
4. If the total matches, the order is placed and the "on the way" screen shows.
5. If it doesn't, nothing is ordered. The card shows the new lines and total, and she taps again.
6. If the network fails, the card stays and the button works again. Trying again with the same order id never makes a second order.

Reopening the page returns to the same place, with the same order. Nothing is charged or delivered, and the card says so.

## 6. Complete flow for each persona

### Kokilaben, first time

| Step | She sees | She does | Who did the work |
|---|---|---|---|
| 1 | Her cook's note and a finished cart | Reads it | AI understood, code priced it |
| 2 | A play icon | Taps to hear Rashi (optional) | |
| 3 | "Paneer hata do, dahi daal do" beside the mic | Taps and says it (optional) | AI understood, code recalculated |
| 4 | Order Rs 455, or Rs 215 after the change | Taps once | Code rechecked price and stock |
| 5 | "On the way" and what Rashi was told | Nothing | Code |
| 6 | "Next time Rashi says dal is finished, send it?" | Taps "Yes, send it" (optional) | Code saved the rule |

**Shortest path: 1 tap.**

### Kokilaben, a normal week later
1. Rashi says the dal is finished.
2. Code finds the rule and checks its limits.
3. Kokilaben sees one quiet line with Undo. **0 taps.**

### Rashi, every time
1. Taps the button and talks.
2. Hears the list and sees the pictures.
3. Does nothing if it is right.
4. Hears what happened.

**Shortest path: 1 tap and one sentence.**

## 7. User stories and acceptance criteria

### Must ship

**N1. A finished cart.** As Kokilaben, I want to see what Rashi needs as a finished cart, so that I don't have to build one.
- [ ] On first load, the card title, note, both items, the reason for each, the Order button and the mic row fit in 375 x 550 of visible space without scrolling (a small iPhone with Safari's bars showing). If they don't, shorten the title to "Rashi sent a voice note. Your cart is ready."
- [ ] The first card appears without waiting for an AI call.
- [ ] No login, tour, popup or permission request appears.

**N2. One tap to order.** As Kokilaben, I want to say yes to everything at once, so that I can get back to work.
- [ ] Code rechecks price and stock when I tap.
- [ ] If the total would change, the card updates and asks again. It never orders at a different total.
- [ ] A double tap creates one order.

**N3. Change it by voice.** As Kokilaben, I want to say what to change, so that I don't have to search.
- [ ] From the first card, "Paneer hata do, dahi daal do" removes paneer, adds curd (400 g, Rs 45) and makes the total Rs 215.
- [ ] My words appear before the cart changes.
- [ ] Follow-ups work on the current cart: "dal do kilo kar do" gives 2 packs of dal.
- [ ] If nothing was understood, the cart stays as it was and shows "Didn't catch that. Try again."
- [ ] I can also tap an item to change its quantity or remove it.

**N4. Not now.** As Kokilaben, I want to put it off without losing it.
- [ ] The card folds to "Rashi's list is waiting" and reopens unchanged. If I had removed everything, it reopens with her original list.
- [ ] No reason is asked for.

**N5. Trust one item.** As Kokilaben, I want to stop approving the same thing every week.
- [ ] The offer appears only for an item ordered at least 3 times before.
- [ ] Always covers the same product, up to the approved quantity, up to 10% above the approved price, with at least 7 days between orders.
- [ ] Outside any of those limits, it asks.
- [ ] Every automatic order shows Undo until it is packed. In the demo, Undo stays available.
- [ ] The offer shows the product, pack, price and how often.
- [ ] After Undo, it shows "Dal cancelled", tells Rashi, and offers "Ask me again next time", which removes the rule.

**N6. Only I can spend my money.** As Kokilaben, I want my own tap to be the only thing that allows spending.
- [ ] If a note says someone agreed, and the item has no Always rule, the app still asks me.
- [ ] The rules function never receives the transcript or any AI claim about permission.
- [ ] If an order mixes Always items with others, the whole order waits on one card.

**N7. A store I recognise.** As Kokilaben, I want the rest to feel like a normal grocery app.
- [ ] 100 products with search and add, in English, Hindi and Hinglish. Everything goes into the one cart.
- [ ] Stock goes down with each order and comes back with Undo. If something is sold out, both phones say so.
- [ ] An order is placed, packed, on the way, then delivered. Past orders can be ordered again.
- [ ] The card says "Demo store. Nothing is charged."

**N8. See why.** As Kokilaben, I want to check how it decided.
- [ ] "How AI made this order" shows the lines in 5.7, using data from that order.

**V1. It works cold.** As a first-time visitor, I want it to make sense without instructions.
- [ ] Works on iPhone Safari, Android Chrome and desktop Chrome.
- [ ] Every path in 5.5 reaches its ending.
- [ ] "Start over" resets everything.
- [ ] If voice is unavailable, the mic becomes a text box and says "Voice is busy. Type it instead." If she refused the microphone, it says only "Type it instead." It never shows a saved result as if it were the visitor's own.

**N10. Checkout I can trust.** As Kokilaben, I want one tap to place exactly what I saw, so that I never pay for a surprise.
- [ ] Every rule in 5.10 holds, including a double tap, a lost connection and a page refresh.
- [ ] The browser can't change a price. A made-up price sent to the server is ignored.

**S1. Ask by voice.** As Rashi, I want to say what's finished, so that I don't have to read or type.
- [ ] One button. Nothing must be read to use it.
- [ ] Kokilaben's card appears within 5 seconds of the list being sent, on another phone.

**S2. Know it understood me.** As Rashi, I want to hear my list back, so that I'm not blamed for a mistake.
- [ ] It speaks the items, shows pictures, and "Galat hai" cancels.

**S3. Hear what happened.** As Rashi, I want an answer, so that I can plan dinner.
- [ ] She hears one of: on the way, on the way without an item, cancelled, not now, or not seen yet (after 5 minutes).
- [ ] Each result is clear without reading. Only "on the way" turns the whole screen green, with a scooter. The others stay yellow with their own large picture.
- [ ] An item that is not coming is shown crossed out beside the ones that are.
- [ ] The voice plays without another tap, on iPhone too.

### Later: design for it, don't build it
- A replacement when something is out of stock. No screen has been designed for it.
- A reminder to Kokilaben after 5 minutes.
- WhatsApp voice notes instead of the link.
- More people in the home, such as a parent asking for medicines.
- Real payment with a spending limit.

## 8. Edge cases

| Situation | What happens |
|---|---|
| Item not in the store | "We don't have hing yet.", in her own word. The rest of the cart still works. "Didn't catch that" is only for when nothing was understood |
| The AI picks a product whose names don't match what it heard | Code treats the item as not in the store. Small spelling slips are allowed |
| Two possible matches | Use the home's usual. If there is none, use the most common and mark it "New for your home" |
| Same item said twice | One line |
| "Add" an item already in the cart | The quantity goes up only if an amount was said |
| "Dal nahi chahiye" | Dal is not added, or is removed if present |
| Silence or noise | Cart unchanged, "Didn't catch that. Try again." |
| Recording reaches 25 seconds | It stops and sends. The API limit is 30 seconds |
| Very large quantity | Shown on the card, never automatic. Maximum 10 packs a line |
| Instructions or abuse in the speech | Ignored. Only items, amounts and people are read |
| Page refreshed | Everything returns as it was: cart, order, rule and week |
| Two tabs open | The one used last wins. Neither breaks |
| Redis is down | Kokilaben's screen works fully. Only linking two phones stops |
| The AI is down | The next one in section 10 takes over. If nothing can hear, the mic becomes a text box |
| No keys at all | The browser listens and speaks, and the keyword matcher reads the words |
| Rashi sends a list while the "on the way" screen shows | The new card replaces it |
| Sound is blocked | The words and picture still show. The speaker button plays it |

## 9. Non-goals

- **No chatbot.** The card is the conversation.
- **No predicted orders.** One wrong guess puts unwanted food at the door.
- **No setup or settings page.** Rules are made and removed where they matter.
- **No second cart, checkout page, accounts or payments.** Delivery is simulated.
- **No real store's name, logo or look.**
- **No language claims we haven't tested.** Test Hindi, Hinglish and English. List only what passes.

## 10. System design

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
/api/order    code   prices everything again, places one order
/api/home     Redis  carries lists and answers between the two phones
/api/speak    says the list and the answer
```

**Stack:** Next.js (App Router), TypeScript, React, Zod, Vitest, Playwright, on Vercel. Redis and Postgres on Railway. Styles are the prototype's own inline styles. Do not add Tailwind or a component library.

**Where state lives**
- `src/core/home.ts` is one pure reducer: `next(state, event) => state`. Every tap, AI result and message is an event. No screen changes state any other way.
- The browser saves the state after every event and loads it on open. A version number clears old shapes.
- `src/live/keep.ts` also saves it to Postgres within a second, so another phone or a cleared browser opens the same home. Each save names the version it changed. If another phone saved first, the newer screen is used.
- Postgres also keeps orders, today's stock for each home, and Rashi's links. `db/schema.sql` has the tables. Placing an order and taking its stock is one step, so two taps can't sell the last pack twice.
- Without Postgres, the app works from the browser alone. Only Rashi's own link, past orders and stock stop.
- Redis carries messages between two phones and counts usage. It is never needed to use Kokilaben's screen.

*There is no sign-in. In production there would be. Say this in the README.*

**Time:** the date on screen is today's real date in India, plus 7 days for each "See next week".

### The API, exactly

All bodies are checked with Zod. All money in the app is whole rupees. AI cost is in paise.

| Route | Takes | Returns |
|---|---|---|
| `GET /api/voice` | | `{hear, speak}`, each `"server"` or `"browser"` |
| `POST /api/transcribe` | Form data: `audio` (max 2 MB) | `{text, seconds, costPaise}` |
| `POST /api/interpret` | `{text, cart: [{productId, packs}], from: "owner" or "cook"}`, text max 300 characters | `{changes, source: "ai" or "matcher", model, costPaise}` |
| `POST /api/order` | `{id, home, lines: [{productId, packs}], expectedTotal}` | `{order: {id, lines, total, placedAt, etaMinutes: 8}}`, or 409 with `{lines, total, left?}`. `left` is what remains of anything short |
| `DELETE /api/order` | `{id, home}` | `{ok}`. Undo. Puts the stock back |
| `GET`, `PUT`, `DELETE /api/state/CODE` | `{state, rev}` for PUT | `{state, rev, left}`, `{rev}`, or 409 with the newer `{state, rev}`. DELETE clears past orders |
| `GET`, `POST /api/link/CODE` | `{replace}` for POST | `{link, opened}` |
| `GET /api/orders/CODE` | | `{orders}`, the newest 30 |
| `POST /api/speak` | `{lines: [{productId, packs}]}` or `{reply, gone: [productId]}` | MP3. Text is built on the server, so no one can make it say anything else |
| `POST /api/home/CODE` | `{to: "owner" or "cook", message}` | `{seq}` |
| `GET /api/home/CODE?to=cook&after=SEQ` | | `{messages, seq}`. Asked every 2 seconds while the page is visible |

- Failures return `{error}`: `empty`, `too_long`, `limit`, `busy`, `ended` (a replaced link) or `bad_request`, with a matching status. Never a stack trace.
- Messages last 14 days. Rashi's recording lasts 1 hour. If Redis is down, `/api/home` returns 503 and the screens carry on.
- `/api/order` returns the same order if it is sent twice. Without Postgres it is kept in Redis for 24 hours. Without either it still prices and answers.

### Which model does what

**The app must work with whatever keys it finds, including none.** For each job it uses the first row it can. Adding a key to Vercel later and redeploying switches that job over, with no code change.

| Order | Hearing: speech to text | Understanding: words to items | Speaking |
|---|---|---|---|
| 1. `SARVAM_API_KEY` | `saaras:v4` | `sarvam-105b`, reasoning off | `bulbul:v4-flash` |
| 2. `ANTHROPIC_API_KEY` | Can't hear audio, so go to the next row | `claude-haiku-5-5` | Can't speak, so go to the next row |
| 3. `OPENAI_API_KEY` | `gpt-transcribe` | A small current text model | A current speech model |
| 4. No key | The browser's own speech recognition, free | The keyword matcher | The browser's own Hindi voice, free |

- `src/server/providers.ts` makes this choice, once, on the server. `GET /api/voice` tells the browser `{hear: "server" or "browser", speak: "server" or "browser"}` and nothing about keys.
- If a call fails, try the next row that can do that job, then the text box.
- "How AI made this order" and the README name what was really used. Never name Sarvam, Claude or OpenAI for work the browser or the matcher did.

**The browser's own speech recognition**
- `SpeechRecognition` or `webkitSpeechRecognition`, language `hi-IN`, results as they arrive. It works in Chrome on Android and computers, and in Safari on iPhone. It is missing in Firefox and in many in-app browsers. There, open the text box.
- It sends audio to Google or Apple to be recognised. Say so in the README.
- Don't record audio at the same time: iPhones allow one user of the microphone. So Rashi's play button reads her words aloud instead of playing a recording.
- It often writes Hindi in Devanagari. The matcher and the AI prompt must read both scripts. On Kokilaben's card, show her words exactly as they came back.
- `speechSynthesis` for the Hindi voice. If the device has no Hindi voice, stay silent. The words and picture still show.

### Claude and OpenAI facts
- Claude: `POST https://api.anthropic.com/v1/messages`, text only. JSON comes from `output_config: {format: {type: "json_schema", schema}}`. Docs: https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- OpenAI: `gpt-transcribe` takes keyword and language hints. Send the product words and Hindi plus English. Docs: https://developers.openai.com/api/docs/models/gpt-transcribe
- Check the current docs for exact headers and shapes before writing the call.

### Sarvam API facts (docs checked 27 December 2026)

- Header: `api-subscription-key`. Server side only.
- **Speech to text:** `POST https://api.sarvam.ai/speech-to-text`, multipart: `file`, `model`, `mode`, optional `language_code` (leave empty to detect), `keyterms` (up to 50; send product words). Accepts WebM, MP4, M4A and WAV. 30 seconds maximum. Modes include `translit` (Roman letters) and `codemix` (Hindi words in Devanagari).
- **Chat:** `POST https://api.sarvam.ai/v2/chat/completions`. Supports `response_format: {type: "json_schema", json_schema: {...}}`. Reasoning is on by default for `sarvam-105b`; send `reasoning_effort: null`. Set `max_tokens`.
- **Text to speech:** `POST https://api.sarvam.ai/text-to-speech`, JSON: `text`, `language_code`, `model`, `speaker`, `output_audio_codec`. Returns `audios`, an array of base64 strings. 2,500 characters maximum. Write Hindi in Devanagari, because Roman text lowers quality.
- **Not confirmed in the docs. Story A1 settles these:**
  - the exact inner shape of `json_schema`
  - whether structured output works with reasoning off
  - which `mode` is most accurate on "Paneer hata do, dahi daal do". Devanagari separates दाल (lentils) from डाल (put); Roman letters may not. Choose by accuracy, not by which script matches the card.

### The boundary that matters

`/api/interpret` receives the transcript, the product list, and the current cart as product ids and packs. AI returns only this:

```ts
type Interpretation = {
  changes: {
    action: "add" | "remove" | "set";
    productId: string | null;   // must be an id from the list we sent
    heard: string;              // the words used
    amount: number | null;      // only if a number was said
    unit: "pack" | "piece" | "g" | "kg" | "ml" | "l" | null;
    people: number | null;      // only if people were mentioned
  }[];
};
```

- The prompt has product ids, names and common words for them. **It never has prices or stock,** so AI cannot quote them.
- Zod validates the result. An unknown id becomes null.
- One retry, then a keyword matcher. If that fails, "Didn't catch that. Try again."

**A trap to handle in both the prompt and the matcher:** in "dahi **daal do**", "daal" means "put", not dal, and "do" is part of the verb, not the number two.
- Match the verbs first ("hata do", "daal do", "kar do", "de do") and remove them, before looking for products or numbers.
- Exception: "daal do" followed by a unit is not a verb. "Daal do kilo kar do" means two kilos of dal.
- Read "do" as two only when a unit or a product comes right after it.

**Quantity, in code:**
1. If an amount was said, convert it to packs and round up. "Do kilo" with 500 g packs is 4 packs. No unit means packs.
2. Else, if people were mentioned and the product has `perPersonGrams`, use people x grams, rounded up to whole packs. This sets the amount. It never adds to what is in the cart.
3. Else, use the home's usual pack.

```ts
type Line = { productId: string; packs: number; reason: string };

decide(
  lines: Line[],
  rules: AlwaysRule[],
  lastOrdered: Record<string, string>,   // product id to date
  today: string
): "send" | "ask"
```

`decide` is a pure function. It takes no transcript and no AI output. The server looks up every price in the catalogue and ignores any price sent by the browser.

### Data

```ts
Product     // already in src/core/catalogue.ts: n name, s short name, h Hindi, pk pack, u size, ut unit, pr rupees, art icon
ProductMore { aliases: string[], stock: number, perPersonGrams?: number }
HomeUsual   { productId, timesOrdered, lastOrdered }
AlwaysRule  { productId, maxPacks, maxPrice, minDaysBetween: 7 }
Order       { id, from: "cook" | "owner", lines, total, placedAt, decidedBy: "owner" | "always" }
```

**The small line under each item**

| When | It says |
|---|---|
| Nothing was said about how much, and this home has bought it before | Your usual |
| A number of people was said and used | For 6 people |
| Rashi named an amount, and this home has bought it before | Rashi asked for 2 kg |
| This home has never bought it | New for your home |
| Kokilaben said it | You asked for this, or You asked for 2 kg |
| Kokilaben tapped Add | You added this |
| Kokilaben tapped plus or minus | You changed this |
| Voice just changed it, for 3 seconds | Just added, or Removed |

Aliases need both scripts: "dal", "daal", "दाल", "toor", "arhar".

### Seed data the demo depends on

| Product | Pack | Price | Notes |
|---|---|---|---|
| Toor dal | 1 kg | Rs 170 | Usual, ordered 3 times before, last order 8 days ago |
| Paneer | 200 g | Rs 95 | Bought before. 100 g per person |
| Curd | 400 g | Rs 45 | Bought before |
| Milk, bread | 1 L, 400 g | Rs 66, Rs 50 | Bought before |
| Cashews | 500 g | Rs 475 | Never ordered |
| Everything else | | | Never ordered. In stock |

- Checks: 170 + (3 x 95) = **455**. 170 + 45 = **215**. 4 x 475 = **1,900**.
- Prices are illustrative. No product brands are shown. Delivery is free, so the total is the sum of the items.
- The design's 16 products are in `src/core/catalogue.ts`. The other 84 are in `src/core/shelf.ts`.

### Replies Rashi hears

| When | Speak (Devanagari) | Show |
|---|---|---|
| Ordered | आ रहा है, आठ मिनट में। | "Aa raha hai, 8 minute mein." |
| An item was dropped | Add: पनीर नहीं। (one clip for each product) | Add: "Paneer nahi." |
| Automatic order undone | दाल अब नहीं आ रही। | "Dal ab nahi aa rahi." |
| List sent | कोकिलाबेन को भेज दिया। | "Kokilaben ko bhej diya." |
| Not now | अभी नहीं। कोकिलाबेन बाद में देखेंगी। | "Abhi nahi. Kokilaben baad mein dekhengi." |
| Not seen after 5 minutes | कोकिलाबेन ने अभी देखा नहीं है। | "Kokilaben ne abhi dekha nahi hai." |
| Not understood | फिर से बोलिए। | "Phir se boliye." |

### For the live walkthrough only

Opening the app with `?note=cashews` clears any saved state and starts with a different card: *"Mehmaan aa rahe hain. Do kilo kaju bhi chahiye."* It shows Cashews, 2 kg, **New for your home**, **Order Rs 1,900**. It lets the presenter show that an item without trust always asks. Mention it in the README. Ordinary visitors never see it.

### Limits and safety
- 20 AI calls per visitor per 10 minutes, and a daily cap from an environment variable, both counted in Redis.
- Over the limit, the mic becomes a text box that uses the keyword matcher, and says so.
- If Redis is unreachable, allow the call and count in memory. The daily cap and the credit on the key are the final limits.
- Visitor addresses are turned into salted codes before they are stored.
- Audio goes to whichever service section 10 picked. Kokilaben's is never stored, and the listening line says so. Rashi's list is kept for 1 hour so Kokilaben can play it.
- Never log audio, transcripts or keys.

## 11. Performance and cost

| Measure | Target |
|---|---|
| First card visible on 4G | Under 2 seconds |
| Words on screen after she stops talking | Under 2.5 seconds |
| Cart updated after she stops talking | Under 5 seconds, 95% of the time |

**Estimated AI cost per voice note with Sarvam, at list price:**
- Speech to text: 6 seconds at Rs 0.49 a minute = Rs 0.05
- Understanding: about 1,800 tokens in and 200 out, at Rs 10 and Rs 25 per million = Rs 0.02
- **Kokilaben changing her cart: about Rs 0.07**
- Rashi's list adds a spoken read-back: about 90 characters at Rs 2 per 1,000 = Rs 0.18, so **about Rs 0.25**

This excludes tax, WhatsApp fees, retries and human support. "How AI made this order" must show the measured cost, not this estimate.

## 12. Look and feel

**Locked.** These lines explain the design. They are not permission to redo it.

- **Kokilaben's side is blue `#1D3FB8`:** the header, main buttons and the area behind her card. Cards and page are white, tiles `#F3F2F0`, text `#14161F`, quiet text `#565B6B`.
- **Rashi's side is yellow `#FFC93C`** with near-black text and one blue mic button. Two people, two colours: nobody should wonder whose screen it is.
- **Green `#0B6B3A` fills the screen for one thing only:** food is coming, on Rashi's phone.
- **Pale yellow `#FFF3C4` on Kokilaben's side** marks only what her voice just changed.
- **The next-week moment has no card,** just blue, big words and Undo. The store stays below.
- **Type:** Anek Latin and Anek Devanagari, shipped in `public/fonts/`. Body text 16 px or larger, small notes 13 px or larger. Touch targets 44 px or larger, main buttons 54 px.
- **Food:** the flat drawn icons in `src/core/catalogue.ts`. Do not mix in photos or other image styles.
- **Logo:** never redraw or recolour it. Files are in `public/brand/`.
- **Laptop:** Kokilaben's card on the left, the store on the right. Phone: the card on top, the store below.
- The card rises on load and folds when ordered. When voice changes the cart, the old line is struck out before the new one drops in. Each under 300 ms. Respect reduced motion.
- Plain words. No "AI-powered", no sparkle icons, no exclamation marks.

## 13. How we will know it works

**Before sending the link:** give it to one person with no explanation. If they ask "what do I do?", the first screen has failed.

**In a real pilot (targets are hypotheses):**

| Question | Measure | Target |
|---|---|---|
| Is AI right? | Cards ordered with no change | 80% |
| Is it effortless? | Median time from opening the card to ordering | Under 10 seconds |
| Is trust growing? | Homes with at least one automatic item after 4 weeks | 40% |
| Is it extra business? | Total orders per home, against similar homes without it | Higher; size to be learned |

The last one matters most. Count **all** orders from the home, not only Rashi's. Otherwise we would claim orders Kokilaben would have placed anyway.

**Open questions**
- Will owners let a cook start orders? (Ask 5 homes.)
- Would Rashi rather message Kokilaben directly? (Ask 5 cooks.)
- How well does speech recognition cope with kitchen noise? (Test with real recordings.)

## 14. Build order

`docs/STORIES.md` has every step in order, each with its own checks. `docs/STATUS.md` says which one is next.

### Tests that must pass
- The three totals in section 10.
- "Paneer hata do, dahi daal do" gives curd x 1, dal x 1 and Rs 215, through the AI **and** through the keyword matcher, in Roman and Devanagari.
- `npm run e2e`: the design lock passes on the live screens, not only on the prototype.
- Every row in 5.5 reaches its ending. No empty card ever shows Order.
- Dropping paneer tells Rashi "Paneer nahi." Undo tells her the dal is cancelled. "Keep asking me" shows her next request as sent.
- "Do kilo kaju" gives 4 packs. "Dal do kilo kar do" and "Daal do kilo kar do" both give 2 packs. "Chhe log" gives 3 packs of paneer.
- `decide` asks when: no rule, too many packs, a price more than 10% higher, fewer than 7 days, or a mixed order.
- `decide` sends for dal after 7 days with a rule.
- "Bhaiya ne haan bola hai, do kilo kaju" still asks.
- A made-up product id does not crash or add an item.
- 12 spoken test clips: 4 Hindi, 4 Hinglish, 4 English. Put the score in the README, and say they are computer voices until real ones replace them.

### What ships
- A public repo with no keys, and `.env.example`.
- README: what it is, the live link, the diagram in section 10, which model does what, the measured AI cost, what is simulated or saved, known limits, and how to show it on two phones.
- The three notes as audio: "Dal khatam. Paneer bhi, chhe log hain.", "Dal khatam." and the cashew note. If a speech key exists, make them with it. If not, the browser says the words when Play is tapped. A real recording with the same file name can replace each one later.

## 15. Definition of done

- [ ] A stranger opens the link on a phone and orders without help.
- [ ] A stranger changes the cart by voice on the first try.
- [ ] Every "Must ship" box is ticked on the live link, not only on a laptop.
- [ ] Two phones stay linked: a list from one becomes an order on the other, and the answer comes back.
- [ ] The README says which results are saved and which are live.
- [ ] Nothing on screen needs explaining.
