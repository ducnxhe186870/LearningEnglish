import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

/**
 * Shared strict base ESLint flat config for the @duancanhan monorepo.
 * Extended by ./nestjs.js and ./nextjs.js.
 * @type {import("eslint").Linter.Config[]}
 */
export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/consistent-type-imports": "error",
      eqeqeq: ["error", "smart"],
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
  {
    // Config files and plain JS aren't part of the TS project graph —
    // disable type-aware rules for them so they don't need a tsconfig entry.
    files: ["**/*.{js,mjs,cjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    ignores: ["dist/**", ".next/**", ".turbo/**", "node_modules/**", "**/generated/**"],
  },
  prettier,
);
