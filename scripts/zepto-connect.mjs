/* Sign in to Zepto once, on this machine: node scripts/zepto-connect.mjs
   You type your mobile number and OTP on Zepto's own page. This script never sees them. */
await import("./load.mjs");
const { execFile } = await import("node:child_process");
const { createServer } = await import("node:http");
const { writeFileSync } = await import("node:fs");
const z = await import("../src/server/zepto.ts");

const PORT = 8765, REDIRECT = `http://localhost:${PORT}/callback`;
const auth = z.provider(REDIRECT, (url) => { console.log("Sign in here:", url.href); execFile("open", [url.href]); });
let transport = z.transport(auth), client;
const code = new Promise((resolve, reject) => {
  const server = createServer((req, res) => {
    const u = new URL(req.url, REDIRECT);
    if (u.pathname !== "/callback") return void res.writeHead(404).end();
    const ok = u.searchParams.get("code") && u.searchParams.get("state") === z.savedState();
    res.writeHead(ok ? 200 : 400, { "content-type": "text/plain" }).end(ok ? "Signed in. You can close this tab." : "That didn't work. Run the script again.");
    server.close();
    ok ? resolve(u.searchParams.get("code")) : reject(new Error(u.searchParams.get("error") ?? "bad callback"));
  }).listen(PORT, "localhost");
  setTimeout(() => { server.close(); reject(new Error("nobody signed in within 30 minutes")); }, 30 * 60_000).unref();
});
code.catch(() => {});
try {
  client = await z.connect(transport);
} catch (e) {
  if (!(e instanceof z.UnauthorizedError)) throw e;
  await transport.finishAuth(await code);
  transport = z.transport(auth);
  client = await z.connect(transport);
}
const { tools } = await client.listTools();
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(tools, null, 1));
console.log("CONNECTED. Tools:", tools.map((t) => t.name).join(", "));
process.exit(0);
