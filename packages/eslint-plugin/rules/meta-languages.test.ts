import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import css from '@eslint/css'
import { ESLint, Linter } from 'eslint'
import { describe, expect, it } from 'vitest'
import { configs } from '../configs'
import rules from './index'

// Rules that are not restricted to the JavaScript language in this pass:
// - eol-last, linebreak-style and no-trailing-spaces already support
//   other languages (see their CSS/Markdown/JSON tests)
// - list-style also supports JSON
// - max-len, no-tabs, no-multiple-empty-lines and
//   no-mixed-spaces-and-tabs are generic text rules whose language
//   support still needs to be classified
// They keep no `meta.languages` for now, which ESLint treats as
// supporting every language, until they are classified in a follow-up.
const notYetRestricted = new Set([
  'eol-last',
  'linebreak-style',
  'list-style',
  'max-len',
  'no-mixed-spaces-and-tabs',
  'no-multiple-empty-lines',
  'no-tabs',
  'no-trailing-spaces',
])

// `meta.languages` is enforced since ESLint 10.2.0. Older versions
// ignore it, so only the declaration itself can be asserted there.
const [eslintMajor, eslintMinor] = Linter.version.split('.').map(Number)
const enforcesMetaLanguages = eslintMajor > 10 || (eslintMajor === 10 && eslintMinor >= 2)

describe('meta.languages', () => {
  it('declares js/js for JavaScript/TypeScript-only rules', () => {
    for (const [name, rule] of Object.entries(rules)) {
      if (notYetRestricted.has(name))
        expect(rule.meta?.languages, name).toBeUndefined()
      else
        expect(rule.meta?.languages, name).toEqual(['js/js'])
    }
  })

  it('still runs a js/js rule on JavaScript', () => {
    const linter = new Linter()
    const messages = linter.verify('const a = 1', [
      {
        files: ['**/*.js'],
        plugins: {
          '@stylistic': { rules },
        },
        rules: {
          '@stylistic/semi': 'error',
        },
      },
    ], { filename: 'a.js' })

    expect(messages).toHaveLength(1)
    expect(messages[0].ruleId).toBe('@stylistic/semi')
  })

  it.skipIf(!enforcesMetaLanguages)('rejects a js/js rule enabled for another language', () => {
    const linter = new Linter()

    expect(() => linter.verify('a { color: red; }', [
      {
        files: ['**/*.css'],
        plugins: {
          css,
          '@stylistic': { rules },
        },
        language: 'css/css',
        rules: {
          '@stylistic/indent': 'error',
        },
      },
    ], { filename: 'a.css' })).toThrow('do not support the language "css/css"')
  })

  it('still runs an unrestricted rule on another language', () => {
    const linter = new Linter()
    const messages = linter.verify('a { color: red; }', [
      {
        files: ['**/*.css'],
        plugins: {
          css,
          '@stylistic': { rules },
        },
        language: 'css/css',
        rules: {
          '@stylistic/eol-last': 'error',
        },
      },
    ], { filename: 'a.css' })

    expect(messages).toHaveLength(1)
    expect(messages[0].ruleId).toBe('@stylistic/eol-last')
  })
})

describe('presets', () => {
  const presets = () => [
    ['recommended', configs.recommended],
    [
      'customize',
      configs.customize(),
    ],
    ['all', configs.all],
  ] as const

  it('keeps customize returning a single config object', () => {
    const config = configs.customize()

    expect(Array.isArray(config)).toBe(false)
    expect(config.plugins?.['@stylistic']).toBeDefined()
    expect(config.rules?.['@stylistic/semi']).toBeDefined()
    expect(config.files).toBeUndefined()
    expect(config.ignores).toEqual([
      '**/*.css',
      '**/*.json',
      '**/*.jsonc',
      '**/*.json5',
      '**/*.md',
    ])
  })

  it('gives each preset its own ignores array', () => {
    const customized = configs.customize()

    expect(customized.ignores).not.toBe(configs.recommended.ignores)
    expect(customized.ignores).not.toBe(configs.all.ignores)
    expect(configs.recommended.ignores).not.toBe(configs.all.ignores)
  })

  it.each(presets())('%s does not throw when CSS is linted in the same config', (_name, preset) => {
    const linter = new Linter()
    const messages = linter.verify('a { color: red; }', [
      preset,
      {
        files: ['**/*.css'],
        plugins: { css },
        language: 'css/css',
        rules: {
          '@stylistic/spaced-comment': 'off',
        },
      },
    ], { filename: 'a.css' })

    expect(messages).toEqual([])
  })

  // The preset exclusion is by extension, so JSON parsed as
  // JavaScript (for example through jsonc-eslint-parser) is
  // skipped too, rather than throwing for the @eslint/json
  // language. A separate block that registers the plugin again
  // re-enables the rules for those files.
  it('skips JSON files, and a separate block can re-enable rules for them', () => {
    const linter = new Linter()
    // Parenthesised so the content also parses as JavaScript,
    // standing in for a JSON parser configured by the user.
    const code = '({ "a": 1 })'

    const skipped = linter.verify(code, [
      configs.recommended,
      {
        files: ['**/*.json'],
      },
    ], { filename: 'a.json' })
    expect(skipped.map(message => message.ruleId)).not.toContain('@stylistic/eol-last')

    const reEnabled = linter.verify(code, [
      configs.recommended,
      {
        files: ['**/*.json'],
        plugins: {
          '@stylistic': configs.recommended.plugins!['@stylistic'],
        },
        rules: {
          '@stylistic/eol-last': 'error',
        },
      },
    ], { filename: 'a.json' })
    expect(reEnabled.map(message => message.ruleId)).toContain('@stylistic/eol-last')
  })

  it.each([
    'a.js',
    'a.jsx',
    'a.mjs',
    'a.cjs',
    'a.ts',
    'a.tsx',
    'a.mts',
    'a.cts',
    'a.svelte',
    'a.astro',
  ])(
    'recommended still lints %s',
    (filename) => {
      const linter = new Linter()
      // The empty block stands in for the user's own parser config
      // for this extension, which is what makes the file lintable.
      const messages = linter.verify('const a = 1;', [
        configs.recommended,
        {
          files: [`**/*${filename.slice(filename.indexOf('.'))}`],
        },
      ], { filename })

      expect(messages.map(message => message.ruleId)).toContain('@stylistic/semi')
    },
  )

  it.each(presets())('%s does not add files to the lint run', async (_name, preset) => {
    const dir = await mkdtemp(join(tmpdir(), 'eslint-stylistic-presets-'))
    try {
      await writeFile(join(dir, 'c.js'), 'const a = 1\n')
      await writeFile(join(dir, 'b.ts'), 'const a: number = 1\n')
      await writeFile(join(dir, 'A.vue'), '<script>const a = 1</script>\n')

      const eslint = new ESLint({
        cwd: dir,
        overrideConfig: [preset],
        overrideConfigFile: true,
      })
      const results = await eslint.lintFiles('.')

      expect(results.map(result => basename(result.filePath))).toEqual(['c.js'])
    }
    finally {
      await rm(dir, { force: true, recursive: true })
    }
  })

  it('unrestricted rules can still be enabled for other languages separately', () => {
    const linter = new Linter()
    const messages = linter.verify('a { color: red; }', [
      configs.recommended,
      {
        files: ['**/*.css'],
        plugins: {
          css,
          '@stylistic': { rules },
        },
        language: 'css/css',
        rules: {
          '@stylistic/eol-last': 'error',
        },
      },
    ], { filename: 'a.css' })

    expect(messages.map(message => message.ruleId)).toEqual(['@stylistic/eol-last'])
  })
})
