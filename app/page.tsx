import { redirect } from "next/navigation";
import First from "./first/page";

type Query = Promise<Record<string, string | string[] | undefined>>;

/** The main link opens the real shop. Links already sent to a phone carry `?h=CODE`, and still open the first version. */
export default async function Page({ searchParams }: { searchParams: Query }) {
  const { h, note } = await searchParams;
  // The note's page takes the note out of its address, so it needs one of its own to come back to.
  if (h === undefined) redirect(typeof note === "string" ? `/first?note=${encodeURIComponent(note)}` : "/shop");
  return <First searchParams={searchParams} />;
}
