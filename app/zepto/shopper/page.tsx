import { onlyHere } from "@/live/zepto/local";
import { Shopper } from "@/live/zepto/Shopper";

export default async function Page() {
  await onlyHere();
  return <Shopper />;
}
