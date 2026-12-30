import type { ASTNode, Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { isDecimalInteger, isOpeningBracketToken, isTokenOnSameLine } from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { safeReplaceTextBetween } from '#utils/fix'
import { getTokenIndex } from '#utils/token-index'

type SupportedNode = Tree.MemberExpression | Tree.TSIndexedAccessType | Tree.TSQualifiedName | Tree.TSImportType

export default createRule<RuleOptions, MessageIds>({
  name: 'no-whitespace-before-property',
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallow whitespace before properties',
    },
    languages: ['js/js'],
    fixable: 'whitespace',
    schema: [],
    messages: {
      unexpectedWhitespace: 'Unexpected whitespace before property {{propName}}.',
    },
  },
  create(context) {
    const sourceCode = context.sourceCode
    const tokenIndex = getTokenIndex(sourceCode)

    function reportError(descriptor: {
      node: SupportedNode
      leftToken: ASTNode | Token
      rightToken: ASTNode | Token
      propName: string
      replacementText?: string
      preventAutoFix?: () => boolean
    }) {
      const {
        node,
        leftToken,
        rightToken,
        propName,
        replacementText = '',
        preventAutoFix,
      } = descriptor

      context.report({
        node,
        messageId: 'unexpectedWhitespace',
        data: {
          propName,
        },
        fix: preventAutoFix?.()
          ? null
          : safeReplaceTextBetween(sourceCode, leftToken, rightToken, replacementText),
      })
    }

    return {
      MemberExpression(node) {
        if (!isTokenOnSameLine(node.object, node.property))
          return

        // Fast path: 99% of member expressions have no whitespace between object and property
        const gap = node.property.range[0] - node.object.range[1]
        if (!node.optional) {
          if (gap === 1)
            return
        }
        else if (!node.computed && gap === 2) {
          return
        }

        let rightToken: Token
        let leftToken: Token

        if (node.computed) {
          rightToken = tokenIndex.getTokenBeforeMatching(node.property, isOpeningBracketToken)!
          leftToken = tokenIndex.getTokenBefore(rightToken, node.optional ? 1 : 0)!
        }
        else {
          rightToken = tokenIndex.getFirstToken(node.property)!
          leftToken = tokenIndex.getTokenBefore(rightToken, 1)!
        }

        if (!tokenIndex.isSpaceBetween(leftToken, rightToken))
          return

        let replacementText = ''

        if (node.optional)
          replacementText = '?.'
        else if (!node.computed)
          replacementText = '.'

        reportError({
          node,
          leftToken,
          rightToken,
          propName: sourceCode.getText(node.property),
          replacementText,
          // If the object is a number literal, fixing it to something like 5.toString() would cause a SyntaxError.
          preventAutoFix: () => !node.computed && !node.optional && isDecimalInteger(node.object),
        })
      },
      TSIndexedAccessType(node) {
        if (node.indexType.range[0] - node.objectType.range[1] === 1)
          return

        const rightToken = tokenIndex.getTokenBeforeMatching(node.indexType, isOpeningBracketToken)!
        const leftToken = tokenIndex.getTokenBefore(rightToken)!

        if (!tokenIndex.isSpaceBetween(leftToken, rightToken))
          return

        reportError({
          node,
          leftToken,
          rightToken,
          propName: sourceCode.getText(node.indexType),
        })
      },
      TSQualifiedName(node) {
        if (node.right.range[0] - node.left.range[1] === 1)
          return

        const leftToken = node.left
        const rightToken = node.right

        if (!tokenIndex.isSpaceBetween(leftToken, rightToken))
          return

        reportError({
          node,
          leftToken,
          rightToken,
          replacementText: '.',
          propName: sourceCode.getText(node.right),
        })
      },
      TSImportType(node) {
        if (!node.qualifier)
          return

        const rightToken = node.qualifier
        const leftToken = tokenIndex.getTokenBefore(rightToken, 1)!

        if (!tokenIndex.isSpaceBetween(leftToken, rightToken))
          return

        reportError({
          node,
          leftToken,
          rightToken,
          replacementText: '.',
          propName: sourceCode.getText(node.qualifier),
        })
      },
    }
  },
})
