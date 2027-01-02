STATE: DONE
NEXT: Nothing left for an agent. The real voice and phone test in VOICES.md needs people: two boxes in STORIES.md (C3 and D1) wait for it

*Any agent should be able to carry on from this file alone. Keep it short and true.*

## Live link
https://rasoda-olive.vercel.app opens without signing in. Every push to `main` deploys. `SARVAM_API_KEY`, `REDIS_URL`, `DATABASE_URL`, `DAILY_AI_CAP` and `RATE_LIMIT_SALT` are in `.env.local` and Vercel Production. Keep paid test calls few: the credit is small.

## What works
- **Kokilaben, `/`:** the finished cart, one-tap order, changes by voice or typing, Not now, the dal rule, next week's silent order, Undo, and "How AI made this order".
- **Rashi, `/cook`:** she talks, sees pictures, hears her list, and hears what happened.
- **Two phones**, linked from the Menu with a private link, and `/both` on a laptop.
- **A home that stays:** cart, rules and orders are in Postgres on Railway. She can clear her browser and open her link.
- **The store:** 100 products, stock that runs out, delivery, past orders, order again. It is simulated.
- **When something fails:** no key, no network, no Redis, a busy server, a refused microphone, silence and noise each give the PRD's answer.

## What doesn't, or isn't known
- **No real phone has been tried.** Everything was checked in Chrome on a laptop. iPhone recording (MP4) and iPhone sound are built but unproven, so two boxes in STORIES.md (C3 and D1) stay open.
- **No real voice has been tried.** All 12 test clips are computer voices. 11 gave the right cart.
- **Slower than the PRD if she doesn't tap to finish.** Her words take 3.3 to 4.8 s after she stops, against a target of 2.5. The cart takes 4.6 to 5.6 s, against 5. The 2 seconds of quiet is most of it. See `docs/AI.md`.
- **Claude and OpenAI** are wired in but have never been called, because there is no key.
- **Without Redis,** `/cook` on its own can't send a list. `/` and `/both` still work.
- **PRD section 15 needs people:** a stranger ordering without help, and changing the cart by voice on the first try.

## Browser checks pending
None. If a live run fails with a missing "sent" or a missing order, read the next line first.
- **From the build laptop, open connections to the live site sometimes go dead for 10 to 20 s**, every few minutes at worst. The cause is not known. It is on the way to the site, not in the app: measured on 28 December, four separate long-lived connections froze in the same second for 16 s, one of them only fetching a sound file, while two other sites and brand new connections were fine. Also, those requests never appear in Vercel's log, plain static files stall too, and `nextjs.org` doesn't. The app tries again and never says "sent" early, but the tests wait only 10 s. Run again with nothing else running, `--workers=1 --max-failures=1`. The paid tests come last, so a failed run costs little.

## Blocked
None.

## Needs the owner
**Real voices and real phones.** Follow [`VOICES.md`](VOICES.md): 30 recordings from real people, then an iPhone and an Android phone together. No agent can do this part.

## Choices made
- The build started with no AI key. A `SARVAM_API_KEY` was added at 22:31 on 27 December, so Sarvam now does hearing, understanding and speaking. The browser and the matcher are the fallback.
- OpenAI is not used for speaking: its speech models close on 6 January 2027. The browser's Hindi voice does it.
- An AI price in dollars is shown in rupees at ₹93 to the dollar.
- `/api/transcribe` also takes `seconds`, because recordings don't carry their own length. It is used only for the cost.

- The design test now also answers `/api/voice` itself, like the two AI answers it already fixed. Test browsers have no speech recognition behind their button, so without a speech key the voice check could never pass. No check was loosened.
- A visitor without `?h=` never asks Redis for messages, because nobody else can have the code.
- An order waits at most 0.8 s for Redis. The server prices it either way.

- Three items or fewer look exactly as designed on Rashi's screen. More than six use smaller pictures, and the list scrolls if it must, so "गलत है" is never cut off. On a short phone her whole screen shrinks to fit.
- A list that can't be sent after three tries shows "फिर से बोलिए". It never says it was sent.
- `/cook` with no code pairs with `/` in the same browser. `/both` uses a home of its own.
- Local `npm run e2e` runs with no AI keys, so it is free and repeatable. The real AI is checked on the live site.

- Something the store doesn't have is named in her own word: "ande" stays "ande". With no AI, code still names it if the words clearly ask for it.
- On Rashi's phone, "ande दुकान में नहीं है।" says what the store doesn't have. A list with only such items isn't sent.
- A second list adds to one that isn't ordered yet. Asking for the same thing twice is one line, and the bigger amount wins. The example note makes way for the first real list.
- A code that can't work shows "This link doesn't work". Lists wait 14 days for a phone that is off.

- Her screen is saved whole, as one record, and products stay in code because they carry the drawings. Orders, stock and links have tables of their own.
- Stock belongs to each home and fills up every morning in India, so one visitor can't empty another's shelves.
- Only the open cart's words are saved with a home. No history of what was said is kept.
- An amount said once goes to the item it was said with. The AI sometimes gave "two kilos of rice" to the bread too.
- Eggs, hing and cheese are left out on purpose, so "We don't have eggs yet." can be seen.
- The app logs in to Postgres with a role that can't change tables. The connection is encrypted, but Railway's certificate is its own, so it isn't verified.

## Design changes
Asked for by the owner on 28 December 2026. The design checks pass unchanged.
- `KokilabenView.tsx`: "Start over" in the header is now "Menu", except on `/both`, and it opens the sheets in `src/live/HomeSheet.tsx`. Three small edits: the word, what it does, and a place for the sheet.
- A sold-out product's button says "Out of stock" in grey.
- After "on the way", the same card says "delivered", and Rashi sees a tick.

## Log
Newest first. One line each: story, agent, what was done, what was checked.
- Z1, Claude Code: a trial of a real shop, on a developer's own computer only (`/zepto`, 404 when deployed): plain items are searched with no AI, a dish goes to an agent where the AI only lists ingredients and code searches, limits, sizes packs and adds to the cart when asked. Order and payment tools cannot be called. Sign in with `node scripts/zepto-connect.mjs`. Checked: unit tests, three dishes on the real service, add to cart then emptied. Z2: a question ("which atta", "X vs Y") shows the shop's own results in order with price per kg worked out by code, no AI, and adds only the one picked. Not checked: speaking into this screen, a second account.
- Taste with no dish, Claude, found by the owner: "teekha banana hai" made Rashi's phone ask her to repeat, or the AI invented a dish. `noDish()` in `src/core/recipe.ts` now asks which dish, on both phones. Checked: unit and browser tests, then the live site.
- False "We don't have dal", Claude Code: asked for hing, the AI sometimes repeated the cart too, and the app then said it doesn't have dal or paneer. Something we sell is now never called unsold. Checked: 18 of 18 with the real AI, unit and browser tests.
- Dead connections, Claude Code: a cleared browser that opened her link while the connection was dead kept the example cart and never asked again. Now it does, and every failed call tries again after 1, 2, 4, 8, then 10 s, not always 10. Also: no chickpeas or rice in a sambar unless named, and the README's Blinkit figures have a source. Checked: 296 unit tests, all browser tests, a new one that cuts the connection, 14 of 14 sambar and dal tadka with the real AI. Not found: why connections from the build laptop go dead. It didn't happen in 5 minutes of measuring.
- Recipes, Claude Code: sambar added nothing about 4 times in 10, and dal tadka could lose its dal. Two causes. The AI ran through the whole shop until its answer was cut off, so the prompt and the schema now say when to stop. And as it began to write "toor dal", the only id it could finish was "tomato", so toor dal is `toordal` in the recipe prompt. A thing named twice in one dish is bought once. The six-widths check now waits for the 10 seconds Rashi gets with five or more items. Odd: a new product whose everyday name starts like another id can slip the same way.
- Eggs, non-veg and sizes, Claude, asked for by the owner: 8 more products at the end of the list or beside their big pack (`SMALLER`, `NON_VEG` in `src/core/shelf.ts`), `sized()` in `src/core/names.ts`, and informal verbs such as "kar de". Design change: the non-veg mark on store cards. Checked: unit and browser tests, then the live site.
- `/both`, Claude, asked for by the owner: Rashi's phone is on the left and Kokilaben's on the right, because the story starts with Rashi.
- Dishes, Claude, asked for by the owner: `src/core/recipe.ts` and `plan()` in `src/server/providers.ts`. A second AI question, sent at the same time as the first, only when she talks about cooking. Checked: unit and browser tests, and about ten dishes typed on the live site.
- Live list, Claude, asked for by the owner: Kokilaben's phone sends a silent `cart` message on each change, Rashi's phone shows the list (`list` and `way` in `src/core/cook.ts`), and her "hata do" takes items off it. Design changes, also asked for: − and + on store items instead of "3 in cart", the list under Rashi's mic, smaller tiles past three items, and a capsicum that looks like one. `design/prototype.html` was rebuilt from `src/prototype` to match. Checked: all unit and browser tests with a local Postgres and Redis, then the live site.
- Understanding, Claude: changes that name no product ("sab hata do", "sirf 4 log hain"), dishes, other Indian languages, sums on the cart (`relative` in `src/core/names.ts`), and times such as "kal subah". Words that hold no item now get "I can only change items", not "Didn't catch that", which is kept for silence. README: the value test and the idea. Checked: unit tests, design and flow checks, then the live site.
- Proper app, live check, Claude Code: found on the live site: a refresh while a save was on its way brought back the older screen and lost the last tap. Each copy now remembers which saves it already contains, so an older one never comes back. Checked: a browser test that failed without the fix, and unit tests with answers lost over several refreshes.
- Proper app, steps 4 and 5, Claude Code: 100 products, longest name wins, sheets take the keyboard focus, and the real voice test kit. Checked: 232 unit tests, 58 local browser checks, `check-ai.mjs` all right, 32 of 32 new product phrases and 29 of the 30 lines in VOICES.md typed to the real AI (the last one's name was then added). Not checked: real voices and real phones.
- Proper app, steps 2 and 3, Claude Code: homes, orders and stock in Postgres, Rashi's private link, past orders, delivery. Checked: 222 unit tests, all local browser checks against a throwaway database.
- Proper app, step 1, Claude Code: a bad link never says sent, lists add up, Rashi hears what isn't sold. Checked: 206 unit tests, 50 local browser checks.
- Owner's fixes, Claude Code: (1) code checks every AI pick against the product's names, (2) "We don't have eggs yet.", (3) Rashi's first note was really read once by Sarvam, and the sheet shows the models and ₹0.04, (4) a number of people sets the amount. Checked: 198 unit tests, build, all local browser checks, `check-ai.mjs`, 12 clips still 11 right. Odd: the AI used to leave out unsold items, and once dropped the milk said with them. Fixed in the prompt. Its answers vary between calls, so the first push missed "Add a dozen eggs please" on the live site. Code now fills any gap. Asking the AI to list items first was tried and dropped, because it broke tomatoes. For four people it also returned an amount of 4, which code now ignores.
- F2, Claude Code: the full live run passed, 46 of 46 in one run, real AI voice included, with no app or test changes. It took three full tries: the first had 3 failures and the second stopped at 1. Those failures are the dead connections described under "Browser checks pending". Checked: `npm run check`, Vercel's request log around the failures (no server errors), and 25 repeats of Rashi's send (all sent, one after 23 s).
- F2, Claude Code: a fresh clone passes `npm ci`, check and all 44 browser checks once `.env.local` is in place (10 need Redis). Live voice passes. In the full live run 39 passed and 7 failed: the six width checks in `break.spec.ts` and the date check in `flows.spec.ts`. At least the 320 width failure was a console error the test itself causes on the live site (it blocks `/api/interpret`), so that one address is no longer counted. The date check was a page load that timed out. Run again alone, three at a time: date, 320, 390, 430 and 1280 pass; 375 (a tap timed out) and 768 (words didn't appear) failed, cause not known, then both passed one at a time. So every live check has passed at least once, but not all in one run. All six widths pass locally.
- E1, Claude Code: a robot orders on the live site by voice, on one phone and on two, with the real AI. Checked: three runs in a row, seven times each for five speeds in docs/AI.md, first card in about half a second on slowed-down 4G. Odd: if she doesn't tap to finish, her words miss the PRD's 2.5 s target, because the 2 s of quiet counts.
- E2 and F1, Claude Code: broke it on purpose, and wrote the README. Checked: 139 unit tests, 44 local browser checks, silence and noise with the real AI, a wrong key, no Redis, six widths, keyboard only, keys not in the build. Fixed: a reply held while Rashi talks now waits until she has seen "say it again"; if the server is busy, her phone's own listening takes the next try; an unclear word is no longer turned into the nearest item.
- D1 to D3, A1 and A2, Claude Code: Rashi's screen, two phones with one code, and `/both` are live. The new Sarvam key hears, understands and speaks. 25 fixed sounds and 3 test clips made. Checked: 139 unit tests, 9 design checks, 24 flow checks (two real browsers through the real Redis), `check-ai.mjs` all right. Odd: the AI first read "aloo khatam" as remove. Fixed in the prompt.
- C1 to C6, Claude Code: Kokilaben's screen is live: saving, checkout, both ways of listening, voice changes, limits, the "How AI" sheet. Checked: 133 unit tests, 9 design checks, 16 new flow checks in `e2e/flows.spec.ts` with a stand-in recogniser, limits against the real Redis. Not checked: a real voice, and MP4 recording on an iPhone (needs a speech key and a phone). Odd: some computers never answer when sound is resumed, so recording doesn't wait for it.
- B4, Claude Code: one state for Kokilaben's whole screen (`src/core/home.ts`), with saving. Order ids now take one Redis trip. Checked: every row of PRD 5.5 and what Rashi is told, 130 unit tests, build.
- A1 to B3, Claude Code: provider choice and calls, server routes, one `say()`, cart, trust and matcher rules. Checked: 103 unit tests, build, every route by hand with and without Redis. Not checked: any paid AI call, because there is no key. Odd: Redis takes 1.5 s to connect the first time, so its time limit is 4 s.
- A0, Claude Code: GitHub, Vercel and Railway Redis connected. Checked: `npm run check`, 9 design checks locally and on the live site, Redis ping. Odd: Vercel's preset had to be set to Next.js, and Redis needed a TCP proxy for a public address.
- Starter: screens converted from the approved prototype. Checks pass.
- 2027-01-01: Zepto screens rebuilt in the app's design (`/zepto`, `/zepto/both`, this computer only). Rashi's note reaches the owner's cart; add to cart, never order. Unit tests and build pass; 13 of 14 simulated turns, typed. Browser tests not rerun; voice tried with a stand-in microphone.
- 2027-01-01: Zepto cook screen: Hindi name for every item (the AI supplies it for dish ingredients), and a reply when the list goes into the cart, naming what was left out. Unit tests and build pass; one dish tried in the browser with a stand-in microphone. Simulated households not rerun.
- 2027-01-01: Zepto screens: usual list, occasions, removal by name, refusal of "order everything", status page at `/zepto/status`, ingredient names shown before the search, list kept across a refresh. Simulated households 16 of 16, typed and spoken.
- 2027-01-01: `/shop` added: the same flows on a public shop anyone can open, its own results under every row, a who-did-what trace, made-up shoppers in the app, answers kept for when the shop limits searches. Households 16 of 16 before the shop's limit was hit. Pushed to `main` the same day.
- 2027-01-01: Live `/shop` picked a biscuit for butter, egg puffs for eggs, water, and a fryum for bhindi. Code now reads the shelf the shop puts a product on. Unit tests and build pass; households 16 of 16 locally, picks read by hand. Browser tests not rerun.
- 2027-01-01: Tried requests nobody had tried on `/shop`. Words like "organic" and "amul" are now kept, dahi and curd are one thing, a big weight takes a bigger pack, meat is never a spice packet, and saved answers keep what the shop sent. Unit tests and build pass. The shop refused this laptop for 32 minutes partway, so the last changes are not checked against it. Browser tests not rerun.
- 2027-01-02: `scripts/eval-shop.mjs` types 22 requests at the public shop, follow-ups included, and says which answers are wrong. Fixed what it found: "make it for eight" invented a new dish, "make the atta 5 kg" lost the kg, plain atta picked jowar, and brand, cheapest, two-item compare, "order it" and "what's in my cart" were misread.
- 2027-01-02: Off-topic words get "I only help with grocery shopping". "Watch a shopper" can run every household with a scorecard. An hourly GitHub check (`scripts/health.mjs`) fails when the shop, AI or voice is down; it has not run on GitHub yet.
- 2027-01-02: The public shop can be used as a made-up family of five (its size and brands are followed), asks how many or how spicy after the list, offers dishes for a meal with no dish named, and reads "make it spicier" or "less spicy" (`src/core/help.ts`).
- 2027-01-02: `/shop` turned "ab chhe logon ke liye kar do, aur thoda teekha banana hai" into a new chicken curry. Size and heat are now read together by code (`adjust` in `src/core/help.ts`) and always change the dish that is there. One thing under two names is one line. "Under ₹200" works on one item, and other money is said, not converted. `/` opens `/shop` and `/both` opens `/shop/both`; the first version is at `/first`, and links with `?h=` still open it.
