import base from "@refparo/tooling/oxlint.config.js";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [base],
  options: {
    typeAware: true,
    typeCheck: true,
  },
});
