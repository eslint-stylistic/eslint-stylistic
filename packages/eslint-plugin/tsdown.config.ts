import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { env } from 'node:process'
import { codecovRollupPlugin } from '@codecov/rollup-plugin'
import { defineConfig } from 'tsdown'
import pkg from './package.json' with { type: 'json' }

function getRuleSubpathEntries(): Array<{ fileName: string, ruleKey: string }> {
  const rulesIndex = readFileSync(join(import.meta.dirname, 'rules/index.ts'), 'utf8')
  const importMap = new Map<string, string>()
  for (const match of rulesIndex.matchAll(/^import\s+(\w+)\s+from\s+'\.\/([^/]+)\//gm))
    importMap.set(match[1], match[2])

  const entries: Array<{ fileName: string, ruleKey: string }> = []
  for (const match of rulesIndex.matchAll(/^\s+'([^']+)':\s+(\w+),/gm)) {
    const fileName = importMap.get(match[2])
    if (fileName)
      entries.push({ fileName, ruleKey: match[1] })
  }
  return entries
}

export default defineConfig([
  {
    entry: './src/index.ts',
    dts: false,
    hash: false,
    minify: 'dce-only',
    fixedExtension: false,
    exports: {
      customExports: exports => ({
        ...exports,
        '.': {
          types: './dist/dts/index.d.ts',
          import: './dist/index.js',
          default: './dist/index.js',
        },
        './define-config-support': {
          types: './dist/dts/define-config-support.d.ts',
        },
        './rule-options': {
          types: './dist/dts/rule-options.d.ts',
        },
        './rules/*': './dist/rules/*',
      }),
    },
    deps: {
      onlyBundle: [
        'escape-string-regexp',
      ],
    },
    outputOptions: {
      comments: false,
    },
    plugins: [
      codecovRollupPlugin({
        enableBundleAnalysis: env.CODECOV_TOKEN !== undefined,
        bundleName: pkg.name,
        uploadToken: env.CODECOV_TOKEN,
        gitService: 'github',
      }),
      {
        name: 'emit-deprecated-rule-subpaths',
        closeBundle() {
          const rulesDir = join(import.meta.dirname, 'dist/rules')
          mkdirSync(rulesDir, { recursive: true })
          for (const { fileName, ruleKey } of getRuleSubpathEntries()) {
            const code = [
              `import { env } from 'node:process'`,
              `import plugin from '../index.js'`,
              ``,
              `if (!env.TEST)`,
              `  console.warn('[@stylistic/eslint-plugin]: Importing from "@stylistic/eslint-plugin/rules/${fileName}.js" is deprecated. Please import from "@stylistic/eslint-plugin" and access \`plugin.rules["${ruleKey}"]\` instead.')`,
              ``,
              `/** @deprecated Import from \`@stylistic/eslint-plugin\` and access \`plugin.rules['${ruleKey}']\` instead. */`,
              `const rule = plugin.rules['${ruleKey}']`,
              `export { rule as default, rule as t }`,
              ``,
            ].join('\n')
            writeFileSync(join(rulesDir, `${fileName}.js`), code)
          }
        },
      },
    ],
  },
  {
    entry: [
      './dts/index.d.ts',
      './dts/define-config-support.d.ts',
      './dts/rule-options.d.ts',
    ],
    tsconfig: 'tsconfig.dts.json',
    fixedExtension: false,
    dts: {
      dtsOnly: true,
    },
    hash: false,
    outDir: 'dist/dts',
    plugins: [
      {
        name: 'strip-comments',
        renderChunk(code) {
          return code
            .replace(/\/\* .*? \*\//g, '')
            .replace(/\n{3,}/g, '\n\n')
        },
      },
    ],
  },
])
