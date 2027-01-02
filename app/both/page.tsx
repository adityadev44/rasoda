import { redirect } from "next/navigation";

/** Both phones, on the real shop. The first version's are at /first/both. */
export default function Page() {
  redirect("/shop/both");
}
