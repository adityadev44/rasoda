"use client";
import { useWide } from "@/ui/useWide";
import { KokilabenLive, type OwnerProps } from "./KokilabenLive";

/** Kokilaben's screen as a whole page. */
export function Owner(props: Pick<OwnerProps, "today" | "code" | "note">) {
  return <KokilabenLive page wide={useWide()} {...props} />;
}
