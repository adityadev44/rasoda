/* The words Rashi hears and reads, in Devanagari, because Roman letters make a Hindi voice sound wrong. */
import { P, qty } from "./catalogue";

export type Reply = "coming" | "delivered" | "cancelled" | "sent" | "later" | "unseen" | "missed";

const COUNT = ["शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ", "दस"];
const PART: Record<string, string> = { "0.5": "आधा", "1.5": "डेढ़", "2.5": "ढाई" };
const UNIT: Record<string, string> = { kg: "किलो", g: "ग्राम", L: "लीटर", ml: "एमएल" };

function amount(id: string, packs: number) {
  const [value, unit] = qty(id, packs).split(" ");
  const n = Number(value);
  if (unit === "pieces" || unit === "piece") return COUNT[n] ?? String(n);
  const words = PART[value] ?? COUNT[n] ?? (n < 1000 && n % 100 === 0 ? `${COUNT[n / 100]} सौ` : value);
  return `${words} ${UNIT[unit]}`;
}

/** "तूर दाल एक किलो, पनीर छह सौ ग्राम।" */
export const spokenList = (lines: { productId: string; packs: number }[]) => lines.map((l) => `${P[l.productId].h} ${amount(l.productId, l.packs)}`).join(", ") + "।";

export const SPOKEN: Record<Reply, string> = {
  coming: "आ रहा है, आठ मिनट में।",
  delivered: "सामान आ गया।",
  cancelled: "दाल अब नहीं आ रही।",
  sent: "कोकिलाबेन को भेज दिया।",
  later: "अभी नहीं। कोकिलाबेन बाद में देखेंगी।",
  unseen: "कोकिलाबेन ने अभी देखा नहीं है।",
  missed: "फिर से बोलिए।",
};
export const notComing = (id: string) => `${P[id].h} नहीं।`;
export const spokenReply = (reply: Reply, gone: string[] = []) => [SPOKEN[reply], ...(reply === "coming" ? gone.map(notComing) : [])].join(" ");

/** "अंडे दुकान में नहीं है।" */
export const spokenMissing = (words: string[]) => `${words.join(", ")} दुकान में नहीं है।`;

/** "शिमला मिर्च हटा रही हूँ।" */
export const spokenOff = (ids: string[]) => `${ids.map((id) => P[id].h).join(", ")} हटा रही हूँ।`;
/** "तेल, नमक घर में देख लीजिए।" */
export const spokenCheck = (ids: string[]) => `${ids.map((id) => P[id].h).join(", ")} घर में देख लीजिए।`;
/** Why something can't be taken off: it is already ordered, or it was never on the list. */
export const NOTICE = { late: "ऑर्डर हो चुका है।", absent: "यह लिस्ट में नहीं है।", dish: "कौन सी डिश? नाम बोलिए।" };

/** The three notes that come with the demo, and how a Hindi voice should say them. */
export const NOTES = {
  first: { quote: "Dal khatam. Paneer bhi, chhe log hain.", spoken: "दाल ख़त्म। पनीर भी, छह लोग हैं।" },
  dal: { quote: "Dal khatam.", spoken: "दाल ख़त्म।" },
  cashews: { quote: "Mehmaan aa rahe hain. Do kilo kaju bhi chahiye.", spoken: "मेहमान आ रहे हैं। दो किलो काजू भी चाहिए।" },
};

/** Every fixed sound: file name in public/audio, and its words. */
export const SOUNDS: Record<string, string> = {
  ...SPOKEN,
  ...Object.fromEntries(Object.keys(P).map((id) => [`gone-${id}`, notComing(id)])),
  ...Object.fromEntries(Object.entries(NOTES).map(([k, n]) => [`note-${k}`, n.spoken])),
};
export const replySounds = (reply: Reply, gone: string[] = []) => [reply as string, ...(reply === "coming" ? gone.map((id) => `gone-${id}`) : [])];
