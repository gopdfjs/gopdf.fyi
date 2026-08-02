#!/usr/bin/env node
/**
 * gopdf-locale — sync, prune, translate, and check next-intl JSON message files.
 */
import path from "node:path";
import { MESSAGES_DIR_FLAG, MESSAGES_REL } from "./constants.js";
import { runCheck } from "./check.js";
import { runPrune } from "./prune.js";
import { resolveMessagesDir } from "./resolve-messages-dir.js";
import { resolveRepoRoot } from "./resolve-repo-root.js";
import { runSync } from "./sync.js";
import { runTranslate } from "./translate.js";

const VALID_COMMANDS = new Set(["sync", "prune", "translate", "check"]);

const HELP = `Usage: gopdf-locale <command> [options]

Commands:
  sync       Merge missing keys from en-US.json into other locale JSON files
  prune      Remove keys from locale files not present in en-US.json
  translate  Apply a translations spec JSON to all locale files
  check      Scan locale files for missing registry/spec keys (exit 1 if gaps)

Options:
  --messages-dir=DIR  Messages directory (default: ./messages from cwd, or MESSAGES_DIR env)

Examples:
  cd apps/web && gopdf-locale sync
  gopdf-locale translate .claude/skills/i18n-sync/specs/feature.json
  gopdf-locale check
`;

const args = process.argv.slice(2);
const cmd = args[0];

if (!cmd || cmd === "--help" || cmd === "-h") {
  console.log(HELP);
  process.exit(0);
}

if (!VALID_COMMANDS.has(cmd)) {
  console.error(`Unknown command: ${cmd}\n\n${HELP}`);
  process.exit(1);
}

try {
  if (cmd === "check") {
    process.exit(runCheck(resolveRepoRoot()));
  }

  const messagesDir =
    cmd === "translate" &&
    !process.argv.some((a) => a.startsWith(MESSAGES_DIR_FLAG))
      ? path.join(resolveRepoRoot(), MESSAGES_REL)
      : resolveMessagesDir(process.argv);

  if (cmd === "sync") {
    runSync(messagesDir);
  } else if (cmd === "prune") {
    runPrune(messagesDir);
  } else {
    const specPath = args[1];
    runTranslate(specPath, messagesDir);
  }
} catch (e) {
  const err = e as Error;
  console.error(err.message || err);
  process.exit(1);
}
