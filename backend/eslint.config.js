import js from "@eslint/js";
export default [js.configs.recommended, { files: ["src/**/*.js", "test/**/*.js"], languageOptions: { globals: { process: "readonly", console: "readonly", setTimeout: "readonly", clearTimeout: "readonly", fetch: "readonly" } }, rules: { "no-unused-vars": ["error", { argsIgnorePattern: "^_" }] } }];
