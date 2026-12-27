"use client";
import { KokilabenPrototype } from "@/prototype/KokilabenPrototype";
import { useWide } from "@/ui/useWide";

// Starter: the approved screens with simulated voice and orders. Story C1 replaces this with the live screen.
export default function Page() {
  const wide = useWide();
  return <KokilabenPrototype page wide={wide} />;
}
