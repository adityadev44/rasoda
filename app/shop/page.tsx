"use client";
import { ZeptoOwner } from "@/live/zepto/Owner";
import { PUBLIC } from "@/live/zepto/shared";

export default function Page() {
  return <ZeptoOwner shop={PUBLIC} />;
}
