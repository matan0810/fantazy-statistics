import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', '**/.wrangler'] },
  js.configs.recommended,
  tseslint.configs.strict,
  tseslint.configs.stylistic,
  reactHooks.configs.flat.recommended,
  reactRefresh.configs.vite,
  {
    languageOptions: {
      globals: globals.browser,
    },
    // The site asks in a window of its own (CLAUDE.md, section 4).
    rules: { 'no-alert': 'error' },
  },
  {
    // A screen that read the built-in league would miss every result entered since.
    files: ['src/**/*.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['**/domain/league'], message: 'Use useLeague (src/league).' }] },
      ],
    },
  },
  {
    files: [
      'scripts/**',
      'tests/**',
      'worker/test/**',
      '*.config.*',
      'public/sw.js',
      'hosting/moved/sw.js',
    ],
    languageOptions: {
      globals: { ...globals.node, ...globals.serviceworker },
    },
  },
);
