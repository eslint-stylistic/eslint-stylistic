import type { StylisticCustomizeOptions } from '@stylistic/eslint-plugin'
import type { Linter } from 'eslint'
import { promises as fsp } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { x } from 'tinyexec'
import { afterAll, beforeAll, it } from 'vitest'
import { fixturesDir, runFixtureTest } from './_utils'

const targetDir = '_fixtures_eslint'

beforeAll(async () => {
  await fsp.rm(targetDir, { recursive: true, force: true })
})
afterAll(async () => {
  await fsp.rm(targetDir, { recursive: true, force: true })
})

runWithConfig('default', {})
runWithConfig('tab-quotes-semi', {
  indent: 'tab',
  quotes: 'double',
  semi: true,
})

runWithConfig('all', 'all')

runWithConfig('prettier', 'prettier')

// `input_prettier` has the same fixtures, formatted by Prettier with its default options.
// The `prettier` config should leave them unchanged, so this run has no output files.
runWithConfig('prettier-formatted', 'prettier', 'input_prettier')

function runWithConfig(name: string, configs: StylisticCustomizeOptions | string, input = 'input', ...items: Linter[]) {
  it.concurrent(name, async ({ expect }) => {
    const from = resolve(fixturesDir, input)
    const output = resolve(fixturesDir, 'output', name)
    const target = resolve(targetDir, name)

    await runFixtureTest(expect, {
      from,
      output,
      target,
      expectUnchanged: input === 'input_prettier',
      ignoreFiles: ['eslint.config.js'],
      configWriter: async (target) => {
        await fsp.writeFile(join(target, 'eslint.config.js'), `
// @eslint-disable
import stylistic from '@stylistic/eslint-plugin'
import parserTs from '@typescript-eslint/parser'
import parserVue from 'vue-eslint-parser'

export default [
  {
    files: ['**/*.?([cm])js'],
  },
  {
    files: ['**/*.?([cm])jsx', '**/*.?([cm])tsx'],
    languageOptions: {
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    }
  },
  {
    files: ['**/*.?([cm])ts'],
    languageOptions: {
      parser: parserTs,
      parserOptions: {
        sourceType: 'module',
      }
    }
  },
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: parserVue,
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
        extraFileExtensions: ['.vue'],
        parser: parserTs,
        sourceType: 'module',
      },
    }
  },
  {
    linterOptions: {
      reportUnusedDisableDirectives: false,
    },
  },
  ${
    typeof configs === 'string'
      ? `stylistic.configs['${configs}']`
      : `stylistic.configs.customize(${JSON.stringify(configs)})`
  },
  ...${JSON.stringify(items) ?? []},
  ]
  `)
      },
      lintRunner: async (target) => {
        // npx on Windows resolves `eslint` inside this fixture directory.
        const eslintBin = fileURLToPath(new URL('../../node_modules/eslint/bin/eslint.js', import.meta.url))
        await x(process.execPath, [eslintBin, '.', '--fix'], {
          nodeOptions: {
            cwd: target,
            stdio: 'pipe',
          },
          throwOnError: true,
        })
      },
    })
  }, 30_000)
}
