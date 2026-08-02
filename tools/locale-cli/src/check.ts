import fs from "node:fs";
import path from "node:path";
import {
  AUTHOR_TOOL_PAGES,
  EN_US_LOCALE,
  LOCALES,
  MESSAGES_REL,
  REGISTRY_REL,
  SPECS_DIR,
  TOOL_PAGE_FIELDS,
  WORKBENCH_KEYS,
} from "./constants.js";
import { resolveRepoRoot } from "./resolve-repo-root.js";

type JsonObject = Record<string, unknown>;

/** Collect dot-path keys from i18n spec JSON files. */
function collectSpecDotPaths(root: string): Set<string> {
  const keys = new Set<string>();
  const specsDir = path.join(root, SPECS_DIR);
  if (!fs.existsSync(specsDir)) {
    return keys;
  }

  for (const file of fs
    .readdirSync(specsDir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("_"))) {
    const spec = JSON.parse(
      fs.readFileSync(path.join(specsDir, file), "utf8"),
    ) as Record<string, unknown>;

    for (const block of Object.values(spec)) {
      if (block && typeof block === "object" && !Array.isArray(block)) {
        for (const dotPath of Object.keys(block as JsonObject)) {
          keys.add(dotPath);
        }
      }
    }
  }

  return keys;
}

function get(obj: JsonObject | undefined, dotPath: string): unknown {
  return dotPath.split(".").reduce<unknown>((current, key) => {
    if (current == null || typeof current !== "object") {
      return undefined;
    }
    return (current as JsonObject)[key];
  }, obj);
}

/**
 * Scan locale JSON for missing keys referenced by tool slugs, workbenches, and i18n specs.
 * @returns exit code (0 = OK, 1 = gaps found)
 */
export function runCheck(root: string = resolveRepoRoot()): number {
  const messagesDir = path.join(root, MESSAGES_REL);
  const registryPath = path.join(root, REGISTRY_REL);
  const toolSlugToKey = JSON.parse(
    fs.readFileSync(registryPath, "utf8"),
  ) as Record<string, string>;

  const required: string[] = [];
  for (const key of new Set(Object.values(toolSlugToKey))) {
    for (const field of TOOL_PAGE_FIELDS) {
      required.push(`ToolsCatalog.${key}.${field}`);
    }
    required.push(`Tools.${key}`);
  }

  for (const toolPage of AUTHOR_TOOL_PAGES) {
    for (const workbenchKey of WORKBENCH_KEYS) {
      required.push(`ToolPages.${toolPage}.${workbenchKey}`);
    }
  }

  for (const dotPath of collectSpecDotPaths(root)) {
    required.push(dotPath);
  }

  const requiredUnique = [...new Set(required)];
  const report: Record<string, string[]> = {};

  for (const locale of LOCALES) {
    const data = JSON.parse(
      fs.readFileSync(path.join(messagesDir, `${locale}.json`), "utf8"),
    ) as JsonObject;
    const miss = requiredUnique.filter((p) => get(data, p) === undefined);
    if (miss.length) {
      report[locale] = miss;
    }
  }

  if (Object.keys(report).length === 0) {
    console.log("OK — no missing keys");
    return 0;
  }

  console.log(JSON.stringify(report, null, 2));
  return 1;
}
