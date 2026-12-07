import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";

export default tseslint.config(
  { ignores: ["dist/", "coverage/", "node_modules/", "scripts/"] },
  {
    files: ["src/**/*.ts", "test/**/*.ts", "test/**/*.tsx"],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ["src/**/*.ts", "test/**/*.ts", "test/**/*.tsx"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", ignoreRestSiblings: true },
      ],
    },
  },
);