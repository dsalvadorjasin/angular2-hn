import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    { ignores: ['dist/**', 'playwright-report/**', 'test-results/**'] },
    {
        files: ['src/**/*.{ts,tsx}', 'tests/**/*.ts', '*.ts', 'pwa/**/*.ts'],
        extends: [js.configs.recommended, ...tseslint.configs.recommended],
        plugins: { 'react-hooks': reactHooks },
        rules: reactHooks.configs.recommended.rules,
    },
    {
        files: ['public/ngsw-worker.js', 'eslint.config.js'],
        ...js.configs.recommended,
        languageOptions: { globals: { self: 'readonly', caches: 'readonly' } },
    },
);
