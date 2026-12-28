# Build stories, in order

Work top to bottom. Each story leaves the live site working. Tick a box only after you have seen it work.

**If time is short, the order already protects what matters:** real voice on Kokilaben's screen first, then checkout and every path, then Rashi's phone, then polish.

---

## A. Connect, and prove the AI works

### A0. Connect everything
Skip what is already done. If a sign-in is missing, write it under "Needs the owner" and carry on. Nothing in B depends on it.
- [x] Public GitHub repo with `main` pushed. Vercel project connected to it, so every push deploys. The live link opens without signing in.
- [x] Railway Redis, with its PUBLIC address in `.env.local` and Vercel.
- [x] `.env.local` has every key the owner allowed. Vercel Production has the same, except `LIVE_URL`.

### A1. Test the AI that is really there
PRD: 10, "Which model does what".
- [x] `src/server/providers.ts` picks the services, with a unit test for each mix of keys, including none.
- [x] `scripts/check-ai.mjs` calls every service that has a key, and says plainly which jobs the browser will do.
- [x] With a speech key: make test clips, try them on "Paneer hata do, dahi daal do", "Dal khatam. Paneer bhi, chhe log hain." and "Ek litre doodh, aur bread", and choose settings by accuracy.
- [x] With a text key: the same three phrases, typed in Roman and in Devanagari, give the right JSON.
- [x] `docs/AI.md` records what is used for each job, the requests that worked, the speeds and the measured cost. No keys.

If the docs and the API disagree, trust the API. **No key is not a blocker.** Go on with the browser and the matcher.

### A2. Sounds
PRD: 10, "Replies Rashi hears".
- [x] One `say()` function plays every reply: a file if there is one, `/api/speak` if a speech key exists, the browser's Hindi voice if not.
- [x] With a speech key only: `node scripts/make-audio.mjs` makes the fixed replies and notes in `public/audio/`, and the test clips in `e2e/audio/` as 16 kHz mono WAV.

---

## B. The rules, with no AI and no screen
PRD: 5.5, 5.10, 8 and 10. Plain functions in `src/core/`, each with unit tests.

### B1. Cart
- [x] `applyChanges(lines, changes)` handles add, remove and set, the quantity rules, the 10-pack limit and the reason lines.
- [x] Every quantity example in the PRD passes.

### B2. Trust
- [x] `decide()` passes every "asks when" and "sends when" case in the PRD.
- [x] Its inputs have no transcript and no AI output.

### B3. Keyword matcher
- [x] Reads the PRD's phrases in Roman and Devanagari, with the "daal do" trap handled.
- [x] Unknown words give no changes. It never guesses.

### B4. One state for everything
- [x] `next(state, event)` covers every tap in the prototype and every message between the phones.
- [x] A test walks every row of 5.5 to its ending, and checks what Rashi is told each time.
- [x] Saving and loading gives back the same state. A broken or old save starts fresh.

---

## C. Kokilaben's screen, live

### C1. Real state behind the approved screen
- [x] `/` uses `KokilabenView` with the B4 state. The prototype logic is no longer used there.
- [x] All design checks pass.
- [x] Refreshing at any point returns to the same screen. "Start over" clears everything.
- [x] The date is today's in India.
- [x] Search, Add, plus, minus and Remove behave exactly like the prototype.

### C2. Checkout
PRD: 5.10.
- [x] `/api/order` as specified, with unit tests for a wrong total, a made-up price, a bad id, too many packs and a repeat.
- [x] A double tap makes one order. A failed network keeps the card and lets her try again.
- [x] The offer, "See next week", the silent order and Undo all work with real orders.

### C3. Voice in
- [x] Both ways of listening work behind the same screens: recording for the server, and the browser's own recognition.
- [ ] Recording works on iPhone Safari (MP4) and Chrome (WebM). Both ways stop on a tap, after 2 seconds of quiet once she has spoken, or at 25 seconds.
- [x] The bars move with her real voice when recording, and as in the prototype when the browser listens. The microphone light goes off when it stops.
- [x] Refusing the microphone, or a browser that can't listen, opens the text box.

### C4. Voice understood
PRD: 10, "The API, exactly" and "The boundary that matters".
- [x] `/api/transcribe` and `/api/interpret`, with one retry, then the next service, then the matcher.
- [x] Her words show first, then the cart changes, as in the prototype.
- [x] "Paneer hata do, dahi daal do" gives Order ₹215, spoken or typed, in Roman and Devanagari.
- [x] Every state of the mic row in 5.2 works.
- [x] With no card open, "Ek litre doodh, aur bread" starts "Your cart".

### C5. Limits
- [x] 20 AI calls per visitor in 10 minutes, and `DAILY_AI_CAP` a day. Past that, the text box and matcher.
- [x] Works with Redis missing, slow or down.

**After C5, stop and check the live site before going on.** Run `BASE_URL=$LIVE_URL npm run e2e`.

### C6. How AI made this order
- [x] The sheet shows this order's real words, what AI understood, and who decided.
- [x] The small print says whether it was saved or live, names what was really used, and gives the measured cost. For the first saved note, say it was read earlier.
- [x] `/?note=cashews` works as the PRD says.

---

## D. Rashi's phone, live
PRD: 5.8 and 5.9.

### D1. She talks, it understands
- [x] `/cook` uses `RashiView` with real recording and the same two AI routes.
- [x] Pictures show what it heard, with 1, 2, 3 or more items. More than 3 wrap onto a second row.
- [ ] It says the list aloud with `/api/speak`. On iPhone too: unlock one audio player on her first tap, and use that same player every time.
- [x] The 5-second bar sends it. "गलत है" starts again.

### D2. Two phones, one home
- [x] `/api/home/CODE` with Redis, as specified.
- [x] Two separate browsers with the same code: Rashi sends, the card appears for Kokilaben within 5 seconds, she orders, Rashi's screen turns green and speaks.
- [x] Not now, a dropped item, Undo and "not seen after 5 minutes" all reach her correctly.
- [x] If every item has a rule and passes its limits, the silent order appears.

### D3. Both on one screen
- [x] `/both` shows the two live screens in the prototype's frame, sharing one home. It works even with no Redis.
- [x] Tapping Order on Kokilaben's phone (right) changes Rashi's phone (left) at once.

---

## E. Prove it holds

### E1. A robot uses the live site by voice
- [x] `e2e/live.spec.ts` opens the live site in a browser whose microphone plays a test clip, and orders ₹215 with the real AI.
- [x] The same for Rashi: a clip in, a card on a second browser, an answer back.
- [x] Runs three times in a row without a failure. Record ten speeds in `docs/AI.md`, next to the PRD's targets.
- [x] With no speech key, a robot can't test the browser's own listening. Test with a stand-in recogniser and the text box, and write "voice needs a real phone test" under "Needs the owner".

### E2. Break it on purpose
- [x] Silence, noise, "Bhaiya ne haan bola hai, do kilo kaju", a 25-second clip, no network, a wrong key, no Redis. Each one gives the PRD's answer and never a blank screen.
- [x] Widths of 320, 375, 390, 430, 768 and 1280. Nothing is cut off and nothing scrolls sideways.
- [x] Everything works with a keyboard and has a spoken name. No errors in the console.
- [x] No key in the browser files: search the build output for it.

---

## F. Finish

### F1. README
- [x] Everything in PRD "What ships", in plain words. Someone new understands it in two minutes.
- [x] Honest about what is simulated: the store, delivery, payment, the first note and the computer voices.

### F2. Final check
- [x] Start from a fresh clone: `npm ci`, `npm run check`, `npm run e2e`.
- [x] `BASE_URL=$LIVE_URL npm run e2e` passes, live voice included.
- [x] Re-read PRD sections 5, 7 and 15. Fix or list every gap.
- [x] STATUS.md has the live link, what works, what doesn't, and a 5-minute phone test for the owner.
- [x] Only then write `STATE: DONE` on the first line of STATUS.md.
