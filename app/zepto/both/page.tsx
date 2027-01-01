import { ZeptoBoth } from "@/live/zepto/Both";
import { onlyHere } from "@/live/zepto/local";

export default async function Page() {
  await onlyHere();
  return <ZeptoBoth />;
}
