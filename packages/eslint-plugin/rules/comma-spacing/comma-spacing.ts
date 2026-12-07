import type { Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import {
  AST_TOKEN_TYPES,
  isCommaToken,
} from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { getTokenIndex } from '#utils/token-index'

export default createRule<RuleOptions, MessageIds>({
  name: 'comma-spacing',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce consistent spacing before and after commas',
    },
    fixable: 'whitespace',
    schema: [
      {
        type: 'object',
        properties: {
          before: {
            type: 'boolean',
          },
          after: {
            type: 'boolean',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      {
        before: false,
        after: true,
      },
    ],
    messages: {
      unexpected: `There should be no space {{loc}} ','.`,
      missing: `A space is required {{loc}} ','.`,
    },
  },
  create(context, [options]) {
    const sourceCode = context.sourceCode
    if (!sourceCode.text.includes(','))
      return {}

    const { before: spaceBefore, after: spaceAfter } = options!
    const tokenIndex = getTokenIndex(sourceCode)
    const tokensAndComments = tokenIndex.tokensAndComments
    const ignoredBeforeTokens = new Set<Tree.PunctuatorToken>()
    const ignoredAfterTokens = new Set<Tree.PunctuatorToken>()

    function addNullElementsToIgnoreList(
      node: Tree.ArrayExpression | Tree.ArrayPattern,
    ): void {
      const elements = node.elements
      const len = elements.length
      if (len === 0)
        return

      // Fast path: 99.9% of arrays have no holes (null elements)
      let hasHole = false
      for (let i = 0; i < len; i++) {
        if (elements[i] == null) {
          hasHole = true
          break
        }
      }
      if (!hasHole)
        return

      let previousToken = tokenIndex.getFirstToken(node)
      for (let i = 0; i < len; i++) {
        const element = elements[i]
        let token: Token | null
        if (element == null) {
          token = tokenIndex.getTokenAfter(previousToken!)
          if (token && isCommaToken(token)) {
            ignoredBeforeTokens.add(token)
            const nextElement = elements[i + 1]
            if (nextElement == null)
              ignoredAfterTokens.add(token)
          }
        }
        else {
          token = tokenIndex.getTokenAfter(element)
        }

        previousToken = token
      }
    }

    function addTypeParametersTrailingCommaToIgnoreList(
      node: Tree.TSTypeParameterDeclaration,
    ): void {
      const paramLength = node.params.length
      if (paramLength) {
        const param = node.params[paramLength - 1]
        const afterToken = tokenIndex.getTokenAfter(param)
        if (afterToken && isCommaToken(afterToken)) {
          ignoredBeforeTokens.add(afterToken)
          ignoredAfterTokens.add(afterToken)
        }
      }
    }

    return {
      'ArrayExpression': addNullElementsToIgnoreList,
      'ArrayPattern': addNullElementsToIgnoreList,
      'TSTypeParameterDeclaration': addTypeParametersTrailingCommaToIgnoreList,

      'Program:exit': function (): void {
        const hasIgnoredBefore = ignoredBeforeTokens.size > 0
        const hasIgnoredAfter = ignoredAfterTokens.size > 0
        const len = tokensAndComments.length

        for (let i = 0; i < len; i++) {
          const token = tokensAndComments[i]
          if (token.type !== AST_TOKEN_TYPES.Punctuator || token.value !== ',')
            continue

          const commaToken = token as Tree.PunctuatorToken

          if (i > 0 && (!hasIgnoredBefore || !ignoredBeforeTokens.has(commaToken))) {
            const prevToken = tokensAndComments[i - 1]
            if (
              (prevToken.type !== AST_TOKEN_TYPES.Punctuator || prevToken.value !== ',')
              && prevToken.loc.end.line === commaToken.loc.start.line
              && spaceBefore !== (prevToken.range[1] !== commaToken.range[0])
            ) {
              context.report({
                node: commaToken,
                data: {
                  loc: 'before',
                },
                messageId: spaceBefore ? 'missing' : 'unexpected',
                fix: fixer =>
                  spaceBefore
                    ? fixer.insertTextBefore(commaToken, ' ')
                    : fixer.replaceTextRange(
                        [prevToken.range[1], commaToken.range[0]],
                        '',
                      ),
              })
            }
          }

          if (i + 1 < len && (!hasIgnoredAfter || !ignoredAfterTokens.has(commaToken))) {
            const nextToken = tokensAndComments[i + 1]
            const nextType = nextToken.type
            const nextVal = nextToken.value
            if (
              !(nextType === AST_TOKEN_TYPES.Punctuator && (nextVal === ',' || nextVal === ')' || nextVal === ']' || nextVal === '}'))
              && commaToken.loc.end.line === nextToken.loc.start.line
              && !(!spaceAfter && nextType === AST_TOKEN_TYPES.Line)
              && spaceAfter !== (commaToken.range[1] !== nextToken.range[0])
            ) {
              context.report({
                node: commaToken,
                data: {
                  loc: 'after',
                },
                messageId: spaceAfter ? 'missing' : 'unexpected',
                fix: fixer =>
                  spaceAfter
                    ? fixer.insertTextAfter(commaToken, ' ')
                    : fixer.replaceTextRange(
                        [commaToken.range[1], nextToken.range[0]],
                        '',
                      ),
              })
            }
          }
        }
      },
    }
  },
})
