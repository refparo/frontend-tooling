import { defineConfig } from "oxfmt";

// Shared oxfmt options. oxfmt has no `extends`, so consumers spread them:
// `export default defineConfig({ ...base })`.
// Import the compiled `.js` (`@refparo/tooling/oxfmt.config.js`): Node won't
// type-strip files under `node_modules`.
export default defineConfig({
  jsdoc: true,
  printWidth: 80,
  quoteProps: "consistent",
  sortImports: {
    ignoreCase: false,
  },
});
