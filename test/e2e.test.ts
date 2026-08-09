import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));

const ownPackage = JSON.parse(
  readFileSync(join(packageRoot, "package.json"), "utf8"),
) as { version: string; devDependencies: Record<string, string> };

const expectedDevDeps = {
  "@refparo/tooling": `^${ownPackage.version}`,
  "knip": ownPackage.devDependencies["knip"],
  "npm-run-all2": ownPackage.devDependencies["npm-run-all2"],
  "oxfmt": ownPackage.devDependencies["oxfmt"],
  "oxlint": ownPackage.devDependencies["oxlint"],
  "oxlint-tsgolint": ownPackage.devDependencies["oxlint-tsgolint"],
  "typescript": ownPackage.devDependencies["typescript"],
};

interface PackageJson {
  type?: string;
  scripts: Record<string, string>;
  devDependencies: Record<string, string>;
}

interface TsconfigJson {
  extends?: string;
  compilerOptions: Record<string, unknown>;
  include?: string[];
}

function runCli(target: string): string {
  const result = spawnSync(
    process.execPath,
    [join(packageRoot, "main.js"), target],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

function tempProject(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "tooling-e2e-"));
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(dir, name), content);
  }
  return dir;
}

function existingProjectFixture(): Record<string, string> {
  return {
    "package.json": JSON.stringify(
      {
        name: "existing-project",
        scripts: { dev: "vite" },
        devDependencies: { oxlint: "^1.60.0" },
      },
      null,
      2,
    ),
    "tsconfig.json": JSON.stringify(
      {
        compilerOptions: {
          strict: true,
          target: "ESNext",
          module: "nodenext",
          jsx: "react-jsx",
          noEmit: true,
          noUnusedLocals: true,
          noUncheckedIndexedAccess: true,
        },
        include: ["src"],
      },
      null,
      2,
    ),
    "tsconfig.node.json": JSON.stringify(
      {
        extends: "@tsconfig/node22/tsconfig.json",
        compilerOptions: { strict: true },
      },
      null,
      2,
    ),
    "tsconfig.app.json": JSON.stringify(
      {
        files: [],
        references: [{ path: "./tsconfig.node.json" }],
      },
      null,
      2,
    ),
  };
}

void test("scaffolds a bare directory", (t) => {
  const dir = tempProject({});
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  const output = runCli(dir);

  assert.match(output, /Copied oxfmt\.config\.ts and oxlint\.config\.ts/);
  assert.match(output, /Next steps:/);
  assert.ok(existsSync(join(dir, "oxfmt.config.ts")));
  assert.ok(existsSync(join(dir, "oxlint.config.ts")));

  const pkg = JSON.parse(
    readFileSync(join(dir, "package.json"), "utf8"),
  ) as PackageJson;
  assert.equal(pkg.type, "module");
  assert.deepEqual(pkg.devDependencies, expectedDevDeps);
  assert.equal(pkg.scripts["check"], "run-s -c check:*");
  assert.equal(pkg.scripts["check:oxlint"], "oxlint");
  assert.equal(pkg.scripts["check:oxfmt"], "oxfmt --check");
  assert.equal(pkg.scripts["fix"], "run-s fix:*");
});

void test("wires an existing project", (t) => {
  const dir = tempProject(existingProjectFixture());
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  const output = runCli(dir);

  assert.match(
    output,
    /Updated tsconfig\.json: removed strict, module, noEmit, noUnusedLocals, noUncheckedIndexedAccess/,
  );
  assert.match(output, /Skipped tsconfig\.node\.json: already extends/);
  assert.match(output, /Skipped tsconfig\.app\.json: project-references hub/);
  assert.match(output, /devDependencies: updated oxlint/);

  // tsconfig.json: extends added first, redundant options stripped, kept intact
  const tsconfig = JSON.parse(
    readFileSync(join(dir, "tsconfig.json"), "utf8"),
  ) as TsconfigJson;
  assert.equal(tsconfig.extends, "@refparo/tooling/tsconfig.base.json");
  assert.equal(tsconfig.compilerOptions.target, "ESNext"); // differs from base
  assert.equal(tsconfig.compilerOptions.jsx, "react-jsx"); // not in base
  assert.equal(tsconfig.compilerOptions.module, undefined); // redundant
  assert.equal(tsconfig.compilerOptions.strict, undefined);
  assert.equal(tsconfig.compilerOptions.noEmit, undefined);
  assert.equal(tsconfig.compilerOptions.noUnusedLocals, undefined);
  assert.equal(tsconfig.compilerOptions.noUncheckedIndexedAccess, undefined);
  assert.deepEqual(tsconfig.include, ["src"]);

  // skipped files are untouched
  const nodeConfig = JSON.parse(
    readFileSync(join(dir, "tsconfig.node.json"), "utf8"),
  ) as TsconfigJson;
  assert.equal(nodeConfig.extends, "@tsconfig/node22/tsconfig.json");
  const appConfig = JSON.parse(
    readFileSync(join(dir, "tsconfig.app.json"), "utf8"),
  ) as Record<string, unknown>;
  assert.ok("references" in appConfig);

  // package.json: devDeps pinned to the package's own versions, existing script kept
  const pkg = JSON.parse(
    readFileSync(join(dir, "package.json"), "utf8"),
  ) as PackageJson;
  assert.equal(pkg.type, "module");
  assert.deepEqual(pkg.devDependencies, expectedDevDeps);
  assert.equal(pkg.scripts.dev, "vite");
});

void test("is idempotent on re-run", (t) => {
  const dir = tempProject(existingProjectFixture());
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  runCli(dir);
  const packageBefore = readFileSync(join(dir, "package.json"), "utf8");
  const tsconfigBefore = readFileSync(join(dir, "tsconfig.json"), "utf8");

  const output = runCli(dir);

  assert.match(output, /package\.json: no changes needed/);
  assert.match(output, /Skipped tsconfig\.json: already extends/);
  assert.ok(readFileSync(join(dir, "package.json"), "utf8") === packageBefore);
  assert.ok(
    readFileSync(join(dir, "tsconfig.json"), "utf8") === tsconfigBefore,
  );
});
