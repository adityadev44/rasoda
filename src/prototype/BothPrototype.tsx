// @ts-nocheck
"use client";
/* Both phones side by side, linked. From the approved prototype. */
import { useState, useCallback } from "react";
import { css } from "../ui/css";
import { KokilabenPrototype } from "./KokilabenPrototype";
import { RashiPrototype } from "./RashiPrototype";

export function BothFrame({ owner, cook }) {
  const side = (title, sub, screen) => (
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
      {side("Rashi, the cook", "She says what's finished. She has just sent her list.", cook)}
      {side("Kokilaben, the owner", "Her cart is ready. Tap Order and watch Rashi's phone.", owner)}
    </div>
  );
}

export function BothPrototype() {
  const [incoming, setIncoming] = useState(0);
  const [reply, setReply] = useState(null);
  const fromOwner = useCallback((e) => setReply({ ...e }), []);
  const fromCook = useCallback(() => setIncoming((n) => n + 1), []);
  return (
    <BothFrame
      owner={<KokilabenPrototype incoming={incoming} notify={fromOwner} />}
      cook={<RashiPrototype start="sent" reply={reply} notify={fromCook} />}
    />
  );
}
