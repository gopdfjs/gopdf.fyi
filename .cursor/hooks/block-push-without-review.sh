#!/usr/bin/env sh
# Cursor beforeShellExecution — block git push when review:changes fails.
set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

if ! node scripts/review-changes.mjs; then
  printf '%s\n' '{"permission":"deny","user_message":"review:changes failed — fix findings before push.","agent_message":"Run pnpm review:changes and fix all errors."}'
  exit 2
fi

printf '%s\n' '{"permission":"allow"}'
