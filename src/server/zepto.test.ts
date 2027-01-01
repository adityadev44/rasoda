import assert from "node:assert/strict";
import { test } from "vitest";
import { SCOPE, TOOLS, call } from "./zepto";

const fake = { callTool: async () => ({ content: [] }) } as any;
test("no order or payment tool can be called", async () => {
  for (const name of ["create_order", "create_wallet_order", "create_online_payment_order", "create_upi_reserve_pay_order", "add_saved_address", "update_user_name"])
    await assert.rejects(call(fake, name as any), /not allowed/);
  assert.ok(TOOLS.every((t) => !/order_|_order$|create|payment/.test(t) || t === "get_past_order_items"));
  assert.ok(!/order:manage|checkout/.test(SCOPE));
});
