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

    return {
      JSXOpeningElement(node) {
        const nameNode = node.typeArguments || node.name
        const nameEnd = nameNode.range[1]

        if (
          (configuration === 'multiline' && !isSingleLine(node))
          || (configuration === 'multiline-multiprop' && !isSingleLine(node) && node.attributes.length > 1)
          || (configuration === 'multiprop' && node.attributes.length > 1)
          || (configuration === 'always')
        ) {
          node.attributes.some((decl) => {
            if (decl.loc.start.line === node.loc.start.line) {
              context.report({
                node: decl,
                messageId: 'propOnNewLine',
                fix(fixer) {
                  const comments = sourceCode.text.slice(nameEnd, decl.range[0]).trimEnd()
                  return fixer.replaceTextRange([nameEnd, decl.range[0]], `${comments}\n`)
                },
              })
            }
            return true
          })
        }
        else if (
          (configuration === 'never' && node.attributes.length > 0)
          || (configuration === 'multiprop' && !isSingleLine(node) && node.attributes.length <= 1)
        ) {
          const firstNode = node.attributes[0]
          if (node.loc.start.line < firstNode.loc.start.line) {
            context.report({
              node: firstNode,
              messageId: 'propOnSameLine',
              fix(fixer) {
                if (nameNode.loc.end.line !== node.loc.start.line || sourceCode.commentsExistBetween(nameNode, firstNode))
                  return null

                return fixer.replaceTextRange([nameEnd, firstNode.range[0]], ' ')
              },
            })
          }
        }
      },
    }
  },
})
