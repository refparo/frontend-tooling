import { defineConfig } from "oxfmt";

/**
 * Shared oxfmt formatting options.
 *
 * Oxfmt has no `extends` support, so pull this config into your own
 * `oxfmt.config.ts` by spreading it:
 *
 * ```ts
 * import base from "@refparo/tooling/oxfmt.config.js";
 * import { defineConfig } from "oxfmt";
 *
 * export default defineConfig({ ...base });
 * ```
 */
export default defineConfig({
  jsdoc: true,
  printWidth: 80,
  quoteProps: "consistent",
  sortImports: {
    ignoreCase: false,
  },
});
