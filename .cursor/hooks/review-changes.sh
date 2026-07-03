#!/usr/bin/env sh
# Cursor afterFileEdit — run review on the edited file; exit 2 surfaces findings to the agent.
set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
INPUT=$(cat)
FILE=$(printf '%s' "$INPUT" | node -e "
let d = '';
process.stdin.on('data', (c) => { d += c; });
process.stdin.on('end', () => {
  try {
    const j = JSON.parse(d);
    const p = j.file_path || j.path || j.filePath || '';
    process.stdout.write(String(p).replace(/^\.\//, ''));
  } catch {}
});
")

[ -z "$FILE" ] && exit 0

cd "$ROOT"
if node scripts/review-changes.mjs --file "$FILE"; then
  exit 0
fi

printf '%s\n' '{"additional_context":"review:changes failed — fix findings before continuing."}'
exit 2
