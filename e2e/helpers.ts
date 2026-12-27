import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).first();
export const tap = (page: Page, name: string | RegExp) => button(page, name).click();
export const sees = (page: Page, text: string | RegExp) => expect(page.getByText(text).first()).toBeVisible({ timeout: 10_000 });

/** A stand-in for the browser's own recogniser. Test browsers have the button for it but nothing behind it. */
export async function recogniser(page: Page, words: string[], error = "") {
  await page.route("**/api/voice", (r) => r.fulfill({ json: { hear: "browser", speak: "browser" } }));
  // On the live site this would call the real AI, which live.spec.ts does. Here the page's own matcher reads the words.
  if (process.env.BASE_URL) await page.route("**/api/interpret", (r) => r.abort());
  await page.addInitScript(([words, error]) => {
    const w = window as unknown as Record<string, unknown>;
    w.heardOn = 0;
    w.webkitSpeechRecognition = w.SpeechRecognition = class {
      onstart?: () => void; onresult?: (e: unknown) => void; onerror?: (e: unknown) => void; onend?: () => void; lang = "";
      start() {
        w.lang = this.lang;
        setTimeout(() => {
          if (error) { this.onerror?.({ error }); return this.onend?.(); }
          this.onstart?.();
          const text = (words as string[]).shift();
          if (text) setTimeout(() => this.onresult?.({ results: [[{ transcript: text }]] }), 200);
        }, 50);
      }
      stop() { setTimeout(() => this.onend?.(), 50); }
      abort() {}
    };
  }, [words, error] as [string[], string]);
}

/** A stand-in for the phone's Hindi voice. Keeps what was said in `window.spoken`: its words, or the name of the sound file. */
export async function hindiVoice(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>, spoken: string[] = [];
    w.spoken = spoken;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { const file = /audio\/([\w-]+)\.mp3/.exec(this.src); if (file) spoken.push(file[1]); return play.call(this); };
    w.SpeechSynthesisUtterance = class { onstart?: () => void; onend?: () => void; constructor(public text: string) {} };
    Object.defineProperty(window, "speechSynthesis", { value: {
      getVoices: () => [{ lang: "hi-IN", name: "Stand-in" }], cancel() {}, addEventListener() {},
      speak(u: { text: string; onstart?: () => void; onend?: () => void }) { if (u.text.trim()) spoken.push(u.text); setTimeout(() => { u.onstart?.(); setTimeout(() => u.onend?.(), 100); }, 10); },
    } });
  });
}
export const spoken = (page: Page) => page.evaluate(() => (window as unknown as { spoken: string[] }).spoken);

/** Types what she would have said, on a phone where the microphone was refused. */
export async function typeInstead(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w.SpeechRecognition = w.webkitSpeechRecognition = undefined;
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError"));
  });
}
export async function type(page: Page, words: string) {
  await tap(page, /Change anything/);
  await page.getByRole("textbox", { name: /Type it instead/ }).fill(words);
  await tap(page, "Done");
}
