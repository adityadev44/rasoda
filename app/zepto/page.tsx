import { onlyHere } from "@/live/zepto/local";
import { ZeptoOwner } from "@/live/zepto/Owner";

export default async function Page() {
  await onlyHere();
  return <ZeptoOwner />;
}
