import { defineConfig } from "oxlint";

// Shared oxlint rules, pulled into projects via `extends`. Deliberately
// rules-only: oxlint only honors rule/category settings in an extended config,
// so everything else lives in each project's root `oxlint.config.ts`:
//
// - `options.typeAware` / `options.typeCheck` — oxlint only read them from the
//   root config, so projects must opt in explicitly.
// - `ignorePatterns` — oxlint already honors `.gitignore`d files, and any extra
//   ignore patterns should be project-specific.
//
// Consumers import the compiled `.js` (`@refparo/tooling/oxlint.config.js`):
// Node won't type-strip files under `node_modules`.
export default defineConfig({
  plugins: [
    "import",
    "oxc",
    "promise",
    "react",
    "react-perf",
    "typescript",
    "unicorn",
  ],
  categories: {
    correctness: "error",
    suspicious: "error",
    pedantic: "warn",
  },
  rules: {
    "eqeqeq": ["warn", "always", { null: "ignore" }],
    "max-classes-per-file": "off",
    "max-depth": "off",
    "max-lines": "off",
    "max-lines-per-function": "off",
    "no-duplicate-imports": "error",
    "no-else-return": "off",
    "no-inline-comments": "off",
    "no-lonely-if": "off",
    "no-negated-condition": "off",
    "no-shadow": "off",
    "no-unused-vars": "off",
    "radix": "off",
    "require-unicode-regexp": "off",
    "sort-vars": "off",
    "import/extensions": [
      "error",
      {
        checkTypeImports: true,
        ignorePackages: true,
      },
    ],
    "import/max-dependencies": "off",
    "import/no-unassigned-import": "off",
    "promise/always-return": "off",
    "react/iframe-missing-sandbox": "warn",
    "react/no-unstable-nested-components": "off",
    "react/react-in-jsx-scope": "off",
    "typescript/ban-types": "off",
    "typescript/consistent-return": "off",
    "typescript/no-confusing-void-expression": "off",
    "typescript/no-misused-promises": ["warn", { checksVoidReturn: false }],
    "typescript/no-this-alias": "off",
    "typescript/no-unnecessary-condition": [
      "error",
      {
        allowConstantLoopConditions: "only-allowed-literals",
        checkTypePredicates: true,
      },
    ],
    "typescript/no-unnecessary-type-conversion": "error",
    "typescript/no-unsafe-type-assertion": "off",
    "typescript/prefer-readonly-parameter-types": "off",
    "typescript/strict-boolean-expressions": "off",
    "typescript/strict-void-return": "off",
    "typescript/switch-exhaustiveness-check": [
      "warn",
      { considerDefaultExhaustiveForUnions: true },
    ],
    "unicorn/consistent-function-scoping": "off",
    "unicorn/explicit-length-check": "off",
    "unicorn/new-for-builtins": "off",
    "unicorn/no-array-callback-reference": "off",
    "unicorn/no-array-sort": "off",
    "unicorn/no-negated-condition": "off",
    "unicorn/no-this-assignment": "off",
    "unicorn/no-useless-undefined": "off",
    "unicorn/prefer-query-selector": "off",
    "unicorn/prefer-type-error": "off",
  },
});
