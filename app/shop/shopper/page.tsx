"use client";
import { Shopper } from "@/live/zepto/Shopper";
import { PUBLIC } from "@/live/zepto/shared";

export default function Page() {
  return <Shopper shop={PUBLIC} />;
}
