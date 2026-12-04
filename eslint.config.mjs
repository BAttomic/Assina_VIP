import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/*
 * Fronteiras do back-end (docs/banco-de-dados.md):
 * - Front (app, components, lib, data) não toca o banco: fala com os módulos de domínio.
 * - Um módulo só usa outro pela API pública (`@/server/modules/<outro>`), nunca por dentro
 *   (schema, repositório). Dentro do próprio módulo, imports relativos (`./`).
 */
const deepModuleImport = {
  group: ["@/server/modules/*/**"],
  message: "Use só a API pública do módulo: import … from \"@/server/modules/<modulo>\".",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/app/**", "src/components/**", "src/lib/**", "src/data/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/db", "@/server/db/**"],
              message: "Página e componente não acessam o banco: use um módulo de @/server/modules.",
            },
            deepModuleImport,
          ],
        },
      ],
    },
  },
  {
    files: ["src/server/modules/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            deepModuleImport,
            {
              group: ["../*/**", "../../modules/**"],
              message: "Um módulo não entra em outro. Use a API pública: @/server/modules/<modulo>.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
