// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    // .opencode/* is opencode's own runtime config; its plugin imports
    // '@opencode/plugin', injected by the opencode host, not by npm.
    ignores: ['dist/*', 'ios/*', 'android/*', 'targets/*', 'coverage/*', '.expo/*', '.opencode/*'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
]);
