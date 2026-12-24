import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import importX from 'eslint-plugin-import-x';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const BASE_RESTRICTED_SYNTAX = [
  { selector: 'TSEnumDeclaration', message: 'Use as const objects instead of enum.' },
  { selector: 'ExportDefaultDeclaration', message: 'Use named exports only.' },
  {
    selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
    message: 'FSEC-1: Never use dangerouslySetInnerHTML.',
  },
];

const ENV_RESTRICTED_SYNTAX = {
  selector: 'MemberExpression[object.property.name="env"][object.object.meta.name="import"]',
  message: 'ARCH-23: Read env only through shared/config/env.ts.',
};

const ROLE_CHECK_RESTRICTED_SYNTAX = {
  selector: 'BinaryExpression:has(MemberExpression[object.name="user"][property.name="role"])',
  message: 'ARCH-37: Centralise user role checks in features/auth/access.ts via useAccess().',
};

export default tseslint.config(
  { ignores: ['dist', 'src/shared/types/api.ts'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  jsxA11y.flatConfigs.strict,
  {
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      boundaries,
      'import-x': importX,
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'simple-import-sort': simpleImportSort,
    },
    settings: {
      'import-x/resolver': {
        typescript: {
          project: './tsconfig.json',
        },
      },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app/**/*', partialMatch: false },
        { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
        { type: 'shared', pattern: 'src/shared/**/*', partialMatch: false },
        { type: 'locales', pattern: 'src/locales/**/*', partialMatch: false },
        { type: 'theme', pattern: 'src/theme/**/*', partialMatch: false },
      ],
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'import-x/no-cycle': ['error', { ignoreExternal: true }],
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'app' } },
              allow: [
                { to: { element: { type: ['app', 'shared', 'locales', 'theme'] } } },
                { to: { element: { type: 'feature', internalPath: 'index.ts' } } },
              ],
            },
            {
              from: { element: { type: 'feature' } },
              allow: [
                { to: { element: { type: ['shared', 'locales'] } } },
                { to: { element: { type: 'feature', captured: { feature: '{{ from.captured.feature }}' } } } },
                { to: { element: { type: 'feature', internalPath: 'index.ts' } } },
              ],
            },
            {
              from: { element: { type: 'shared' } },
              allow: [{ to: { element: { type: 'shared' } } }],
            },
          ],
        },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-console': 'error',
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'framer-motion', message: 'MOT-1: Use motion/react instead of framer-motion.' },
            { name: 'gsap', message: 'MOT-1: GSAP is not used; use motion/react or CSS.' },
          ],
          patterns: [
            {
              group: ['@/features/*/*'],
              message: 'ARCH-13: Import other features only via their index.ts public surface.',
            },
            {
              group: ['../../*'],
              message: 'ARCH-16: Use the @/ path alias instead of ../../ chains.',
            },
          ],
        },
      ],
      'no-restricted-syntax': ['error', ...BASE_RESTRICTED_SYNTAX, ENV_RESTRICTED_SYNTAX, ROLE_CHECK_RESTRICTED_SYNTAX],
    },
  },
  {
    files: ['src/shared/config/env.ts', 'src/app/main.tsx'],
    rules: {
      'no-restricted-syntax': ['error', ...BASE_RESTRICTED_SYNTAX, ROLE_CHECK_RESTRICTED_SYNTAX],
    },
  },
  {
    files: ['src/features/auth/access.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...BASE_RESTRICTED_SYNTAX, ENV_RESTRICTED_SYNTAX],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/shared/config/env.ts', 'src/app/main.tsx', 'src/**/*.unit.test.ts'],
    rules: {
      'no-magic-numbers': ['error', { ignore: [-1, 0, 1, 2], ignoreArrayIndexes: true, ignoreDefaultValues: true }],
    },
  },
  {
    files: ['scripts/**/*.ts'],
    rules: {
      'no-magic-numbers': 'off',
      'no-console': 'off',
    },
  },
);
