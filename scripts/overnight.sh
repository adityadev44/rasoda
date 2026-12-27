#!/bin/bash
# Runs Claude Code and Codex in turns on this one folder until docs/STATUS.md says DONE.
# Only one works at a time, so they never edit the same file together.
# If one stops (usage limit, error, or no progress), the other takes over and the first rests.
# Start it with:  ./scripts/start-overnight.sh
# Stop it with:   ./scripts/stop-overnight.sh
set -u
cd "$(dirname "$0")/.." || exit 1

HOURS="${HOURS:-9}"            # give up after this long
TURN_MINUTES="${TURN_MINUTES:-75}"  # longest single turn
REST_MINUTES="${REST_MINUTES:-20}"  # rest after a turn that failed or changed nothing
IDLE_SECONDS="${IDLE_SECONDS:-120}" # wait when both are resting
STATUS=docs/STATUS.md
LOGS=overnight-logs
mkdir -p "$LOGS"

# So this also works when Claude Code itself starts the script.
unset CLAUDECODE CLAUDE_CODE_ENTRYPOINT CLAUDE_CODE_SSE_PORT CLAUDE_CODE_SESSION_ID

PROMPT='Read AGENTS.md, then docs/STATUS.md, then run git status and git log -5. Continue from the story STATUS.md names as NEXT, in the order in docs/STORIES.md. If there are uncommitted changes, the last agent stopped partway: check them, keep what is right and finish that story first. Finish as many stories as you can. Nobody is available to answer questions, so never ask one. Keep docs/STATUS.md up to date as you go.'

now() { date +%s; }
say() { echo "$(date '+%H:%M:%S')  $*" | tee -a "$LOGS/summary.log"; }
is_done() { grep -q '^STATE: DONE' "$STATUS"; }
mark() { { git rev-parse HEAD; git status --porcelain; git diff; } 2>/dev/null | cksum; }

RUNNING=""
stop_all() { [ -n "$RUNNING" ] && kill "$RUNNING" 2>/dev/null; say "Stopped by you."; exit 130; }
trap stop_all INT TERM

turn() { # turn <claude|codex>
  local who="$1" log="$LOGS/$(date '+%m%d-%H%M%S')-$1.log" started code
  started=$(now)
  if [ "$who" = claude ]; then
    local quiet=""
    claude --help 2>/dev/null | grep -q -- '--permission-prompts' && quiet="--permission-prompts none"
    # shellcheck disable=SC2086
    env $PLAN_ONLY claude -p "$PROMPT" --model "${CLAUDE_MODEL:-claude-opus-5-6}" --permission-mode auto $quiet >"$log" 2>&1 </dev/null &
  else
    codex exec --sandbox workspace-write -c 'approval_policy="never"' -c 'sandbox_workspace_write.network_access=true' "$PROMPT" >"$log" 2>&1 </dev/null &
  fi
  RUNNING=$!
  while kill -0 "$RUNNING" 2>/dev/null; do
    if [ $(( $(now) - started )) -gt $(( TURN_MINUTES * 60 )) ]; then
      say "$who reached the turn limit"; kill "$RUNNING" 2>/dev/null; sleep 5; kill -9 "$RUNNING" 2>/dev/null; break
    fi
    sleep 2
  done
  wait "$RUNNING"; code=$?
  RUNNING=""
  return $code
}

save_work() { # commit whatever the agent left, and push only if every check passes
  if [ -n "$(git status --porcelain)" ]; then
    git add -A && git commit -q -m "Save work from $1's turn" && say "committed $1's changes"
  fi
  local remote="" unsent="new"
  git remote get-url origin >/dev/null 2>&1 && remote=yes
  git rev-parse '@{u}' >/dev/null 2>&1 && unsent="$(git log '@{u}..HEAD' --oneline)"
  # Nothing new to send, or nowhere to send it. "Done" is still checked every time.
  if ! is_done && { [ -z "$remote" ] || [ -z "$unsent" ]; }; then return; fi
  if npm run check >"$LOGS/check.log" 2>&1; then
    if [ -z "$remote" ]; then say "checks passed, but GitHub is not connected, so nothing is live"
    elif git push -q -u origin HEAD >>"$LOGS/check.log" 2>&1; then say "checks passed, pushed, Vercel is deploying"
    else say "push failed, see $LOGS/check.log"; fi
  else
    say "checks failed, NOT pushed. The live site stays on the last good version."
    if is_done; then
      sed -i.bak 's/^STATE: DONE.*/STATE: BUILDING (npm run check fails, fix it first)/' "$STATUS" && rm -f "$STATUS.bak"
      git commit -qam "Reopen: checks fail"; say "STATUS said DONE but checks fail, so it is open again."
    fi
  fi
}

END=$(( $(now) + HOURS * 3600 ))
CLAUDE_REST=0; CODEX_REST=0
command -v claude >/dev/null || CLAUDE_REST=$END
command -v codex >/dev/null || CODEX_REST=$END
say "Started. Logs are in $LOGS/"

# If an API key is set in this shell, Claude Code would bill the build to it. Prefer the plan sign-in when it works.
PLAN_ONLY=""
if [ -n "${ANTHROPIC_API_KEY:-}" ] && env -u ANTHROPIC_API_KEY claude -p "Reply with OK" --model claude-haiku-5-5 >/dev/null 2>&1 </dev/null; then
  PLAN_ONLY="-u ANTHROPIC_API_KEY"; say "Claude uses your plan, not your API key"
fi

while ! is_done; do
  T=$(now)
  [ "$T" -ge "$END" ] && { say "Time is up."; break; }
  # Claude goes first whenever it is rested. Codex covers while Claude rests.
  if [ "$T" -ge "$CLAUDE_REST" ]; then WHO=claude
  elif [ "$T" -ge "$CODEX_REST" ]; then WHO=codex
  else say "both resting"; sleep "$IDLE_SECONDS"; continue; fi

  BEFORE=$(mark)
  say "$WHO is working"
  turn "$WHO"; CODE=$?
  AFTER=$(mark)
  save_work "$WHO"

  if [ "$CODE" -ne 0 ] || [ "$BEFORE" = "$AFTER" ]; then
    say "$WHO stopped (code $CODE). Resting $REST_MINUTES minutes."
    UNTIL=$(( $(now) + REST_MINUTES * 60 ))
    if [ "$WHO" = claude ]; then CLAUDE_REST=$UNTIL; else CODEX_REST=$UNTIL; fi
  fi
done

is_done && say "DONE. Read docs/STATUS.md and open the live site." || say "Not finished. Read docs/STATUS.md for what is left."
