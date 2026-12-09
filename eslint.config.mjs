import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      complexity: ["warn", 10],
      "max-lines-per-function": ["warn", { max: 70, skipBlankLines: true, skipComments: true }],
      "max-depth": ["warn", 3],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "id-length": ["warn", { min: 2, exceptions: ["_", "i", "x", "y"] }],
      eqeqeq: "error",
      "prefer-const": "error",
    },
  },
  { files: ["scripts/**/*.mjs"], rules: { "no-console": "off" } },
  { ignores: [".next/**", "coverage/**", "node_modules/**", "next-env.d.ts"] },
];

export default config;
