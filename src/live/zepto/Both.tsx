"use client";
/* Both phones in one window, in the app's own frame. */
import { useState } from "react";
import { css } from "@/ui/css";
import { ZeptoCook } from "./Cook";
import { ZeptoOwner } from "./Owner";
import { ZEPTO, type FromCook, type Reply, type Shop } from "./shared";

export function ZeptoBoth({ shop = ZEPTO }: { shop?: Shop }) {
  const [note, setNote] = useState<FromCook | null>(null);
  const [back, setBack] = useState<Reply | null>(null);
  // The app's own side-by-side frame, with words that are true here: nothing is ordered.
  const side = (title: string, sub: string, screen: React.ReactNode) => (
    <section style={css("width: 390px; max-width: 100%; display: flex; flex-direction: column; gap: 14px")}>
      <div>
        <h2 style={css("margin: 0; font-size: 26px; line-height: 30px; font-weight: 700")}>{title}</h2>
        <p style={css("margin: 2px 0 0; font-size: 17px; line-height: 23px; color: #44474D")}>{sub}</p>
      </div>
      <div style={css("border-radius: 34px; overflow: hidden; outline: 9px solid #111214")}>{screen}</div>
    </section>
  );
  return (
    <div style={css("box-sizing: border-box; min-height: 100vh; background: #E9E7E2; color: #111214; font-family: 'Anek Latin', system-ui, sans-serif; padding: 28px 16px 40px; display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; gap: 32px 72px")}>
      {side("Rashi, the cook", "She says what's finished, or what she is cooking.", <ZeptoCook shop={shop} send={setNote} reply={back} />)}
      {side("Kokilaben, the owner", `Her cart fills with real packs from ${shop.name}.`, <ZeptoOwner shop={shop} framed incoming={note} tell={setBack} />)}
    </div>
  );
}
