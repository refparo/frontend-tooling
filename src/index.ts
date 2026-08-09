import { existsSync } from "node:fs";
import { copyFile, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { addMissing, deepEqual, setAll } from "./json.js";

const PACKAGE_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const TS_CONFIG_EXTENDS = "@refparo/tooling/tsconfig.base.json";

const SCRIPTS: Record<string, string> = {
  "check": "run-s -c check:*",
  "check:knip": "knip",
  "check:oxlint": "oxlint",
  "check:oxfmt": "oxfmt --check",
  "fix": "run-s fix:*",
  "fix:knip": "knip --fix",
  "fix:oxlint": "oxlint --fix",
  "fix:oxfmt": "oxfmt",
};

interface OwnPackage {
  version: string;
  devDependencies: Record<string, string>;
  peerDependencies: Record<string, string>;
}

const report: string[] = [];

async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, "utf8")) as T;
}

/**
 * Drop `compilerOptions` that duplicate the shared base; returns the removed
 * keys.
 */
function stripRedundantOptions(
  config: Record<string, unknown>,
  baseOptions: Record<string, unknown>,
): string[] {
  const compilerOptions = config["compilerOptions"];
  if (typeof compilerOptions !== "object" || compilerOptions === null)
    return [];
  const options = compilerOptions as Record<string, unknown>;
  const removed: string[] = [];
  for (const key of Object.keys(options)) {
    if (key in baseOptions && deepEqual(options[key], baseOptions[key])) {
      delete options[key];
      removed.push(key);
    }
  }
  if (Object.keys(options).length === 0) delete config["compilerOptions"];
  return removed;
}

async function patchPackageJson(
  target: string,
  own: OwnPackage,
): Promise<void> {
  const path = join(target, "package.json");
  const pkg: Record<string, unknown> = existsSync(path)
    ? await readJson(path)
    : {};
  const details: string[] = [];

  if (!("type" in pkg)) {
    pkg["type"] = "module";
    details.push("type: module");
  }

  const devDependencies = (pkg["devDependencies"] ??= {}) as Record<
    string,
    string | undefined
  >;
  const { added: addedDeps, updated: updatedDeps } = setAll(devDependencies, {
    "@refparo/tooling": `^${own.version}`,
    "knip": own.devDependencies["knip"],
    "npm-run-all2": own.devDependencies["npm-run-all2"],
    "oxfmt": own.devDependencies["oxfmt"],
    "oxlint": own.devDependencies["oxlint"],
    "oxlint-tsgolint": own.devDependencies["oxlint-tsgolint"],
    "typescript": own.devDependencies["typescript"],
  });
  if (addedDeps.length > 0)
    details.push(`devDependencies: +${addedDeps.join(", ")}`);
  if (updatedDeps.length > 0)
    details.push(`devDependencies: updated ${updatedDeps.join(", ")}`);

  const scripts = (pkg["scripts"] ??= {}) as Record<string, string | undefined>;
  const addedScripts = addMissing(scripts, SCRIPTS);
  if (addedScripts.length > 0)
    details.push(`scripts: +${addedScripts.join(", ")}`);

  if (details.length === 0) {
    report.push("package.json: no changes needed");
    return;
  }
  await writeFile(path, `${JSON.stringify(pkg, null, 2)}\n`);
  report.push(`Updated package.json: ${details.join("; ")}`);
}

async function patchTsconfigs(target: string): Promise<void> {
  const base = await readJson<{ compilerOptions: Record<string, unknown> }>(
    join(PACKAGE_ROOT, "configs", "tsconfig.base.json"),
  );
  const files = (await readdir(target)).filter(
    (name) => name.startsWith("tsconfig") && name.endsWith(".json"),
  );
  for (const name of files) {
    const path = join(target, name);
    const config = await readJson<Record<string, unknown>>(path);
    if ("references" in config) {
      report.push(`Skipped ${name}: project-references hub`);
      continue;
    }
    if ("extends" in config) {
      report.push(
        `Skipped ${name}: already extends ${String(config["extends"])}`,
      );
      continue;
    }
    const removed = stripRedundantOptions(config, base.compilerOptions);
    const updated = { extends: TS_CONFIG_EXTENDS, ...config };
    await writeFile(path, `${JSON.stringify(updated, null, 2)}\n`);
    report.push(
      removed.length > 0
        ? `Updated ${name}: removed ${removed.join(", ")} (redundant with base)`
        : `Updated ${name}: extends ${TS_CONFIG_EXTENDS}`,
    );
  }
}

async function main(): Promise<void> {
  const target = process.argv[2] ?? ".";

  const ownPackage = await readJson<OwnPackage>(
    join(PACKAGE_ROOT, "package.json"),
  );

  await copyFile(
    join(PACKAGE_ROOT, "oxfmt.config.ts"),
    join(target, "oxfmt.config.ts"),
  );
  await copyFile(
    join(PACKAGE_ROOT, "oxlint.config.ts"),
    join(target, "oxlint.config.ts"),
  );
  report.push("Copied oxfmt.config.ts and oxlint.config.ts");

  await patchPackageJson(target, ownPackage);
  await patchTsconfigs(target);

  console.log(report.join("\n"));
  console.log("\nNext steps:\n  npm install\n  npm run fix:oxfmt");
}

try {
  await main();
} catch (error) {
  console.error(
    `error: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
}
