import { defineConfig } from "oxlint"

export default defineConfig({
  ignorePatterns: [".next/**", "node_modules/**"],
  rules: {
    "no-unused-vars": "error",
  },
})
