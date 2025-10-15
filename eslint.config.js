import js from '@eslint/js'
import vue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'
import vueTsConfig from '@vue/eslint-config-typescript'

export default tseslint.config(
  {
    ignores: ['dist', 'node_modules']
  },
  js.configs.recommended,
  ...vue.configs['flat/recommended'],
  ...vueTsConfig({
    extends: [],
    files: ['**/*.ts', '**/*.tsx', '**/*.vue']
  }),
  {
    rules: {
      'vue/multi-word-component-names': 'off',
      'vue/no-mutating-props': 'warn',
      'no-console': ['warn', { allow: ['warn', 'error'] }]
    }
  }
)
