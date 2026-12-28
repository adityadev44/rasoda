"use client";
/* Both phones in one window. They talk directly, so this works with no Redis. */
import { useCallback, useState } from "react";
import type { Told } from "@/core/home";
import type { ToCook, ToOwner } from "@/core/messages";
import { BothFrame } from "@/prototype/BothPrototype";
import { KokilabenLive } from "./KokilabenLive";
import { RashiLive } from "./RashiLive";

const HOME = "both-screens";

export function BothLive({ today }: { today: string }) {
  const [replies, setReplies] = useState<ToCook[]>([]);
  const [incoming, setIncoming] = useState<ToOwner | null>(null);
  const fromOwner = useCallback((t: Told) => setReplies((all) => [...all, { type: t.type, ids: t.ids, gone: t.gone }]), []);
  return <BothFrame owner={<KokilabenLive today={today} code={HOME} notify={fromOwner} incoming={incoming} />} cook={<RashiLive code={HOME} sent notify={setIncoming} replies={replies} />} />;
}
