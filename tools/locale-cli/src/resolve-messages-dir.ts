import path from "node:path";
import { MESSAGES_DIR_FLAG } from "./constants.js";

/**
 * Resolves the messages directory for sync/prune.
 * Priority: MESSAGES_DIR env → --messages-dir=PATH → ./messages relative to cwd.
 */
export function resolveMessagesDir(
  argv: string[] = process.argv,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const fromEnv = env.MESSAGES_DIR;
  if (fromEnv && String(fromEnv).trim() !== "") {
    return path.resolve(String(fromEnv));
  }

  const arg = argv.find((a) => a.startsWith(MESSAGES_DIR_FLAG));
  if (arg) {
    return path.resolve(arg.slice(MESSAGES_DIR_FLAG.length));
  }

  return path.resolve(process.cwd(), "messages");
}
