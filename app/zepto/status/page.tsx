import { onlyHere } from "@/live/zepto/local";
import { Status } from "@/live/zepto/Status";

export default async function Page() {
  await onlyHere();
  return <Status />;
}
