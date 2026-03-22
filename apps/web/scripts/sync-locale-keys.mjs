/**
 * Deep-merge keys from en-US.json into every other messages/*.json so no locale misses strings.
 * Existing translations are preserved; only missing paths are filled from English.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(__dirname, "..", "messages");

function deepFill(target, source) {
  if (source === null || typeof source !== "object" || Array.isArray(source)) {
    return;
  }
  for (const key of Object.keys(source)) {
    const sv = source[key];
    if (sv !== null && typeof sv === "object" && !Array.isArray(sv)) {
      if (!target[key] || typeof target[key] !== "object" || Array.isArray(target[key])) {
        target[key] = {};
      }
      deepFill(target[key], sv);
    } else if (target[key] === undefined) {
      target[key] = sv;
    }
  }
}

const enPath = path.join(dir, "en-US.json");
const en = JSON.parse(fs.readFileSync(enPath, "utf8"));

for (const name of fs.readdirSync(dir)) {
  if (!name.endsWith(".json") || name === "en-US.json") continue;
  const p = path.join(dir, name);
  const loc = JSON.parse(fs.readFileSync(p, "utf8"));
  deepFill(loc, en);
  fs.writeFileSync(p, `${JSON.stringify(loc, null, 2)}\n`);
}

console.log("Locale keys synced from en-US.json");
