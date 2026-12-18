import tseslint from 'typescript-eslint'
import boundaries from 'eslint-plugin-boundaries'

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.output/**',
      '**/.vinxi/**',
      '**/routeTree.gen.ts',
      '**/drizzle/**',
      '**/coverage/**',
    ],
  },
  ...tseslint.configs.recommended,
  {
    plugins: { boundaries },
    settings: {
      'boundaries/elements': [
        { type: 'shared', pattern: 'apps/api/src/shared', partialMatch: false },
        { type: 'auth', pattern: 'apps/api/src/auth', partialMatch: false },
        { type: 'domain', pattern: 'apps/api/src/modules/*/domain', partialMatch: false },
        { type: 'application', pattern: 'apps/api/src/modules/*/application', partialMatch: false },
        {
          type: 'infrastructure',
          pattern: 'apps/api/src/modules/*/infrastructure',
          partialMatch: false,
        },
        {
          type: 'presentation',
          pattern: 'apps/api/src/modules/*/presentation',
          partialMatch: false,
        },
        { type: 'main', pattern: 'apps/api/src/main', partialMatch: false },
      ],
    },
  },
  {
    files: ['apps/api/src/**/*.ts'],
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            { from: { element: { type: 'shared' } }, allow: { to: { element: { type: 'shared' } } } },
            {
              from: { element: { type: 'auth' } },
              allow: [
                { to: { element: { type: 'auth' } } },
                { to: { element: { type: 'shared' } } },
              ],
            },
            {
              from: { element: { type: 'domain' } },
              allow: [
                { to: { element: { type: 'domain' } } },
                { to: { element: { type: 'shared' } } },
              ],
            },
            {
              from: { element: { type: 'application' } },
              allow: [
                { to: { element: { type: 'application' } } },
                { to: { element: { type: 'domain' } } },
                { to: { element: { type: 'shared' } } },
              ],
            },
            {
              from: { element: { type: 'infrastructure' } },
              allow: [
                { to: { element: { type: 'infrastructure' } } },
                { to: { element: { type: 'domain' } } },
                { to: { element: { type: 'application' } } },
                { to: { element: { type: 'shared' } } },
              ],
            },
            {
              from: { element: { type: 'presentation' } },
              allow: [
                { to: { element: { type: 'presentation' } } },
                { to: { element: { type: 'application' } } },
                { to: { element: { type: 'shared' } } },
              ],
            },
            {
              from: { element: { type: 'main' } },
              allow: [
                { to: { element: { type: 'main' } } },
                { to: { element: { type: 'shared' } } },
                { to: { element: { type: 'auth' } } },
                { to: { element: { type: 'domain' } } },
                { to: { element: { type: 'application' } } },
                { to: { element: { type: 'infrastructure' } } },
                { to: { element: { type: 'presentation' } } },
              ],
            },
          ],
        },
      ],
    },
  },
)
