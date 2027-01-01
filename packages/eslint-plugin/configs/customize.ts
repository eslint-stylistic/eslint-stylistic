/* eslint perfectionist/sort-objects: "error" */

import type { Linter } from 'eslint'
import type { StylisticCustomizeOptions } from '../dts/options'
import type { RuleOptions } from '../dts/rule-options'
import plugin from '../src/plugin'

type Rules = Partial<{
  [K in keyof RuleOptions]: Linter.RuleSeverity | [Linter.RuleSeverity, ...RuleOptions[K]]
}>

/**
 * Files the presets skip. Most rules in the presets only support
 * the JavaScript language (`meta.languages: ['js/js']`), so enabling
 * them for every file would make ESLint throw when another language,
 * such as CSS, is linted in the same config. Excluding the known
 * non-JavaScript languages keeps parser-configured files such as
 * Vue, Svelte, Astro and MDX covered, and does not add new files
 * to the lint run the way a positive `files` glob would. Other
 * non-JavaScript languages still need excluding in the user's own
 * config. Users who want the unrestricted rules (for example
 * `eol-last`) on those languages can enable them in a separate
 * config block that registers the plugin again for those files.
 * The exclusion is by extension, so it also skips files with those
 * extensions that are parsed as JavaScript, such as JSON linted
 * through `jsonc-eslint-parser`. Keeping the exclusion avoids
 * throwing for the `@eslint/json` language instead, and those
 * users can re-enable the rules they need the same way, in a
 * separate block that registers the plugin for those files. For
 * the same reason, an override block that references
 * `@stylistic` rules without a `files` scope needs to register
 * the plugin itself if those files are linted, since the preset
 * does not register it for them.
 */
export const presetIgnores = [
  '**/*.css',
  '**/*.json',
  '**/*.jsonc',
  '**/*.json5',
  '**/*.md',
]

/**
 * A factory function to customize the recommended config
 */
export function customize(options: StylisticCustomizeOptions = {}): Linter.Config {
  const defaultPluginName = plugin.meta.namespace

  const {
    arrowParens = false,
    blockSpacing = true,
    braceStyle = 'stroustrup',
    commaDangle = 'always-multiline',
    experimental: enableExperimentalRules = false,
    indent = 2,
    jsx = true,
    pluginName = defaultPluginName,
    quoteProps = 'consistent-as-needed',
    quotes = 'single',
    semi = false,
    severity = 'error',
  } = options

  const [
    indentLevel = 2,
    indentOptions = {
      ArrayExpression: 1,
      CallExpression: { arguments: 1 },
      flatTernaryExpressions: false,
      FunctionDeclaration: { body: 1, parameters: 1, returnType: 1 },
      FunctionExpression: { body: 1, parameters: 1, returnType: 1 },
      ignoreComments: false,
      ignoredNodes: [
        'TSUnionType',
        'TSIntersectionType',
      ],
      ImportDeclaration: 1,
      MemberExpression: 1,
      ObjectExpression: 1,
      offsetTernaryExpressions: true,
      outerIIFEBody: 1,
      SwitchCase: 1,
      tabLength: indentLevel === 'tab'
        ? 4
        : indentLevel,
      VariableDeclarator: 1,
    } satisfies RuleOptions['@stylistic/indent'][1],
  ] = Array.isArray(indent)
    ? indent
    : [indent]

  let rules: Rules = {
    '@stylistic/arrow-parens': [
      severity,
      arrowParens ? 'always' : 'as-needed',
      { requireForBlockBody: true },
    ],
    '@stylistic/arrow-spacing': [
      severity,
      { after: true, before: true },
    ],
    '@stylistic/block-spacing': [
      severity,
      blockSpacing ? 'always' : 'never',
    ],
    '@stylistic/brace-style': [
      severity,
      braceStyle,
      { allowSingleLine: true },
    ],
    '@stylistic/comma-dangle': [severity, commaDangle],
    '@stylistic/comma-spacing': [
      severity,
      { after: true, before: false },
    ],
    '@stylistic/comma-style': [severity, 'last'],
    '@stylistic/computed-property-spacing': [
      severity,
      'never',
      { enforceForClassMembers: true },
    ],
    '@stylistic/dot-location': severity,
    '@stylistic/eol-last': severity,
    '@stylistic/generator-star-spacing': [
      severity,
      { after: true, before: false },
    ],
    '@stylistic/indent': [severity, indentLevel, indentOptions],
    '@stylistic/indent-binary-ops': [severity, indentLevel],
    '@stylistic/key-spacing': [
      severity,
      { afterColon: true, beforeColon: false },
    ],
    '@stylistic/keyword-spacing': [
      severity,
      { after: true, before: true },
    ],
    '@stylistic/lines-between-class-members': [
      severity,
      'always',
      { exceptAfterSingleLine: true },
    ],
    '@stylistic/list-style': severity,
    '@stylistic/max-statements-per-line': [
      severity,
      { max: 1 },
    ],
    '@stylistic/member-delimiter-style': [
      severity,
      {
        multiline: {
          delimiter: semi ? 'semi' : 'none',
          requireLast: semi,
        },
        multilineDetection: 'brackets',
        overrides: {
          interface: {
            multiline: {
              delimiter: semi ? 'semi' : 'none',
              requireLast: semi,
            },
          },
        },
        singleline: {
          delimiter: semi ? 'semi' : 'comma',
        },
      },
    ],
    '@stylistic/multiline-ternary': [severity, 'always-multiline'],
    '@stylistic/new-parens': severity,
    '@stylistic/no-extra-parens': [severity, 'functions'],
    '@stylistic/no-floating-decimal': severity,
    '@stylistic/no-mixed-operators': [
      severity,
      {
        allowSamePrecedence: true,
        groups: [
          [
            '==',
            '!=',
            '===',
            '!==',
            '>',
            '>=',
            '<',
            '<=',
          ],
          ['&&', '||'],
          ['in', 'instanceof'],
        ],
      },
    ],
    '@stylistic/no-mixed-spaces-and-tabs': severity,
    '@stylistic/no-multi-spaces': severity,
    '@stylistic/no-multiple-empty-lines': [
      severity,
      { max: 1, maxBOF: 0, maxEOF: 0 },
    ],
    '@stylistic/no-tabs': indentLevel === 'tab'
      ? 'off'
      : severity,
    '@stylistic/no-trailing-spaces': severity,
    '@stylistic/no-whitespace-before-property': severity,
    '@stylistic/operator-linebreak': [severity, 'before'],
    '@stylistic/padded-blocks': [
      severity,
      { blocks: 'never', classes: 'never', switches: 'never' },
    ],
    '@stylistic/quote-props': [severity, quoteProps],
    '@stylistic/quotes': [
      severity,
      quotes,
      { allowTemplateLiterals: 'always', avoidEscape: false },
    ],
    '@stylistic/rest-spread-spacing': [severity, 'never'],
    '@stylistic/semi': [
      severity,
      semi ? 'always' : 'never',
    ],
    '@stylistic/semi-spacing': [
      severity,
      { after: true, before: false },
    ],
    '@stylistic/space-before-blocks': [severity, 'always'],
    '@stylistic/space-before-function-paren': [
      severity,
      { anonymous: 'always', asyncArrow: 'always', named: 'never' },
    ],
    '@stylistic/space-in-parens': [severity, 'never'],
    '@stylistic/space-infix-ops': severity,
    '@stylistic/space-unary-ops': [
      severity,
      { nonwords: false, words: true },
    ],
    '@stylistic/spaced-comment': [
      severity,
      'always',
      {
        block: {
          balanced: true,
          exceptions: ['*'],
          markers: ['!'],
        },
        line: {
          exceptions: ['/', '#'],
          markers: ['/'],
        },
      },
    ],
    '@stylistic/template-curly-spacing': severity,
    '@stylistic/template-tag-spacing': [severity, 'never'],
    '@stylistic/type-annotation-spacing': [severity, {}],
    '@stylistic/type-generic-spacing': severity,
    '@stylistic/type-named-tuple-spacing': severity,
    '@stylistic/wrap-iife': [
      severity,
      'any',
      { functionPrototypeMethods: true },
    ],
    '@stylistic/yield-star-spacing': [
      severity,
      { after: true, before: false },
    ],

    ...jsx
      ? {
          '@stylistic/jsx-closing-bracket-location': severity,
          '@stylistic/jsx-closing-tag-location': severity,
          '@stylistic/jsx-curly-brace-presence': [
            severity,
            { propElementValues: 'always' },
          ],
          '@stylistic/jsx-curly-newline': severity,
          '@stylistic/jsx-curly-spacing': [severity, 'never'],
          '@stylistic/jsx-equals-spacing': severity,
          '@stylistic/jsx-first-prop-new-line': severity,
          '@stylistic/jsx-function-call-newline': [severity, 'multiline'],
          '@stylistic/jsx-indent-props': [severity, indentLevel],
          '@stylistic/jsx-max-props-per-line': [
            severity,
            { maximum: 1, when: 'multiline' },
          ],
          '@stylistic/jsx-one-expression-per-line': [
            severity,
            { allow: 'single-child' },
          ],
          '@stylistic/jsx-quotes': severity,
          '@stylistic/jsx-tag-spacing': [
            severity,
            {
              afterOpening: 'never',
              beforeClosing: 'never',
              beforeSelfClosing: 'always',
              closingSlash: 'never',
            },
          ],
          '@stylistic/jsx-wrap-multilines': [
            severity,
            {
              arrow: 'parens-new-line',
              assignment: 'parens-new-line',
              condition: 'parens-new-line',
              declaration: 'parens-new-line',
              logical: 'parens-new-line',
              prop: 'parens-new-line',
              propertyValue: 'parens-new-line',
              return: 'parens-new-line',
            },
          ],
        }
      : {},
  }

  if (enableExperimentalRules) {
    rules = {
      ...rules,
      ...jsx
        ? {
            '@stylistic/exp-jsx-props-style': severity,
            '@stylistic/jsx-first-prop-new-line': 'off',
            '@stylistic/jsx-function-call-newline': 'off',
            '@stylistic/jsx-max-props-per-line': 'off',
          }
        : {},
    }
  }

  if (pluginName !== defaultPluginName) {
    const regex = new RegExp(`^${defaultPluginName}/`)
    rules = Object.fromEntries(
      Object.entries(rules!)
        .map(([ruleName, ruleConfig]) => [
          ruleName.replace(regex, `${pluginName}/`),
          ruleConfig,
        ]),
    )
  }

  return {
    ignores: [...presetIgnores],
    plugins: {
      [pluginName]: plugin,
    },
    rules,
  } satisfies Linter.Config
}
