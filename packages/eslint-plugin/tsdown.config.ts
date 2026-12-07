import { env } from 'node:process'
import { codecovRollupPlugin } from '@codecov/rollup-plugin'
import { defineConfig } from 'tsdown'
import pkg from './package.json' with { type: 'json' }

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
