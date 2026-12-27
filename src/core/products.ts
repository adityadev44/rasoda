/* What code knows about each product besides its look: words for it, stock, and this home's habits. */
import { P, SHELF } from "./catalogue";

export type ProductMore = { aliases: string[]; stock: number; perPersonGrams?: number };

export const MORE: Record<string, ProductMore> = {
  dal: { stock: 40, aliases: ["dal", "daal", "dhal", "dahl", "toor", "tur", "toordal", "arhar", "lentils", "दाल", "तूर", "तुअर", "अरहर"] },
  paneer: { stock: 40, perPersonGrams: 100, aliases: ["paneer", "panir", "cottage cheese", "पनीर"] },
  curd: { stock: 40, aliases: ["curd", "dahi", "dahee", "yogurt", "yoghurt", "दही"] },
  milk: { stock: 40, aliases: ["milk", "doodh", "dudh", "doodhh", "दूध"] },
  bread: { stock: 40, aliases: ["bread", "double roti", "ब्रेड", "डबल रोटी"] },
  cashew: { stock: 40, aliases: ["cashew", "cashews", "kaju", "kaaju", "काजू"] },
  tomato: { stock: 40, aliases: ["tomato", "tomatoes", "tamatar", "tamaatar", "टमाटर"] },
  onion: { stock: 40, aliases: ["onion", "onions", "pyaz", "pyaaz", "pyaj", "kanda", "प्याज", "प्याज़", "कांदा"] },
  potato: { stock: 40, aliases: ["potato", "potatoes", "aloo", "alu", "aaloo", "आलू"] },
  banana: { stock: 40, aliases: ["banana", "bananas", "kela", "kele", "केला", "केले"] },
  coriander: { stock: 40, aliases: ["coriander", "dhaniya", "dhania", "cilantro", "धनिया"] },
  rice: { stock: 40, aliases: ["rice", "chawal", "chaawal", "basmati", "चावल", "बासमती"] },
  oil: { stock: 40, aliases: ["oil", "tel", "sunflower oil", "तेल"] },
  tea: { stock: 40, aliases: ["tea", "chai", "chai patti", "चाय", "चाय पत्ती"] },
  biscuit: { stock: 40, aliases: ["biscuit", "biscuits", "बिस्कुट", "बिस्किट"] },
  dish: { stock: 40, aliases: ["dishwash", "dish wash", "dishwash liquid", "dish soap", "bartan sabun", "bartan ka sabun", "बर्तन साबुन", "बर्तन का साबुन", "bartan dhone ka sabun", "bartan dhone wala sabun", "बर्तन धोने का साबुन", "बर्तन धोने वाला साबुन"] },
};

Object.assign(MORE, SHELF);

export const MAX_PACKS = 10;
export const known = (id: string) => Object.hasOwn(P, id);
export const most = (id: string) => Math.min(MAX_PACKS, MORE[id].stock);

/** What this home did before the demo starts. `daysAgo` is counted from today. */
export const USUALS: Record<string, { timesOrdered: number; daysAgo: number }> = {
  dal: { timesOrdered: 3, daysAgo: 8 },
  paneer: { timesOrdered: 2, daysAgo: 15 },
  curd: { timesOrdered: 2, daysAgo: 15 },
  milk: { timesOrdered: 2, daysAgo: 4 },
  bread: { timesOrdered: 2, daysAgo: 4 },
};
