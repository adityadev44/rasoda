/* Asks the public shop, slowly, for the things kitchens ask for most, so that the app has an answer saved when the
   shop is limiting searches. Waits as long as the shop says to.
   node scripts/warm-shop.mjs [seconds between searches] */
await import("./load.mjs");
const { searchSaved } = await import("../src/server/public.ts");
const TERMS = ["tomato", "onion", "ginger", "garlic", "green chilli", "coriander leaves", "paneer", "butter", "fresh cream", "curd", "dahi", "milk", "eggs", "bread",
  "atta", "basmati rice", "raw rice", "toor dal", "moong dal", "chana dal", "sugar", "salt", "ghee", "oil", "besan", "potato", "cauliflower", "bhindi", "lemon",
  "mint leaves", "curry leaves", "cashew", "almonds", "raisin", "tea", "coffee", "biscuits", "namkeen", "maggi", "poha", "sooji", "oats", "jaggery", "tamarind",
  "sambar powder", "garam masala", "turmeric powder", "red chilli powder", "biryani masala", "kasuri methi", "spinach", "peas", "capsicum", "carrot", "cabbage",
  "brinjal", "banana", "apple", "coconut", "mustard seeds", "cumin seeds", "rajma", "chole", "kabuli chana", "urad dal", "masoor dal", "dosa batter", "papad",
  "pickle", "honey", "peanuts", "vermicelli", "organic toor dal", "amul butter", "parle biscuits"];
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const every = Number(process.argv[2] || 20) * 1000;
let saved = 0;
for (const term of TERMS) {
  for (let go = 0; go < 3; go++) {
    try {
      const found = await searchSaved(term);
      // A saved copy handed back because the shop refused is not a new one.
      if (!found[0]?.savedAt) { saved++; console.log("saved", term, found.length); break; }
    } catch (e) {
      console.log("waiting", term, e.message);
    }
    await pause(35 * 60_000);
  }
  await pause(every);
}
console.log(`${saved} of ${TERMS.length}`);
process.exit(0);
