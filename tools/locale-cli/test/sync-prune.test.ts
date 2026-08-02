import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { runPrune } from "../src/prune.js";
import { runSync } from "../src/sync.js";

function suppressConsoleLog<T>(fn: () => T): T {
  const orig = console.log;
  console.log = () => {};
  try {
    return fn();
  } finally {
    console.log = orig;
  }
}

function writeJson(filePath: string, data: unknown): void {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

describe("runSync / runPrune", () => {
  it("runSync fills missing keys from en-US into other locale files", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gopdf-locale-"));
    try {
      writeJson(path.join(dir, "en-US.json"), {
        Metadata: { title: "English", extra: "x" },
        OnlyEn: "hello",
      });
      writeJson(path.join(dir, "de.json"), {
        Metadata: { title: "Deutsch" },
      });

      suppressConsoleLog(() => runSync(dir));

      const de = JSON.parse(fs.readFileSync(path.join(dir, "de.json"), "utf8")) as {
        Metadata: { title: string; extra: string };
        OnlyEn: string;
      };
      expect(de.Metadata.title).toBe("Deutsch");
      expect(de.Metadata.extra).toBe("x");
      expect(de.OnlyEn).toBe("hello");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("runPrune removes keys not present in en-US", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gopdf-locale-"));
    try {
      writeJson(path.join(dir, "en-US.json"), {
        Metadata: { title: "English" },
      });
      writeJson(path.join(dir, "fr.json"), {
        Metadata: { title: "Fr", stale: "remove-me" },
        OrphanSection: { a: 1 },
      });

      suppressConsoleLog(() => runPrune(dir));

      const fr = JSON.parse(fs.readFileSync(path.join(dir, "fr.json"), "utf8"));
      expect(fr).toEqual({ Metadata: { title: "Fr" } });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("runSync throws when en-US.json is missing", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gopdf-locale-"));
    try {
      expect(() => suppressConsoleLog(() => runSync(dir))).toThrow(
        /Missing en-US\.json/,
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
