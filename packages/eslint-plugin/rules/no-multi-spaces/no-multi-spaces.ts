/**
 * @fileoverview Disallow use of multiple spaces.
 * @author Nicholas C. Zakas
 */

import type { Token } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { isCommentToken } from '#utils/ast'
import { createRule } from '#utils/create-rule'

const SPACES_WITH_TABS_RE = /[ \t]{2}/
const SPACES_ONLY_RE = / {2}/

export default createRule<RuleOptions, MessageIds>({
  name: 'no-multi-spaces',
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallow multiple spaces',
    },
    languages: ['js/js'],
    fixable: 'whitespace',
    schema: [
      {
        type: 'object',
        properties: {
          exceptions: {
            type: 'object',
            patternProperties: {
              '^([A-Z][a-z]*)+$': {
                type: 'boolean',
              },
            },
            additionalProperties: false,
          },
          ignoreEOLComments: {
            type: 'boolean',
          },
          includeTabs: {
            type: 'boolean',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      {
        ignoreEOLComments: false,
        includeTabs: true,
      },
    ],
    messages: {
      multipleSpaces: 'Multiple spaces found before \'{{displayValue}}\'.',
    },
  },
  create(context, [options]) {
    const {
      ignoreEOLComments,
      exceptions,
      includeTabs,
    } = options!

    const sourceCode = context.sourceCode
    const hasExceptions = !!exceptions && Object.keys(exceptions).some(key => exceptions[key])
    const spacesRe = includeTabs ? SPACES_WITH_TABS_RE : SPACES_ONLY_RE

    function formatReportedCommentValue(token: Token): string {
      const valueLines = token.value.split('\n')
      const value = valueLines[0]
      const formattedValue = `${value.slice(0, 12)}...`

      return valueLines.length === 1 && value.length <= 12
        ? value
        : formattedValue
    }

    return {
      Program() {
        const tokensAndComments = sourceCode.tokensAndComments
        const lastIdx = tokensAndComments.length - 1
        const text = sourceCode.text

        for (let leftIndex = 0; leftIndex < lastIdx; leftIndex++) {
          const leftToken = tokensAndComments[leftIndex]
          const rightToken = tokensAndComments[leftIndex + 1]

          // Fast path: 99%+ of adjacent tokens are separated by 0 or 1 char or are on different lines
          if (
            rightToken.range[0] - leftToken.range[1] < 2
            || leftToken.loc.end.line < rightToken.loc.start.line
          ) {
            continue
          }

          if (!spacesRe.test(text.slice(leftToken.range[1], rightToken.range[0])))
            continue

          // Ignore comments that are the last token on their line if `ignoreEOLComments` is active.
          if (
            ignoreEOLComments
            && isCommentToken(rightToken)
            && (
              leftIndex === lastIdx - 1
              || rightToken.loc.end.line < tokensAndComments[leftIndex + 2].loc.start.line
            )
          ) {
            continue
          }

          // Ignore tokens that are in a node in the "exceptions" object
          if (hasExceptions) {
            const parentNode = sourceCode.getNodeByRangeIndex(rightToken.range[0] - 1)

            if (parentNode && exceptions![parentNode.type])
              continue
          }

          let displayValue: string

          if (rightToken.type === 'Block')
            displayValue = `/*${formatReportedCommentValue(rightToken)}*/`
          else if (rightToken.type === 'Line')
            displayValue = `//${formatReportedCommentValue(rightToken)}`
          else
            displayValue = rightToken.value

          context.report({
            node: rightToken,
            loc: { start: leftToken.loc.end, end: rightToken.loc.start },
            messageId: 'multipleSpaces',
            data: { displayValue },
            fix: fixer => fixer.replaceTextRange([leftToken.range[1], rightToken.range[0]], ' '),
          })
        }
      },
    }
  },
})
