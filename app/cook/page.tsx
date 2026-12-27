import { codeIn } from "@/core/messages";
import { BadLink } from "@/live/BadLink";
import { RashiLive } from "@/live/RashiLive";

/** Rashi, the cook. `?h=CODE` links her phone to Kokilaben's. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const code = codeIn((await searchParams).h);
  if (code === null) return <BadLink cook />;
  return (
    <div style={{ minHeight: "100dvh", background: "#FFC93C" }}>
      <RashiLive page code={code} />
    </div>
  );
}
