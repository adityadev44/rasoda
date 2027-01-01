/* A spoken line against the real Zepto, searching only: node scripts/zepto-shop.mjs "paneer butter masala for six" */
await import("./load.mjs");
const { shop } = await import("../src/server/shop.ts");
const got = await shop(process.argv[2] ?? "paneer butter masala for six");
for (const s of got.steps) console.log(`${s.name}: ${s.ms} ms, ${s.detail}`);
if (got.stopped) console.log(got.stopped);
for (const i of got.items) console.log(i.product ? `  ${i.name}: ${i.packs} x ${i.product.name} (${i.product.pack}) ₹${i.product.paise / 100}${i.product.ad ? " [sponsored]" : ""}${i.note ? " · " + i.note : ""}` : `  ${i.name}: ${i.note}`);
if (got.atHome.length) console.log(`check at home: ${got.atHome.join(", ")}`);
console.log(`${got.compare ? "" : `total ₹${got.paise / 100}. `}Nothing was added to your cart.`);
process.exit(0);
