import base from "./base.js";
import globals from "globals";

/**
 * ESLint flat config for the Next.js frontend.
 * Next.js-specific plugin rules are layered in the app's own eslint.config
 * (kept here minimal to avoid pulling Next deps into shared config).
 * @type {import("eslint").Linter.Config[]}
 */
export default [
  ...base,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
];
