#!/usr/bin/env node
/**
 * Release workflow: bump all workspace versions → validate/build → commit → tag → push.
 *
 * Usage:
 *   node scripts/publish.mjs patch
 *   node scripts/publish.mjs minor
 *   node scripts/publish.mjs 1.3.0
 *   node scripts/publish.mjs patch --dry-run
 *   node scripts/publish.mjs patch --no-push
 */
import { execSync } from "node:child_process";
import path from "node:path";
import {
  bumpAllPackageVersions,
  bumpVersion,
  readRootVersion,
} from "./lib/release-version.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const TAG_PREFIX = "v";

const HELP = `
Usage: node scripts/publish.mjs <patch|minor|major|X.Y.Z> [options]

Options:
  --dry-run     Print actions without changing files, git, or remote
  --no-push     Commit and tag locally; skip git push
  --skip-build  Bump and commit only (not recommended)
`.trim();

/** @param {string} cmd */
function run(cmd) {
  execSync(cmd, { cwd: ROOT, stdio: "inherit", env: process.env });
}

/** @param {string} cmd */
function capture(cmd) {
  return execSync(cmd, { cwd: ROOT, encoding: "utf8" }).trim();
}

function parseArgs(argv) {
  const positionals = argv.filter((a) => !a.startsWith("--"));
  const bump = positionals[0];
  if (!bump || bump === "-h" || bump === "--help") {
    console.log(HELP);
    process.exit(bump ? 0 : 1);
  }
  return {
    bump,
    dryRun: argv.includes("--dry-run"),
    noPush: argv.includes("--no-push"),
    skipBuild: argv.includes("--skip-build"),
  };
}

function assertCleanTree() {
  const status = capture("git status --porcelain");
  if (status) {
    throw new Error("Working tree not clean. Commit or stash changes before release.");
  }
}

function assertOnMain() {
  const branch = capture("git rev-parse --abbrev-ref HEAD");
  if (branch !== "main") {
    throw new Error(`Release must run on main (current: ${branch}).`);
  }
}

/** @param {string} tag */
function assertTagAvailable(tag) {
  try {
    capture(`git rev-parse ${tag}^{tag}`);
    throw new Error(`Tag ${tag} already exists.`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("already exists")) throw err;
    // rev-parse failed — tag is free
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  assertCleanTree();
  assertOnMain();

  const current = readRootVersion(ROOT);
  const next = bumpVersion(current, opts.bump);
  const tag = `${TAG_PREFIX}${next}`;

  assertTagAvailable(tag);

  const plan = [
    `current: ${current}`,
    `next:    ${next}`,
    `tag:     ${tag}`,
    `build:   ${opts.skipBuild ? "skipped" : "pnpm validate"}`,
    `push:    ${opts.noPush || opts.dryRun ? "no" : "yes"}`,
  ];
  console.log("Release plan\n" + plan.map((l) => `  ${l}`).join("\n"));

  if (opts.dryRun) {
    console.log("\n[dry-run] No changes made.");
    return;
  }

  const files = bumpAllPackageVersions(ROOT, next);
  console.log(`\nBumped ${files.length} package.json file(s) to ${next}`);

  if (!opts.skipBuild) {
    console.log("\nRunning validate (review + test + lint + build)…");
    run("pnpm review:changes");
    run("pnpm validate");
  }

  const quoted = files.map((f) => `"${path.relative(ROOT, f)}"`).join(" ");
  run(`git add ${quoted}`);
  run(`git commit -m "chore: release ${next}"`);
  run(`git tag -a ${tag} -m "Release ${next}"`);

  if (!opts.noPush) {
    run("git push origin main");
    run(`git push origin ${tag}`);
  }

  console.log(`\nRelease ${next} complete${opts.noPush ? " (not pushed)" : ""}.`);
}

try {
  main();
} catch (err) {
  console.error(`publish: ${err instanceof Error ? err.message : err}`);
  process.exit(1);
}
