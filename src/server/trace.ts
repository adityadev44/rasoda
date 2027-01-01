/* In words a person can act on. */
export function why(e: unknown) {
  const m = e instanceof Error ? e.message : "";
  return /sign in|unauthorized|401/i.test(m) ? "The shop sign-in has expired: sign in again"
    : /rate limited|too many/i.test(m) ? "The shop is limiting how fast it can be asked: wait a few minutes"
    : /no saved address/.test(m) ? "No saved address on the shop account"
    : /status (401|402|403)/.test(m) ? "A service refused us: check the key and the credits"
    : /status 429/.test(m) ? "A service is limiting us, or credits have run out"
    : /timeout|timed out|no answer|fetch failed|aborted/i.test(m) ? "No answer in time" : "It failed for a reason this page doesn't know";
}
