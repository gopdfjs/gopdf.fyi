import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  bumpAllPackageVersions,
  bumpVersion,
  findWorkspacePackageJsonFiles,
  readRootVersion,
  setPackageVersion,
} from "../lib/release-version.mjs";

test("bumpVersion patch/minor/major", () => {
  assert.equal(bumpVersion("0.2.0", "patch"), "0.2.1");
  assert.equal(bumpVersion("0.2.0", "minor"), "0.3.0");
  assert.equal(bumpVersion("0.2.0", "major"), "1.0.0");
  assert.equal(bumpVersion("0.2.0", "1.4.0"), "1.4.0");
});

test("findWorkspacePackageJsonFiles discovers workspace packages", () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "release-version-"));
  writeFileSync(path.join(tmp, "package.json"), '{"name":"root","version":"0.0.0"}\n');
  mkdirSync(path.join(tmp, "apps/web"), { recursive: true });
  writeFileSync(
    path.join(tmp, "apps/web/package.json"),
    '{"name":"@gopdf/web","version":"0.0.0"}\n',
  );
  mkdirSync(path.join(tmp, "packages/author"), { recursive: true });
  writeFileSync(
    path.join(tmp, "packages/author/package.json"),
    '{"name":"@gopdf/author","version":"0.0.0"}\n',
  );
  mkdirSync(path.join(tmp, "e2e"), { recursive: true });
  writeFileSync(path.join(tmp, "e2e/package.json"), '{"name":"@gopdf/e2e","version":"0.0.0"}\n');

  const files = findWorkspacePackageJsonFiles(tmp);
  assert.equal(files.length, 4);
  assert.ok(files.some((f) => f.endsWith("apps/web/package.json")));
});

test("bumpAllPackageVersions updates every package.json", () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "release-bump-"));
  writeFileSync(path.join(tmp, "package.json"), '{"name":"root","version":"0.1.0"}\n');
  mkdirSync(path.join(tmp, "packages/foo"), { recursive: true });
  writeFileSync(
    path.join(tmp, "packages/foo/package.json"),
    '{"name":"@gopdf/foo","version":"0.1.0"}\n',
  );

  const files = bumpAllPackageVersions(tmp, "0.2.0");
  assert.equal(files.length, 2);
  assert.equal(readRootVersion(tmp), "0.2.0");
  assert.match(
    readFileSync(path.join(tmp, "packages/foo/package.json"), "utf8"),
    /"version"\s*:\s*"0.2.0"/,
  );
});

test("setPackageVersion preserves indentation", () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "release-indent-"));
  const file = path.join(tmp, "package.json");
  writeFileSync(file, '{\n    "version": "0.2.0"\n}\n');
  setPackageVersion(file, "0.2.1");
  assert.match(readFileSync(file, "utf8"), /"version": "0.2.1"/);
});
