# What does each job

Checked on 27 December 2026. `src/server/providers.ts` makes the choice from the keys it finds. Nothing else needs changing when a key is added.

| Job | Used now | Next, if that key exists | If all fail |
|---|---|---|---|
| Hearing | Sarvam `saaras:v4`, `codemix` | OpenAI `gpt-transcribe` | The text box |
| Understanding | Sarvam `sarvam-105b` | Claude `claude-haiku-5-5`, then OpenAI `gpt-6-luna` | The keyword matcher in `src/core/matcher.ts` |
| Speaking | Fixed sounds in `public/audio/`, else Sarvam `bulbul:v4-flash` | | The browser's Hindi voice |

With no key at all, the browser listens (`hi-IN`), the matcher reads, and the browser's Hindi voice speaks.

`node scripts/check-ai.mjs` calls every service that has a key and prints accuracy, speed and cost. It costs about 25 paise.

## Measured on 27 December 2026, from a laptop in India
| Job | Right | Time | Cost |
|---|---|---|---|
| Hearing, 3 clips of 2 to 3 seconds, twice | 6 of 6 | 0.13 to 0.65 s | 1.6 to 3.5 paise |
| Understanding, 12 phrases, Roman and Devanagari | 12 of 12 | 0.15 to 0.35 s | about 1.1 paise |
| Speaking one item | | 0.25 s | 3.2 paise |

The clips are computer voices, so real accuracy in a kitchen is not known yet. `codemix` was right on every clip, so the other modes were not paid for.

**A mistake found and fixed:** the first prompt read "aloo khatam" (potatoes have run out) as "remove potatoes". The prompt now says that anything that has run out is an add, with two examples. `check-ai.mjs` tests it with phrases that aren't in the prompt.

**Items the store doesn't sell (28 December):** the prompt now says to report them with no product, because the AI used to leave them out, and once dropped the milk said with them. Code then checks every pick in `src/core/names.ts`: the product's own name must be in the words heard and in what was said. The AI's answers vary from one call to the next, even at temperature 0. It sometimes leaves out an item that isn't sold, or loses a number of people, so code checks the words for both and fills them in. Asking the AI to list the items first was tried: it fixed eggs and broke tomatoes, so it was dropped.

**A slow case:** now and then Sarvam pads its answer with blank lines until it is cut off. The app tries once more, then uses the keyword rules.

**Rashi's first note** was played to the real AI once, by `scripts/read-first-note.mjs`: 2.22 paise to hear and 1.30 to understand. The result is saved in `src/core/first-note.ts`.

## Twelve spoken clips, start to finish
`node scripts/score-clips.mjs` plays 12 clips (4 Hindi, 4 Hinglish, 4 English) to the real AI. **11 of 12 gave the right cart.** The keyword matcher, given the same heard words, got 10.
- The miss: "The rice is finished, and we need tomatoes" was heard as "The chaachawale is finished…". The AI first turned the unknown word into curd. The prompt now says never to pick the nearest item, so it adds only the tomatoes.
- These are computer voices in quiet files. Expect worse from real people in a kitchen.

Four seconds of pure silence was once heard as "हाँ।" (yes). It changed nothing, because the AI cannot approve an order. Hiss and a low hum came back as "empty".

## Speeds on the live site
A robot browser plays a clip into its microphone and orders with the real AI (`e2e/live.spec.ts`). Times start when the recording is sent, which is 2 seconds after the voice stops. In milliseconds, on 27 December 2026. Seven runs of each. The first four came while the tests were still being fixed, and the last three passed in a row.

| | Runs |
|---|---|
| Kokilaben: her words show | 2314, 1814, 1812, 2823, 2315, 1325, 1812 |
| Kokilaben: the cart changes | 3111, 2619, 2612, 3627, 3620, 2625, 2609 |
| Rashi: pictures show | 2824, 2826, 2825, 2818, 3326, 2815, 2820 |
| Her card reaches the other phone, after she sends | 804, 1814, 1809, 2319, 1810, 1808, 2316 |
| The answer reaches Rashi | 1305, 1305, 1306, 3328, 2817, 1306, 3327 |

**Against the PRD's targets, one is missed and one is close.** The PRD counts from when she stops talking.

| Target | If she taps to finish | If she just stops talking (add 2 s) |
|---|---|---|
| Words in under 2.5 s | 6 of 7 | **0 of 7**, 3.3 to 4.8 s |
| Cart in under 5 s | 7 of 7 | **4 of 7**, 4.6 to 5.6 s |
| Card on the other phone in under 5 s | 7 of 7 | 7 of 7 |

The PRD also asks for 2 seconds of quiet, and that alone uses most of the first target. A shorter wait would fix it but could cut her off, so it was left alone.

The test looks every half second or so, so each time can be up to that much too long. The slow 2823 came while another test run was using the same laptop.

## The requests
The Sarvam ones work as written. The Claude and OpenAI ones come from the docs and have not been called, because there is no key.
- **Sarvam hearing:** `POST https://api.sarvam.ai/speech-to-text`, form data, `mode=codemix`, `keyterms` as one JSON list. `codemix` was chosen because Devanagari separates दाल (lentils) from डाल (put).
- **Sarvam understanding:** `POST https://api.sarvam.ai/v2/chat/completions`, `response_format.json_schema = {name, schema, strict}`, `reasoning_effort: "none"`. The current docs list `"none"`, not `null` as in the PRD.
- **Sarvam speaking:** `POST https://api.sarvam.ai/text-to-speech`, voice `ishita_hi_ads`.
- **Claude:** `POST https://api.anthropic.com/v1/messages`, `output_config.format` with the JSON schema, thinking off.
- **OpenAI hearing:** `POST https://api.openai.com/v1/audio/transcriptions` with `keywords[]` and `languages[]`.
- **OpenAI understanding:** `POST https://api.openai.com/v1/responses`, `text.format` with the JSON schema, reasoning off.
- **OpenAI speaking is not used.** Its speech models close on 6 January 2027, so the browser's Hindi voice does the job.

Every call has a time limit: 8 seconds to hear or speak, 6 to understand. Each service gets one retry, except after a wrong key or a time-out, then the next one is tried.

## Cost
A spoken change costs about 3 to 5 paise. The browser and the matcher are free.

The cost shown in the app is worked out from the tokens and seconds each service reports, at these list prices: Sarvam ₹0.49 a minute to hear, ₹10 and ₹25 per million tokens in and out, ₹2 per 1,000 characters spoken. Claude and OpenAI text $0.10 and $0.50 per million tokens. OpenAI hearing $0.0045 a minute. One dollar is taken as ₹93.

## Accuracy
The matcher gives the right cart for all three of the PRD's test phrases, typed in Roman and in Devanagari.
