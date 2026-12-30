/* One place that makes sound. A file if there is one, then the server's voice, then the browser's Hindi voice.
   If none can, it stays silent: the words and pictures are always on screen. */
import { FILES } from "./files";

export type Voice = { hear: "server" | "browser"; speak: "server" | "browser" };
export type Said = {
  /** What a browser voice should say. */
  text: string;
  /** Names in public/audio, played one after another. Used only if all of them exist. */
  files?: string[];
  /** Recordings to play one after another, such as Rashi's own notes. */
  tapes?: string[];
  /** What to ask /api/speak for. The server builds the words itself. */
  ask?: { lines: { productId: string; packs: number }[]; off?: string[]; missing?: string[]; check?: string[] } | { notice: "late" | "absent" | "dish" } | { missing: string[] } | { reply: string; gone: string[] };
};

let asked: Promise<Voice> | undefined;
export const getVoice = () => (asked ??= fetch("/api/voice").then((r) => (r.ok ? r.json() : Promise.reject()) as Promise<Voice>).catch(() => { asked = undefined; return { hear: "browser", speak: "browser" }; }));

const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
let player: HTMLAudioElement | undefined, unlocked = false, turn = 0, cancel: (() => void) | undefined;
// Chrome can forget an utterance nobody holds, and then never says it has ended.
let holding: SpeechSynthesisUtterance | undefined;

/** Call on a tap. iPhones only let a page make sound later if this same player was started by a finger. */
export function unlock() {
  if (unlocked) return;
  unlocked = true;
  player = new Audio(SILENCE);
  player.play().catch(() => {});
  if ("speechSynthesis" in window) {
    const quiet = new SpeechSynthesisUtterance(" ");
    quiet.volume = 0;
    speechSynthesis.speak(quiet);
  }
}

export function hush() {
  turn++;
  cancel?.();
  cancel = undefined;
  player?.pause();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

/** Plays one sound to its end. False if it could not play. */
function play(src: string) {
  const audio = (player ??= new Audio());
  return new Promise<boolean>((done) => {
    cancel = () => done(true);
    audio.onended = () => done(true);
    audio.onerror = () => done(false);
    audio.src = src;
    audio.play().catch(() => done(false));
  });
}

async function hindi() {
  if (!("speechSynthesis" in window)) return;
  const find = () => speechSynthesis.getVoices().find((v) => /^hi([-_]|$)/i.test(v.lang));
  if (!speechSynthesis.getVoices().length) await new Promise<void>((go) => { speechSynthesis.addEventListener("voiceschanged", () => go(), { once: true }); setTimeout(go, 700); });
  return find();
}

function read(text: string, voice: SpeechSynthesisVoice) {
  return new Promise<boolean>((done) => {
    const words = (holding = new SpeechSynthesisUtterance(text));
    words.voice = voice; words.lang = "hi-IN"; words.rate = 0.95;
    // Some phones never report the end, so there is always a last moment.
    const never = setTimeout(() => done(false), 3000);
    words.onstart = () => { clearTimeout(never); setTimeout(() => done(true), 4000 + text.length * 200); };
    words.onend = () => done(true);
    words.onerror = () => done(false);
    cancel = () => { clearTimeout(never); done(true); };
    speechSynthesis.speak(words);
  });
}

/** Says it, and calls `end` when it is over. A new sound, or hush(), stops the old one. */
export async function say(what: Said, end: () => void = () => {}) {
  hush();
  const mine = turn, current = () => mine === turn;
  const finish = () => { if (current()) { cancel = undefined; end(); } };

  if (what.tapes?.length) {
    let good = true;
    for (const tape of what.tapes) { good = (await play(tape)) && good; if (!current()) return; }
    if (good) return finish();
  }
  if (what.files?.length && what.files.every((f) => FILES.includes(f))) {
    let good = true;
    for (const f of what.files) { good = good && (await play(`/audio/${f}.mp3`)); if (!current()) return; }
    if (good) return finish();
  }
  if (what.ask && (await getVoice()).speak === "server" && current()) {
    const audio = await fetch("/api/speak", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(what.ask) }).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
    if (!current()) return;
    if (audio) {
      const url = URL.createObjectURL(audio), good = await play(url);
      URL.revokeObjectURL(url);
      if (!current()) return;
      if (good) return finish();
    }
  }
  const voice = await hindi();
  if (!current()) return;
  if (voice && (await read(what.text, voice))) return finish();
  if (!current()) return;
  const t = setTimeout(finish, 2200);
  cancel = () => clearTimeout(t);
}
