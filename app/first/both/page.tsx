import { indiaDay } from "@/core/dates";
import { BothLive } from "@/live/BothLive";

export const dynamic = "force-dynamic";

/** Kokilaben and Rashi side by side, sharing one home. */
export default function Page() {
  return <BothLive today={indiaDay()} />;
}
