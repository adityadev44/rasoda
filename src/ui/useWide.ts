"use client";
import { useSyncExternalStore } from "react";

const query = "(min-width: 900px)";

/** True on a laptop, where the card sits on the left and the store on the right. */
export function useWide() {
  return useSyncExternalStore(
    (changed) => {
      const m = matchMedia(query);
      m.addEventListener("change", changed);
      return () => m.removeEventListener("change", changed);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}
