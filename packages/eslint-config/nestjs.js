import base from "./base.js";
import globals from "globals";

/**
 * ESLint flat config for NestJS services.
 * @type {import("eslint").Linter.Config[]}
 */
export default [
  ...base,
  {
    // TS sources only — keep type-checked rules off the JS config files
    // (the base config disables type-aware linting for **/*.{js,mjs,cjs}).
    files: ["**/*.ts"],
    languageOptions: {
      globals: { ...globals.node },
      sourceType: "module",
    },
    rules: {
      // NestJS relies heavily on decorators, DI metadata, and framework objects
      // (request.user, etc.) that the type-checker can't fully narrow.
      "@typescript-eslint/no-extraneous-class": "off",
      "@typescript-eslint/no-unsafe-assignment": "warn",
      "@typescript-eslint/no-unsafe-member-access": "warn",
      "@typescript-eslint/no-unsafe-call": "warn",
      "@typescript-eslint/no-unsafe-return": "warn",
      "@typescript-eslint/no-unsafe-argument": "warn",
    },
  },
];
