import type { Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { isDecimalIntegerNumericToken, isTokenOnSameLine } from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { getTokenIndex } from '#utils/token-index'

type SupportedNode = Tree.MemberExpression | Tree.MetaProperty | Tree.TSQualifiedName | Tree.TSImportType | Tree.JSXMemberExpression

export default createRule<RuleOptions, MessageIds>({
  name: 'dot-location',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce consistent newlines before and after dots',
    },
    languages: ['js/js'],
    fixable: 'code',
    schema: [
      {
        type: 'string',
        enum: ['object', 'property'],
      },
    ],
    defaultOptions: ['property'],
    messages: {
      expectedDotAfterObject: 'Expected dot to be on same line as object.',
      expectedDotBeforeProperty: 'Expected dot to be on same line as property.',
    },
  },
  create(context, [config]) {
    const onObject = config === 'object'

    const sourceCode = context.sourceCode
    const tokenIndex = getTokenIndex(sourceCode)

    function getProperty(node: SupportedNode) {
      if (node.type === 'TSImportType')
        return node.qualifier

      if (node.type === 'TSQualifiedName')
        return node.right

      return node.property
    }

    /** Reports if the dot between object and property is on the correct location. */
    function checkDotLocation(node: SupportedNode) {
      if (node.loc.start.line === node.loc.end.line)
        return

      const property = getProperty(node)
      if (!property)
        return

      const dotToken = tokenIndex.getTokenBefore(property)

      if (!dotToken)
        return

      if (onObject) {
        // `obj` expression can be parenthesized, but those paren tokens are not a part of the `obj` node.
        const tokenBeforeDot = tokenIndex.getTokenBefore(dotToken)

        if (tokenBeforeDot && !isTokenOnSameLine(tokenBeforeDot, dotToken)) {
          context.report({
            node,
            loc: dotToken.loc,
            messageId: 'expectedDotAfterObject',
            * fix(fixer) {
              if (dotToken.value.startsWith('.') && isDecimalIntegerNumericToken(tokenBeforeDot))
                yield fixer.insertTextAfter(tokenBeforeDot, ` ${dotToken.value}`)
              else
                yield fixer.insertTextAfter(tokenBeforeDot, dotToken.value)

              yield fixer.remove(dotToken)
            },
          })
        }
      }
      else if (!isTokenOnSameLine(dotToken, property)) {
        context.report({
          node,
          loc: dotToken.loc,
          messageId: 'expectedDotBeforeProperty',
          * fix(fixer) {
            yield fixer.remove(dotToken)
            yield fixer.insertTextBefore(property, dotToken.value)
          },
        })
      }
    }

    return {
      MemberExpression(node) {
        // obj['foo']
        if (node.computed)
          return

        checkDotLocation(node)
      },
      MetaProperty: checkDotLocation,
      JSXMemberExpression: checkDotLocation,
      TSQualifiedName: checkDotLocation,
      TSImportType: checkDotLocation,
    }
  },
})
