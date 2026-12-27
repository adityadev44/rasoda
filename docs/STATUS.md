STATE: BUILDING
NEXT: live check after C5, then D1

*Any agent should be able to carry on from this file alone. Keep it short and true.*

## Done before you started
- The approved screens run as React at `/`, `/cook` and `/both`, with simulated voice and orders.
- `npm run check` and all 9 design checks pass.
- Live link: https://rasoda-olive.vercel.app (opens without signing in). Every push to `main` deploys.
- Redis on Railway answers at its public address. `REDIS_URL`, `DAILY_AI_CAP` and `RATE_LIMIT_SALT` are in `.env.local` and Vercel Production.

## Browser checks pending
None.

## Blocked
None.

## Needs the owner
- Optional: a `SARVAM_API_KEY` in Vercel Production and `.env.local`. Then run `node scripts/check-ai.mjs` and `node scripts/make-audio.mjs`. Without it the app uses the browser's listening and voice.

## Choices made
- No AI key was set in the shell, so the app starts with the browser's listening and the keyword matcher.
- OpenAI is not used for speaking: its speech models close on 6 January 2027. The browser's Hindi voice does it.
- An AI price in dollars is shown in rupees at ₹93 to the dollar.
- `/api/transcribe` also takes `seconds`, because recordings don't carry their own length. It is used only for the cost.

- The design test now also answers `/api/voice` itself, like the two AI answers it already fixed. Test browsers have no speech recognition behind their button, so without a speech key the voice check could never pass. No check was loosened.
- A visitor without `?h=` never asks Redis for messages, because nobody else can have the code.
- An order waits at most 0.8 s for Redis. The server prices it either way.

## Design changes
None. Keep it that way.

## Log
Newest first. One line each: story, agent, what was done, what was checked.
- C1 to C6, Claude Code: Kokilaben's screen is live: saving, checkout, both ways of listening, voice changes, limits, the "How AI" sheet. Checked: 133 unit tests, 9 design checks, 16 new flow checks in `e2e/flows.spec.ts` with a stand-in recogniser, limits against the real Redis. Not checked: a real voice, and MP4 recording on an iPhone (needs a speech key and a phone). Odd: some computers never answer when sound is resumed, so recording doesn't wait for it.
- B4, Claude Code: one state for Kokilaben's whole screen (`src/core/home.ts`), with saving. Order ids now take one Redis trip. Checked: every row of PRD 5.5 and what Rashi is told, 130 unit tests, build.
- A1 to B3, Claude Code: provider choice and calls, server routes, one `say()`, cart, trust and matcher rules. Checked: 103 unit tests, build, every route by hand with and without Redis. Not checked: any paid AI call, because there is no key. Odd: Redis takes 1.5 s to connect the first time, so its time limit is 4 s.
- A0, Claude Code: GitHub, Vercel and Railway Redis connected. Checked: `npm run check`, 9 design checks locally and on the live site, Redis ping. Odd: Vercel's preset had to be set to Next.js, and Redis needed a TCP proxy for a public address.
- Starter: screens converted from the approved prototype. Checks pass.
