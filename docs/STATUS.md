STATE: BUILDING
NEXT: A1

*Any agent should be able to carry on from this file alone. Keep it short and true.*

## Done before you started
- The approved screens run as React at `/`, `/cook` and `/both`, with simulated voice and orders.
- `npm run check` and all 9 design checks pass.
- Live link: https://rasoda-olive.vercel.app (opens without signing in). Every push to `main` deploys.
- Redis on Railway answers at its public address. `REDIS_URL`, `DAILY_AI_CAP` and `RATE_LIMIT_SALT` are in `.env.local` and Vercel Production.

## Browser checks pending
None.

## Blocked
None.

## Needs the owner
None.

## Choices made
- No AI key was set in the shell, so the app starts with the browser's listening and the keyword matcher.

## Design changes
None. Keep it that way.

## Log
Newest first. One line each: story, agent, what was done, what was checked.
- A0, Claude Code: GitHub, Vercel and Railway Redis connected. Checked: `npm run check`, 9 design checks locally and on the live site, Redis ping. Odd: Vercel's preset had to be set to Next.js, and Redis needed a TCP proxy for a public address.
- Starter: screens converted from the approved prototype. Checks pass.
