import { CODE } from "@/core/messages";
import { RashiLive } from "@/live/RashiLive";

/** Rashi, the cook. `?h=CODE` links her phone to Kokilaben's. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { h } = await searchParams;
  return (
    <div style={{ minHeight: "100dvh", background: "#FFC93C" }}>
      <RashiLive page code={typeof h === "string" && CODE.test(h) ? h : undefined} />
    </div>
  );
}
