import loguxOxlintConfig from '@logux/oxc-configs/lint'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [loguxOxlintConfig],
  rules: {
    'unicorn/consistent-function-scoping': 'off',

    'no-control-regex': 'off'
  }
})
