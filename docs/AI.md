# What does each job

Checked on 27 December 2026. `src/server/providers.ts` makes the choice from the keys it finds. Nothing else needs changing when a key is added.

| Job | Used now (no keys) | First choice with a key | If it fails |
|---|---|---|---|
| Hearing | The browser's own speech recognition, `hi-IN` | Sarvam `saaras:v4`, then OpenAI `gpt-transcribe` | The text box |
| Understanding | The keyword matcher in `src/core/matcher.ts` | Sarvam `sarvam-105b`, then Claude `claude-haiku-5-5`, then OpenAI `gpt-6-luna` | The keyword matcher |
| Speaking | The browser's Hindi voice | Sarvam `bulbul:v4-flash` | The browser's Hindi voice |

**No paid service has been called yet, because no key was available.** The requests are written from the current docs and covered by unit tests with fake answers. After adding a key, run `node scripts/check-ai.mjs`. It calls every service that has a key and prints accuracy, speed and cost. Then run `node scripts/make-audio.mjs` to make the fixed replies.

## The requests, from the docs and not yet tested
- **Sarvam hearing:** `POST https://api.sarvam.ai/speech-to-text`, form data, `mode=codemix`, `keyterms` as one JSON list. `codemix` was chosen because Devanagari separates दाल (lentils) from डाल (put). Test this choice first.
- **Sarvam understanding:** `POST https://api.sarvam.ai/v2/chat/completions`, `response_format.json_schema = {name, schema, strict}`, `reasoning_effort: "none"`. The current docs list `"none"`, not `null` as in the PRD.
- **Sarvam speaking:** `POST https://api.sarvam.ai/text-to-speech`, voice `ishita_hi_ads`.
- **Claude:** `POST https://api.anthropic.com/v1/messages`, `output_config.format` with the JSON schema, thinking off.
- **OpenAI hearing:** `POST https://api.openai.com/v1/audio/transcriptions` with `keywords[]` and `languages[]`.
- **OpenAI understanding:** `POST https://api.openai.com/v1/responses`, `text.format` with the JSON schema, reasoning off.
- **OpenAI speaking is not used.** Its speech models close on 6 January 2027, so the browser's Hindi voice does the job.

Every call has a time limit: 8 seconds to hear or speak, 6 to understand. Each service gets one retry, except after a wrong key or a time-out, then the next one is tried.

## Cost
Now: ₹0. The browser and the matcher are free.

With a key, the cost shown in the app is worked out from the tokens and seconds each service reports, at these list prices: Sarvam ₹0.49 a minute to hear, ₹10 and ₹25 per million tokens in and out, ₹2 per 1,000 characters spoken. Claude and OpenAI text $0.10 and $0.50 per million tokens. OpenAI hearing $0.0045 a minute. One dollar is taken as ₹93.

## Accuracy
The matcher gives the right cart for all three of the PRD's test phrases, typed in Roman and in Devanagari.
