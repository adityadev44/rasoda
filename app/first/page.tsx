import { after } from "next/server";
import { indiaDay } from "@/core/dates";
import { codeIn } from "@/core/messages";
import { BadLink } from "@/live/BadLink";
import { Owner } from "@/live/Owner";
import { warmDb } from "@/server/db";
import { warm } from "@/server/redis";

export const dynamic = "force-dynamic";

type Query = Promise<Record<string, string | string[] | undefined>>;

// Someone coming back should see their own screen at once, not the first card for a moment. This runs before anything is drawn.
const WAIT = `(function(){try{var h=new URLSearchParams(location.search).get("h");h=h?h.trim().toLowerCase():localStorage.getItem("rasoda:home");if(h&&(new URLSearchParams(location.search).get("h")||localStorage.getItem("rasoda:"+h))){var s=document.createElement("style");s.id="rasoda-wait";s.textContent="body{visibility:hidden}";document.head.appendChild(s);setTimeout(function(){s.remove()},3000)}}catch(e){}})()`;

/** The first version: Kokilaben, the owner, on a demo catalogue. `?h=CODE` links two phones. */
export default async function Page({ searchParams }: { searchParams: Query }) {
  const { h, note } = await searchParams;
  const code = codeIn(h);
  if (code === null || code?.startsWith("r-")) return <BadLink />;
  after(warm);
  after(warmDb);
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: WAIT }} />
      <Owner today={indiaDay()} code={code} note={note === "cashews" ? "cashews" : undefined} />
    </>
  );
}
