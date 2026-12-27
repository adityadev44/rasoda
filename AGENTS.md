# Rules for every agent on this repo

Claude Code and Codex build this app in turns, in one folder. You may be picking up from the other one. Everything you need is in files, not in anyone's memory.

## Start every session
1. Read this file, `docs/STATUS.md`, then the story it names in `docs/STORIES.md`. Read the parts of `docs/PRD.md` that the story points to.
2. Run `git status` and `git log -5`. Uncommitted changes mean the last agent stopped partway. Finish that story first.
3. Run `npm run check`. If it fails, fix that before anything new.

## Finish every story
1. `npm run check` passes.
2. `npm run e2e` passes. If a browser can't start in your sandbox, write "browser check pending" beside the story in STATUS.md. The next agent runs it first.
3. Tick the boxes in `docs/STORIES.md`. Update `docs/STATUS.md`: NEXT, and one log line saying what you did, what you checked and anything odd.
4. Commit with the story number, for example `C2: one-tap checkout`, then `git push`. Vercel deploys every push to `main`.
   - If git is read-only for you, leave the changes uncommitted. The overnight script commits, checks and pushes them.

Update STATUS.md during long stories too. You can be cut off at any moment.

## The design is locked
- Never change `design/`, `src/ui/`, `src/prototype/`, `public/brand/`, `public/fonts/` or the drawing data in `src/core/catalogue.ts`. No new colours, words, buttons, pages, popups, loading spinners or animations.
- Use `KokilabenView` and `RashiView` as they are. Build the same `v` object that the prototype's `renderVals()` builds, from real state. Copy that function, then swap what feeds it.
- `npm run e2e` compares live screens with the prototype. If it fails, the app is wrong. Never loosen, skip or delete those checks.
- If a view truly cannot do its job, change the least you can, and say so in STATUS.md under "Design changes".

## Hard rules
- **AI understands, code decides.** AI never gets prices or stock, and nothing it returns can approve an order.
- **Never fake a result.** If a call fails, use the fallback the PRD names. Never show a saved answer as if it were live.
- **Keys stay on the server.** Never print, log or commit `.env.local` or any key. Never log audio or what someone said.
- **Deploy only by pushing to `main`.** Don't run production deploy commands, force-push, rewrite history or change repo, Vercel or Railway settings.
- **Keys you may use:** only those in `.env.local`. During setup you may copy `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` or `SARVAM_API_KEY` into it from the shell environment, if the owner allowed that. Never search other files for keys. Never use the sign-in of Claude Code or Codex inside the app: that is an account login, not an API key.
- **A missing key is never a reason to stop.** The app works without any. See PRD section 10.
- Use the packages already installed. Add one only if a story cannot be done without it.
- This repo is public. No personal names, emails or notes about why it was built.

## Nobody is awake
- Don't ask questions. Take the simplest choice that fits the PRD, note it in STATUS.md, and carry on.
- Stuck on the same problem after three real attempts? Write what you tried under "Blocked", use the PRD's fallback, and go to the next story.
- If something needs the owner (a sign-in, an account, a payment), write it under "Needs the owner" and carry on with what doesn't.
- Never write `STATE: DONE` unless story F2 is fully ticked.

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Run it locally |
| `npm run check` | Types, unit tests and production build |
| `npm run e2e` | Design lock and click-through. Uses port 3100 |
| `eval "$(scripts/test-db.sh)"` | Starts a throwaway Postgres, so the database tests run too. Never test against the live one |
| `node scripts/migrate.mjs` | Makes the tables. Safe to run again |
| `BASE_URL=$LIVE_URL npm run e2e` | The same, on the live site |
| `npx playwright install chromium` | Once, if the browser is missing |
