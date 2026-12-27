STATE: BUILDING
NEXT: F2: final check

*Any agent should be able to carry on from this file alone. Keep it short and true.*

## Done before you started
- The approved screens run as React at `/`, `/cook` and `/both`, with simulated voice and orders.
- `npm run check` and all 9 design checks pass.
- Live link: https://rasoda-olive.vercel.app (opens without signing in). Every push to `main` deploys.
- Redis on Railway answers at its public address. `REDIS_URL`, `DAILY_AI_CAP` and `RATE_LIMIT_SALT` are in `.env.local` and Vercel Production.

## Speech key added: do this before E1
`SARVAM_API_KEY` is now in `.env.local` and Vercel Production. `node scripts/check-ai.mjs` passes for all three jobs. Still to do, now that there is a key:
- [x] A1 and A2: the boxes marked "with a speech key" or "with a text key". Run `node scripts/make-audio.mjs`, and commit `public/audio/` and `e2e/audio/`.
- [x] `docs/AI.md`: real speeds and measured cost.
- [x] After the next deploy, `/api/voice` on the live site says "server" for both. Then test the live site with real voice (E1).
- Keep paid test calls few: the credit is small.

## Browser checks pending
None.

## Blocked
None.

## Needs the owner
- Voice needs a real phone test, on an iPhone and an Android phone: recording, and Rashi's phone speaking aloud. A robot can't do either.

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

## Design changes
None. Keep it that way.

## Log
Newest first. One line each: story, agent, what was done, what was checked.
- E1, Claude Code: a robot orders on the live site by voice, on one phone and on two, with the real AI. Checked: three runs in a row, seven times each for five speeds in docs/AI.md, first card in about half a second on slowed-down 4G. Odd: if she doesn't tap to finish, her words miss the PRD's 2.5 s target, because the 2 s of quiet counts.
- E2 and F1, Claude Code: broke it on purpose, and wrote the README. Checked: 139 unit tests, 44 local browser checks, silence and noise with the real AI, a wrong key, no Redis, six widths, keyboard only, keys not in the build. Fixed: a reply held while Rashi talks now waits until she has seen "say it again"; if the server is busy, her phone's own listening takes the next try; an unclear word is no longer turned into the nearest item.
- D1 to D3, A1 and A2, Claude Code: Rashi's screen, two phones with one code, and `/both` are live. The new Sarvam key hears, understands and speaks. 25 fixed sounds and 3 test clips made. Checked: 139 unit tests, 9 design checks, 24 flow checks (two real browsers through the real Redis), `check-ai.mjs` all right. Odd: the AI first read "aloo khatam" as remove. Fixed in the prompt.
- C1 to C6, Claude Code: Kokilaben's screen is live: saving, checkout, both ways of listening, voice changes, limits, the "How AI" sheet. Checked: 133 unit tests, 9 design checks, 16 new flow checks in `e2e/flows.spec.ts` with a stand-in recogniser, limits against the real Redis. Not checked: a real voice, and MP4 recording on an iPhone (needs a speech key and a phone). Odd: some computers never answer when sound is resumed, so recording doesn't wait for it.
- B4, Claude Code: one state for Kokilaben's whole screen (`src/core/home.ts`), with saving. Order ids now take one Redis trip. Checked: every row of PRD 5.5 and what Rashi is told, 130 unit tests, build.
- A1 to B3, Claude Code: provider choice and calls, server routes, one `say()`, cart, trust and matcher rules. Checked: 103 unit tests, build, every route by hand with and without Redis. Not checked: any paid AI call, because there is no key. Odd: Redis takes 1.5 s to connect the first time, so its time limit is 4 s.
- A0, Claude Code: GitHub, Vercel and Railway Redis connected. Checked: `npm run check`, 9 design checks locally and on the live site, Redis ping. Odd: Vercel's preset had to be set to Next.js, and Redis needed a TCP proxy for a public address.
- Starter: screens converted from the approved prototype. Checks pass.
