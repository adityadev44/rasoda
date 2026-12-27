/* Two ways to hear, behind one function: a recording for the server, or the browser's own speech recognition.
   Both stop on a tap, after 2 seconds of quiet once she has spoken, or at 25 seconds. The words are never logged or kept here. */
import { getVoice } from "./say";
import { joinWords } from "./words";

const QUIET = 2000, LONGEST = 25_000, SHORTEST = 400;

export type Heard = { text: string; heardBy: string; costPaise: number; audio?: Blob };
export type Trouble = "missed" | "busy" | "refused";
export type Ear = { stop: () => void; cancel: () => void };
type Ears = {
  /** 0 to 1, only while recording. The browser's own listening doesn't say how loud she is. */
  level?: (loud: number) => void;
  /** She has stopped, and the words are being worked out. */
  working?: () => void;
  done: (heard: Heard) => void;
  trouble: (why: Trouble) => void;
  /** Skip the server, because it was busy a moment ago. */
  browser?: boolean;
};

/* eslint-disable @typescript-eslint/no-explicit-any */
const hasOwn = () => !!((window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition);
export function listen(on: Ears): Ear {
  let over = false, stopAsked = false, inner: Ear | undefined;
  const once = <A extends unknown[]>(f?: (...a: A) => void) => (...a: A) => { if (!over) { over = true; f?.(...a); } };
  // Only one of these two is ever called, and only once.
  const end = once((heard: Heard | null, why: Trouble) => (heard ? on.done(heard) : on.trouble(why)));
  const safe: Inner = { level: (n) => { if (!over) on.level?.(n); }, working: () => { if (!over) on.working?.(); }, done: (h) => end(h, "missed"), trouble: (w) => end(null, w), over: () => over };
  getVoice().then(({ hear }) => {
    if (over) return;
    inner = hear === "server" && !(on.browser && hasOwn()) ? record(safe) : recognise(safe);
    if (stopAsked) inner.stop();
  });
  return {
    stop: () => { stopAsked = true; inner?.stop(); },
    cancel: () => { over = true; inner?.cancel(); },
  };
}
type Inner = Required<Omit<Ears, "browser">> & { over: () => boolean };

function recognise(on: Inner): Ear {
  const w = window as any, Recogniser = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Recogniser) { on.trouble("refused"); return { stop() {}, cancel() {} }; }
  const r = new Recogniser();
  let text = "", started = false, closed = false, quiet: ReturnType<typeof setTimeout>, last: ReturnType<typeof setTimeout>;
  const longest = setTimeout(() => stop(), LONGEST + 5000);
  const close = () => { closed = true; clearTimeout(quiet); clearTimeout(last); clearTimeout(longest); clearInterval(waiting); r.onresult = r.onerror = r.onend = r.onstart = null; try { r.abort(); } catch {} };
  const finish = () => { if (closed) return; close(); if (text) on.done({ text, heardBy: "browser", costPaise: 0 }); else on.trouble("missed"); };
  // Most browsers answer stop() within a moment. If one doesn't, use the words so far.
  const stop = () => { if (closed) return; clearTimeout(last); last = setTimeout(finish, 1500); try { r.stop(); } catch { finish(); } };
  // Some browsers have the feature but nothing behind it, so listening never begins. Waiting for permission is different.
  const waiting = setInterval(async () => {
    if (started || closed) return clearInterval(waiting);
    const allowed = await navigator.permissions?.query({ name: "microphone" as PermissionName }).then((p) => p.state, () => "prompt");
    if (allowed === "granted" && !started && !closed) { close(); on.trouble("busy"); }
  }, 5000);

  r.lang = "hi-IN"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
  r.onstart = () => { started = true; clearTimeout(last); last = setTimeout(stop, LONGEST); };
  r.onresult = (e: any) => {
    started = true;
    text = joinWords(Array.from(e.results as ArrayLike<any>, (x) => x[0].transcript as string));
    clearTimeout(quiet);
    if (text) quiet = setTimeout(stop, QUIET);
  };
  r.onerror = (e: any) => {
    if (closed || e.error === "no-speech" || e.error === "aborted") return; // `end` follows.
    if (text) return finish();
    close();
    on.trouble(["not-allowed", "audio-capture"].includes(e.error) ? "refused" : "busy");
  };
  r.onend = finish;
  try { r.start(); } catch { close(); on.trouble("busy"); }
  return { stop, cancel: close };
}

function record(on: Inner): Ear {
  let stream: MediaStream | undefined, recorder: MediaRecorder | undefined, sound: AudioContext | undefined;
  let stopAsked = false, cancelled = false, began = 0, timer: ReturnType<typeof setInterval>;
  const abort = new AbortController();
  /** Turns the microphone light off. */
  const release = () => { clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); sound?.close().catch(() => {}); sound = undefined; };
  const stop = () => {
    stopAsked = true;
    if (recorder?.state !== "recording") return;
    const short = SHORTEST - (performance.now() - began);
    if (short > 0) setTimeout(stop, short); else recorder.stop();
  };
  const cancel = () => { cancelled = true; abort.abort(); if (recorder?.state === "recording") recorder.stop(); release(); };

  (async () => {
    if (!navigator.mediaDevices?.getUserMedia || !("MediaRecorder" in window)) return on.trouble("refused");
    try {
      sound = new AudioContext();
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch { release(); return on.trouble("refused"); }
    if (cancelled || on.over()) return release();
    const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const parts: Blob[] = [];
    try { recorder = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32_000 }); } catch { release(); return on.trouble("refused"); }
    recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    recorder.onerror = () => { release(); on.trouble("busy"); };
    recorder.onstop = () => {
      const seconds = (performance.now() - began) / 1000;
      release();
      if (cancelled) return;
      on.working();
      void send(new Blob(parts, { type: (recorder!.mimeType || type || "audio/webm").split(";")[0] }), seconds, on, abort);
    };
    recorder.start();
    began = performance.now();

    if (stopAsked) stop();
    // Not waited for: without a loudspeaker some computers never answer.
    void sound.resume().catch(() => {});
    const ear = sound.createAnalyser(), wave = new Float32Array(ear.fftSize = 1024);
    sound.createMediaStreamSource(stream).connect(ear);
    let room = 0.01, lastLoud = 0;
    timer = setInterval(() => {
      const now = performance.now();
      if (now - began > LONGEST) return stop();
      if (sound?.state !== "running") return;
      ear.getFloatTimeDomainData(wave);
      const loud = Math.sqrt(wave.reduce((t, x) => t + x * x, 0) / wave.length);
      // The room's own noise is learnt slowly, so a fan or an exhaust doesn't count as talking.
      if (loud > Math.max(0.015, room * 2.5)) lastLoud = now; else room = room * 0.95 + loud * 0.05;
      on.level(Math.min(1, loud * 8));
      if (lastLoud && now - lastLoud > QUIET) stop();
    }, 100);
  })();
  return { stop, cancel };
}

async function send(audio: Blob, seconds: number, on: Inner, abort: AbortController) {
  const tooLong = setTimeout(() => abort.abort(), 40_000);
  const form = new FormData();
  form.set("audio", audio, audio.type.includes("mp4") ? "voice.mp4" : "voice.webm");
  form.set("seconds", seconds.toFixed(1));
  try {
    const r = await fetch("/api/transcribe", { method: "POST", body: form, signal: abort.signal });
    if (!r.ok) return on.trouble(r.status === 422 ? "missed" : "busy");
    const got = (await r.json()) as { text: string; costPaise: number; model?: string };
    if (got.text) on.done({ text: got.text, heardBy: got.model ?? "", costPaise: got.costPaise, audio }); else on.trouble("missed");
  } catch { on.trouble("busy"); } finally { clearTimeout(tooLong); }
}
