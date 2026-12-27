/* What the real AI made of Rashi's first note. Written by scripts/read-first-note.mjs. Don't edit it by hand. */
import type { Change } from "./changes";

export const FIRST_NOTE: { text: string; changes: Change[]; heardBy: string; model: string; costPaise: number; readOn: string } = {
  "text": "दाल ख़त्म, पनीर भी, 6 लोग हैं।",
  "changes": [
    {
      "action": "add",
      "productId": "dal",
      "heard": "दाल",
      "amount": null,
      "unit": null,
      "people": null
    },
    {
      "action": "add",
      "productId": "paneer",
      "heard": "पनीर",
      "amount": null,
      "unit": null,
      "people": 6
    }
  ],
  "heardBy": "saaras:v4",
  "model": "sarvam-105b",
  "costPaise": 3.52,
  "readOn": "2026-12-28"
};
