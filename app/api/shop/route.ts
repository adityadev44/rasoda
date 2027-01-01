import { fail } from "@/server/http";
import { allow } from "@/server/limits";
import { serve } from "@/server/serve";
import { check } from "@/server/status";

export async function GET(req: Request) {
  if (!(await allow(req, 10, "status"))) return fail("limit");
  return Response.json({ checks: await check("public") });
}
export async function POST(req: Request) {
  if (!(await allow(req, 60, "shop"))) return fail("limit");
  return serve(req, "public");
}
