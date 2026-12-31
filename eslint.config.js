import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
      prettier,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      // Context providers export a hook next to the component; that's fine for HMR here.
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // Stacking uses the z-index tokens only (z-sticky, z-dropdown…; src/styles/tokens.css).
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/(^|[\\s:])-?z-(\\d|\\[)/]',
          message:
            'Use a z-index token (z-sticky, z-dropdown, z-drawer…) instead of a numeric z-* class.',
        },
        {
          selector: 'TemplateElement[value.raw=/(^|[\\s:])-?z-(\\d|\\[)/]',
          message:
            'Use a z-index token (z-sticky, z-dropdown, z-drawer…) instead of a numeric z-* class.',
        },
      ],
    },
  },
);
