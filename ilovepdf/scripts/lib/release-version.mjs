import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)(?:-.+)?$/;

/** @param {string} version */
export function parseSemver(version) {
  const m = version.match(SEMVER_RE);
  if (!m) throw new Error(`Invalid semver: ${version}`);
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

/**
 * @param {string} current
 * @param {"patch"|"minor"|"major"|string} bump
 */
export function bumpVersion(current, bump) {
  if (SEMVER_RE.test(bump) && !["patch", "minor", "major"].includes(bump)) {
    return bump.match(SEMVER_RE)[0];
  }

  const { major, minor, patch } = parseSemver(current);
  if (bump === "major") return `${major + 1}.0.0`;
  if (bump === "minor") return `${major}.${minor + 1}.0`;
  if (bump === "patch") return `${major}.${minor}.${patch + 1}`;
  throw new Error(`Unknown bump type: ${bump}`);
}

/** @param {string} root */
export function findWorkspacePackageJsonFiles(root) {
  /** @type {string[]} */
  const files = [path.join(root, "package.json")];

  for (const segment of ["apps", "packages"]) {
    const base = path.join(root, segment);
    if (!existsSync(base)) continue;
    for (const name of readdirSync(base, { withFileTypes: true })) {
      if (!name.isDirectory()) continue;
      const pkg = path.join(base, name.name, "package.json");
      if (existsSync(pkg)) files.push(pkg);
    }
  }

  const e2ePkg = path.join(root, "e2e", "package.json");
  if (existsSync(e2ePkg)) files.push(e2ePkg);

  return files.sort();
}

/** @param {string} filePath @param {string} version */
export function setPackageVersion(filePath, version) {
  const raw = readFileSync(filePath, "utf8");
  const updated = raw.replace(/("version"\s*:\s*)"[^"]+"/, `$1"${version}"`);
  if (updated === raw) {
    throw new Error(`No version field in ${filePath}`);
  }
  writeFileSync(filePath, updated);
}

/** @param {string} root */
export function readRootVersion(root) {
  const rootPkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  if (!rootPkg.version) throw new Error("Root package.json missing version");
  return rootPkg.version;
}

/** @param {string} root @param {string} version */
export function bumpAllPackageVersions(root, version) {
  const files = findWorkspacePackageJsonFiles(root);
  for (const file of files) {
    setPackageVersion(file, version);
  }
  return files;
}
