import fs from "node:fs";
import path from "node:path";
import { EN_US_LOCALE } from "./constants.js";

type JsonObject = Record<string, unknown>;

function prune(target: JsonObject, source: unknown): void {
  if (source === null || typeof source !== "object" || Array.isArray(source)) {
    return;
  }
  if (target === null || typeof target !== "object" || Array.isArray(target)) {
    return;
  }

  for (const key of Object.keys(target)) {
    if (!(key in (source as JsonObject))) {
      delete target[key];
      continue;
    }

    const sourceValue = (source as JsonObject)[key];
    const targetValue = target[key];
    if (
      sourceValue !== null &&
      typeof sourceValue === "object" &&
      !Array.isArray(sourceValue) &&
      targetValue !== null &&
      typeof targetValue === "object" &&
      !Array.isArray(targetValue)
    ) {
      prune(targetValue as JsonObject, sourceValue);
    }
  }
}

/** Remove keys from each locale JSON that no longer exist in en-US.json. */
export function runPrune(messagesDir: string): void {
  const enPath = path.join(messagesDir, `${EN_US_LOCALE}.json`);
  if (!fs.existsSync(enPath)) {
    throw new Error(`Missing en-US.json at ${enPath}`);
  }

  const en = JSON.parse(fs.readFileSync(enPath, "utf8")) as JsonObject;

  for (const name of fs.readdirSync(messagesDir)) {
    if (!name.endsWith(".json") || name === `${EN_US_LOCALE}.json`) {
      continue;
    }

    const localePath = path.join(messagesDir, name);
    const locale = JSON.parse(fs.readFileSync(localePath, "utf8")) as JsonObject;
    prune(locale, en);
    fs.writeFileSync(localePath, `${JSON.stringify(locale, null, 2)}\n`);
  }

  console.log(
    "Pruned extra keys from non-en-US locale files (structure matches en-US.json).",
  );
}
