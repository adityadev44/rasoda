import { voice } from "@/server/providers";

export const dynamic = "force-dynamic";
export const GET = () => Response.json(voice());
