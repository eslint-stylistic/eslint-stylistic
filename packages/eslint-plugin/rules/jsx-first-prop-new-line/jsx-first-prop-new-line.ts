import type { ASTNode } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { isSingleLine } from '#utils/ast'
import { createRule } from '#utils/create-rule'

export default createRule<RuleOptions, MessageIds>({
  name: 'jsx-first-prop-new-line',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce proper position of the first property in JSX',
    },
    languages: ['js/js'],
    fixable: 'code',
    schema: [
      {
        type: 'string',
        enum: [
          'always',
          'never',
          'multiline',
          'multiline-multiprop',
          'multiprop',
        ],
      },
    ],
    defaultOptions: ['multiline-multiprop'],
    messages: {
      propOnNewLine: 'Property should be placed on a new line',
      propOnSameLine: 'Property should be placed on the same line as the component declaration',
    },
  },
  create(context, [configuration]) {
    const sourceCode = context.sourceCode

    /** Get the last token of the tag name or of its type arguments */
    function getTokenBeforeProp(prop: ASTNode) {
      return sourceCode.getTokenBefore(prop)!
    }

    return {
      JSXOpeningElement(node) {
        if (
          (configuration === 'multiline' && !isSingleLine(node))
          || (configuration === 'multiline-multiprop' && !isSingleLine(node) && node.attributes.length > 1)
          || (configuration === 'multiprop' && node.attributes.length > 1)
          || (configuration === 'always')
        ) {
          node.attributes.some((decl) => {
            if (decl.loc.start.line === getTokenBeforeProp(decl).loc.end.line) {
              context.report({
                node: decl,
                messageId: 'propOnNewLine',
                fix(fixer) {
                  const tokenBefore = sourceCode.getTokenBefore(decl, { includeComments: true })!
                  return fixer.replaceTextRange([tokenBefore.range[1], decl.range[0]], '\n')
                },
              })
            }
            return true
          })
        }
        else if (
          (configuration === 'never' && node.attributes.length > 0)
          || (configuration === 'multiprop' && !isSingleLine(node) && node.attributes.length === 1)
        ) {
          const firstNode = node.attributes[0]
          const tokenBefore = getTokenBeforeProp(firstNode)
          if (tokenBefore.loc.end.line < firstNode.loc.start.line) {
            context.report({
              node: firstNode,
              messageId: 'propOnSameLine',
              fix(fixer) {
                if (sourceCode.commentsExistBetween(tokenBefore, firstNode))
                  return null

                return fixer.replaceTextRange([tokenBefore.range[1], firstNode.range[0]], ' ')
              },
            })
          }
        }
      },
    }
  },
})
