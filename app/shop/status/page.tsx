"use client";
import { Status } from "@/live/zepto/Status";
import { PUBLIC } from "@/live/zepto/shared";

export default function Page() {
  return <Status shop={PUBLIC} />;
}
