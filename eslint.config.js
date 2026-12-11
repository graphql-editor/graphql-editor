const js = require("@eslint/js");
const tseslint = require("typescript-eslint");
const react = require("eslint-plugin-react");
const reactHooks = require("eslint-plugin-react-hooks");
const globals = require("globals");
const prettierConfig = require("eslint-config-prettier");

module.exports = tseslint.config(
  {
    ignores: [
      "**/lib/**",
      "**/node_modules/**",
      "**/out/**",
      "**/dist/**",
      "**/*.js",
      "bdd/**",
      "bddx/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      // Conservative policy for Batch E1: `any` and unused-expression patterns
      // are pervasive; downgraded to warn so this round stays toolchain-only.
      "@typescript-eslint/no-explicit-any": "warn",
      // The `cond && handler()` short-circuit pattern appears in 25 places
      // across 10 files; rewriting them is a refactor, not a toolchain fix.
      "@typescript-eslint/no-unused-expressions": "warn",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    ...react.configs.flat.recommended,
    rules: {
      ...react.configs.flat.recommended.rules,
      "react/display-name": "off",
      // TypeScript provides prop validation; the runtime prop-types rule is
      // not applicable to TS components.
      "react/prop-types": "off",
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  {
    // Sandbox demo apps: entry points are webpack-loaded functions with
    // lowercase names that are actually rendered as components (so the
    // component-name heuristic in rules-of-hooks false-positives), and
    // index.tsx legitimately uses require() to register demo apps.
    files: ["packages/sandbox/**/*.{ts,tsx}"],
    rules: {
      "react-hooks/rules-of-hooks": "warn",
      "@typescript-eslint/no-require-imports": "warn",
      "no-irregular-whitespace": "warn",
      "no-useless-escape": "warn",
    },
  },
  prettierConfig
);
