import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolveMessagesDir } from "../src/resolve-messages-dir.js";

describe("resolveMessagesDir", () => {
  it("MESSAGES_DIR wins over argv flag", () => {
    const dir = resolveMessagesDir(
      ["node", "gopdf-locale", "sync", "--messages-dir=/from-arg"],
      { MESSAGES_DIR: "/from-env" },
    );
    expect(dir).toBe(path.resolve("/from-env"));
  });

  it("--messages-dir=PATH is used when env unset", () => {
    const dir = resolveMessagesDir(
      ["node", "gopdf-locale", "prune", "--messages-dir=/custom"],
      {},
    );
    expect(dir).toBe(path.resolve("/custom"));
  });

  it("defaults to cwd/messages", () => {
    const dir = resolveMessagesDir(["node", "gopdf-locale", "sync"], {});
    expect(dir).toBe(path.resolve(process.cwd(), "messages"));
  });
});
