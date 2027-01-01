import { headers } from "next/headers";
import { notFound } from "next/navigation";

/** The Zepto screens are not there on the deployed app: they use the sign-in saved on this computer. */
export async function onlyHere() {
  if (process.env.VERCEL || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test((await headers()).get("host") ?? "")) notFound();
}
