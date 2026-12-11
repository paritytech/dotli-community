// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import solid from 'eslint-plugin-solid';
import storybook from 'eslint-plugin-storybook';
import turboPlugin from 'eslint-plugin-turbo';
import tseslint from 'typescript-eslint';
import { defineConfig } from 'eslint/config';

import { featureTestFiles, storyFiles, testOnlyFiles } from './testFiles.js';

export { featureBoundaries } from './featureBoundaries.js';

// eslint-plugin-solid types its rules against the ESLint 8 rule API, which
// ESLint 10's `Plugin` type rejects. The rules themselves run under ESLint 10.
const solidPlugin = /** @type {import("eslint").ESLint.Plugin} */ (/** @type {unknown} */ (solid));

// The plugin's configs type `files` as possibly undefined, which `exactOptionalPropertyTypes` rejects. They are
// ordinary flat-config objects.
const storybookRecommended = /** @type {import("eslint").Linter.Config[]} */ (
  /** @type {unknown} */ (storybook.configs['flat/recommended'])
);

const tsExtensionImport = {
  regex: '^\\.{1,2}/.*\\.tsx?$',
  message: 'Import the `.js` path. Only files Node loads directly, such as vite.config.ts, use `.ts`.',
};

const testOnlyMessage = 'Test-only. Import it from specs and tests, never from shipped code.';

// A package's `./testing` entry and its sub-paths, such as `@dotli/metrics/testing/setup`.
const testingEntryImport = { regex: '^@dotli/[^/]+/testing(/.*)?$', message: testOnlyMessage };

const testOnlyModuleImport = {
  regex: '^\\.{1,2}/(.*/)?(testing/.*|[^/]+\\.(spec|fake))(\\.js)?$',
  message: testOnlyMessage,
};

// What shipped code may not import.
const shippedImportPatterns = [tsExtensionImport, testingEntryImport, testOnlyModuleImport];

// Shared fixtures that drive a page, which functional tests run under happy-dom and story plays in a real browser.
const domTestingFiles = ['**/src/testing/**/*.dom.ts', '**/src/testing/**/*.dom.tsx'];

// Story fixtures and frames. Only stories import them, and they run in the browser with them.
const storyFixtureFiles = ['**/src/testing/stories/**/*.ts', '**/src/testing/stories/**/*.tsx'];

// Stories reach their package's story fixtures by path, and other test code only through a `./testing` entry.
const storyTestOnlyModuleImport = {
  regex: '^\\.{1,2}/(.*/)?(testing/(?!stories/).*|[^/]+\\.(spec|fake))(\\.js)?$',
  message: testOnlyMessage,
};

const storyImportPatterns = [tsExtensionImport, storyTestOnlyModuleImport];

const noDomMessage =
  "Unit specs run under Node with no DOM. Test a component with a story play, or DOM wiring with a functional test in tests/ or in a feature's __tests__ folder.";

const domToolingImports = {
  patterns: [
    tsExtensionImport,
    {
      group: [
        'happy-dom',
        'happy-dom/*',
        '@happy-dom/*',
        'jsdom',
        'jsdom/*',
        '@testing-library/*',
        '@solidjs/testing-library',
      ],
      message: noDomMessage,
    },
  ],
};

const domGlobals = [
  'document',
  'window',
  'self',
  'navigator',
  'location',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'matchMedia',
  'getComputedStyle',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'ResizeObserver',
  'MutationObserver',
  'IntersectionObserver',
  'customElements',
  'HTMLElement',
];

/**
 * The syntax every package refuses. A package that adds its own `no-restricted-syntax` selectors spreads these first,
 * since its rule replaces this one.
 */
export const restrictedSyntax = [
  {
    // A genuinely safe swallow takes an eslint-disable with a one-line reason, so it gets reviewed.
    selector: 'CatchClause > BlockStatement[body.length=0]',
    message:
      "Silent catch {} is forbidden. Either rethrow with `{ cause: err }`, or report it through the feature's reporter (`report.defect` or `report.expected`).",
  },
  {
    selector:
      "NewExpression[callee.name='Error'] BinaryExpression[operator='+'] MemberExpression[property.name='message']",
    message:
      "Do not wrap errors by concatenating `err.message`. Use `new Error('msg', { cause: err })` so `.cause` survives.",
  },
  {
    selector:
      'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name=/_(FAILURE|TIMEOUT|RETRY|RETRIES)$/]',
    message:
      'Parallel _FAILURE / _TIMEOUT / _RETRY metric constants are forbidden. Use one name + `{ outcome, reason }`.',
  },
  {
    selector: "CallExpression[callee.property.name='forEach']",
    message: 'Loop with `for...of`, which supports `break`, `continue`, `return` and `await`.',
  },
  {
    selector: 'ForInStatement',
    message: 'Loop with `for...of` over `Object.keys` or `Object.entries`. `for...in` walks prototype keys.',
  },
  {
    selector: 'TSEnumDeclaration',
    message: 'Model a closed set as a string literal union.',
  },
  {
    selector: 'ExportAllDeclaration',
    message: 'List every public name. The barrel is the package API, readable in one place.',
  },
  {
    selector:
      ':matches(Program, ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator[init.type=/^(ArrowFunctionExpression|FunctionExpression)$/]:not([id.typeAnnotation])',
    message:
      'A top-level function is a `function` declaration, so the file reads top-down. An arrow typed by its variable, such as a handler of a declared type, may stay.',
  },
  {
    selector: "TSIndexedAccessType[objectType.type='TSTypeQuery'][indexType.type='TSNumberKeyword']",
    message: 'Write the union first and type the list by it. Never derive a union from an `as const` list.',
  },
  {
    selector: ':function > ObjectPattern.params[properties.length=1] > RestElement',
    message: 'Destructure the params you read, or take the object whole. Copying it with `{ ...params }` hides both.',
  },
];

export const config = defineConfig([
  js.configs.recommended,
  eslintConfigPrettier,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  ...storybookRecommended,
  {
    plugins: {
      turbo: turboPlugin,
    },
    rules: {
      'turbo/no-undeclared-env-vars': 'warn',
    },
  },
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/require-await': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/strict-boolean-expressions': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-unnecessary-condition': 'error',
      '@typescript-eslint/prefer-nullish-coalescing': 'error',
      '@typescript-eslint/prefer-optional-chain': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/consistent-type-exports': 'error',
      'max-params': 'off',
      '@typescript-eslint/max-params': ['error', { max: 3 }],
      // `modified` counts a whole `switch` as one branch, so a mapping over a union is not split to please the count.
      complexity: ['error', { max: 12, variant: 'modified' }],
      'no-console': 'error',
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
      'no-throw-literal': 'error',
      curly: ['error', 'all'],

      'no-restricted-syntax': ['error', ...restrictedSyntax],
    },
  },
  {
    // `allowImportingTsExtensions` is on for the files Node loads directly, so tsc alone would not catch a stray `.ts`.
    rules: {
      'no-restricted-imports': ['error', { patterns: [tsExtensionImport] }],
    },
  },
  {
    // Shipped code never reaches test-only modules. The recorder replaces the bound Sentry, so shipped code that
    // reached it would drop every metric. An app's functional and end-to-end tests in `__tests__` never ship.
    files: ['**/src/**/*.ts', '**/src/**/*.tsx'],
    ignores: featureTestFiles,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: shippedImportPatterns,
        },
      ],
    },
  },
  {
    // Named exports only. Stories, and the entries a tool loads by its default export, turn this off.
    files: ['**/src/**/*.ts', '**/src/**/*.tsx'],
    ignores: storyFiles,
    rules: {
      'no-restricted-exports': ['error', { restrictDefaultExports: { direct: true, named: true, defaultFrom: true } }],
    },
  },
  {
    // Stories never ship and their plays are tests, so they may reach `./testing` entries such as the store reset.
    files: storyFiles,
    rules: {
      'no-restricted-imports': ['error', { patterns: storyImportPatterns }],
    },
  },
  {
    // Copy changes with wording and is no contract, so a play asserts the role or state a user acts on.
    files: storyFiles,
    rules: {
      'no-restricted-properties': [
        'error',
        {
          property: 'toHaveTextContent',
          message:
            'A play asserts the role or state a user acts on, never copy. Query by role and name instead, such as `getByRole` with `name`.',
        },
      ],
      // A long story file usually restates states. Only a warning, since length alone is no defect.
      'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['**/vite.config.ts'],
    rules: {
      'no-restricted-imports': 'off',
    },
  },
  {
    // Shipped code logs through `log.*`, so DEBUG gating and Sentry breadcrumbs apply. Build scripts and configs may
    // still warn or fail to the terminal.
    ignores: ['**/src/**'],
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Test doubles and best-effort Playwright steps are deliberate no-ops. A test's helpers and table rows take their
    // inputs positionally.
    files: ['tests/**/*.ts', 'tests/**/*.tsx', ...featureTestFiles],
    rules: {
      'no-console': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/max-params': 'off',
    },
  },
  {
    // Test-only files in src get the test relaxations, may import `./testing` entries, and refuse DOM tooling.
    files: testOnlyFiles,
    // A functional or end-to-end spec in `__tests__` is no unit spec, though it ends in `.spec.ts`.
    ignores: featureTestFiles,
    rules: {
      'no-console': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/max-params': 'off',
      'no-restricted-imports': ['error', domToolingImports],
      'no-restricted-globals': ['error', ...domGlobals.map(name => ({ name, message: noDomMessage }))],
      // `globalThis.document` reaches the same globals past the rule above.
      'no-restricted-properties': [
        'error',
        ...domGlobals.map(property => ({ object: 'globalThis', property, message: noDomMessage })),
      ],
    },
  },
  {
    // No unit spec runs these, so they may read the DOM. A spec that called one would fail under Node.
    files: [...domTestingFiles, ...storyFixtureFiles],
    rules: {
      'no-restricted-globals': 'off',
      'no-restricted-properties': 'off',
    },
  },
  {
    // `.astro` holds the types Astro generates for a site (apps/host). Playwright writes its run output under
    // `test-results`, which a lint during a run would otherwise parse.
    ignores: ['dist/**', 'node_modules/**', '.astro/**', '**/test-results/**', '**/playwright-report/**'],
  },
  {
    files: ['**/*.tsx'],
    plugins: { solid: solidPlugin },
    rules: {
      ...solid.configs['flat/typescript'].rules,
    },
  },
]);

/**
 * For `importBans` in a zone of files that run where the runtime network config never arrives, such as the protocol
 * worker, which serves every tab. They import `@dotli/config/fixed`, never the bare entry, whose overridable readers
 * would miss the overrides.
 */
export const fixedConfigOnly = {
  regex: '^@dotli/config$',
  message:
    'Import @dotli/config/fixed. The runtime config never reaches this file, so a reader of the overridable fields would miss its overrides.',
};

/**
 * A `no-restricted-syntax` entry that refuses `import()` of a module whose name matches `pattern`, which
 * `no-restricted-imports` never checks. The selector syntax ends a regex at its first `/`, so `pattern` matches a
 * scope's slash with `.` instead. A package spreads `restrictedSyntax` first, since its rule replaces the base one.
 *
 * @param {string} pattern
 * @param {string} message
 * @returns {{ selector: string, message: string }}
 */
export function dynamicImportBan(pattern, message) {
  if (pattern.includes('/')) {
    throw new Error(`dynamicImportBan: write the slash in ${pattern} as "."`);
  }
  return { selector: `ImportExpression[source.value=/${pattern}/]`, message };
}

/**
 * A ban for `importBans` that refuses every `@dotli/*`, `@config/*` and `@parity/*` import but the `allowed`
 * packages, so a package's layer is the list it may import. An allowed package keeps its subpaths, such as `/testing`.
 *
 * @param {string[]} allowed
 * @param {string} message
 * @returns {{ group: string[], message: string }}
 */
export function onlyAllowedScopes(allowed, message) {
  return {
    group: ['@dotli/*', '@config/*', '@parity/*', ...allowed.map(name => `!${name}`)],
    message,
  };
}

/**
 * Bans imports that cross a package's layer, on top of what `config` bans. Each ban is a gitignore-style `group` of
 * import paths, or a `regex` of them, with the reason as its `message`. With `allowImportNames`, the ban refuses only
 * the other names imported from a matching path. The files match relative to the package's own config, so the package
 * spreads this after `config`. With `within`, the bans hold only in files that also match one of its globs. Spread after
 * the package's own bans, a zone repeats them, since the zone's rule replaces theirs.
 *
 * @param {(({ group: string[] } | { regex: string }) & { message: string, allowImportNames?: string[], allowTypeImports?: boolean })[]} bans
 * @param {string[]} [within]
 */
export function importBans(bans, within) {
  /** @param {string[]} globs */
  const scoped = globs => (within === undefined ? globs : globs.flatMap(glob => within.map(zone => [glob, zone])));
  return defineConfig([
    {
      files: scoped(['**/*.ts', '**/*.tsx', '**/*.js']),
      // Node loads a Vite config directly, so it imports `.ts` files.
      ignores: ['**/vite.config.ts'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [tsExtensionImport, ...bans] }],
      },
    },
    {
      files: scoped(['**/src/**/*.ts', '**/src/**/*.tsx']),
      rules: {
        'no-restricted-imports': ['error', { patterns: [...shippedImportPatterns, ...bans] }],
      },
    },
    {
      files: scoped(storyFiles),
      rules: {
        'no-restricted-imports': ['error', { patterns: [...storyImportPatterns, ...bans] }],
      },
    },
    {
      files: scoped(testOnlyFiles),
      rules: {
        'no-restricted-imports': ['error', { patterns: [...domToolingImports.patterns, ...bans] }],
      },
    },
  ]);
}
