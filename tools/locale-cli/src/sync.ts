import fs from "node:fs";
import path from "node:path";
import { EN_US_LOCALE } from "./constants.js";

type JsonObject = Record<string, unknown>;

function deepFill(target: JsonObject, source: unknown): void {
  if (source === null || typeof source !== "object" || Array.isArray(source)) {
    return;
  }

  for (const key of Object.keys(source as JsonObject)) {
    const sourceValue = (source as JsonObject)[key];
    if (
      sourceValue !== null &&
      typeof sourceValue === "object" &&
      !Array.isArray(sourceValue)
    ) {
      if (
        !target[key] ||
        typeof target[key] !== "object" ||
        Array.isArray(target[key])
      ) {
        target[key] = {};
      }
      deepFill(target[key] as JsonObject, sourceValue);
    } else if (target[key] === undefined) {
      target[key] = sourceValue;
    }
  }
}

/** Deep-merge missing keys from en-US.json into every other locale JSON. */
export function runSync(messagesDir: string): void {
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
    deepFill(locale, en);
    fs.writeFileSync(localePath, `${JSON.stringify(locale, null, 2)}\n`);
  }

  console.log("Locale keys synced from en-US.json");
}
