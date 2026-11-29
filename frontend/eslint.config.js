// Lint do front: recomendadas de JavaScript e TypeScript, mais as duas regras clássicas de hooks do React
// (as demais do plugin são do React Compiler, que este projeto não usa).
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  { ignores: ['dist/', 'e2e-out/', 'public/'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  { files: ['scripts/**', '*.config.*'], languageOptions: { globals: globals.node } },
  // o e2e manda funções para rodar dentro da página
  { files: ['scripts/e2e-camera.mjs'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
);
