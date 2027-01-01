import type { MessageIds, RuleOptions } from './types'
import { createRule } from '#utils/create-rule'

export default createRule<RuleOptions, MessageIds>({
  name: 'jsx-equals-spacing',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce or disallow spaces around equal signs in JSX attributes',
    },
    languages: ['js/js'],
    fixable: 'code',
    schema: [
      {
        type: 'string',
        enum: ['always', 'never'],
      },
    ],
    defaultOptions: ['never'],
    messages: {
      noSpaceBefore: 'There should be no space before \'=\'',
      noSpaceAfter: 'There should be no space after \'=\'',
      needSpaceBefore: 'A space is required before \'=\'',
      needSpaceAfter: 'A space is required after \'=\'',
    },
  },
  create(context, [config]) {
    return {
      JSXOpeningElement(node) {
        node.attributes.forEach((attrNode) => {
          if (!(attrNode.type !== 'JSXSpreadAttribute' && attrNode.value !== null))
            return

          const sourceCode = context.sourceCode
          const equalToken = sourceCode.getTokenAfter(attrNode.name)!
          const before = sourceCode.getTokenBefore(equalToken, { includeComments: true })!
          const after = sourceCode.getTokenAfter(equalToken, { includeComments: true })!
          const spacedBefore = sourceCode.isSpaceBetween(before, equalToken)
          const spacedAfter = sourceCode.isSpaceBetween(equalToken, after)

          if (config === 'never') {
            if (spacedBefore) {
              context.report({
                node: attrNode,
                messageId: 'noSpaceBefore',
                loc: equalToken.loc.start,
                fix(fixer) {
                  if (before.type === 'Line')
                    return null
                  return fixer.removeRange([before.range[1], equalToken.range[0]])
                },
              })
            }
            if (spacedAfter) {
              context.report({
                node: attrNode,
                messageId: 'noSpaceAfter',
                loc: equalToken.loc.start,
                fix(fixer) {
                  return fixer.removeRange([equalToken.range[1], after.range[0]])
                },
              })
            }
          }
          else if (config === 'always') {
            if (!spacedBefore) {
              context.report({
                messageId: 'needSpaceBefore',
                node: attrNode,
                loc: equalToken.loc.start,
                fix(fixer) {
                  return fixer.insertTextBefore(equalToken, ' ')
                },
              })
            }
            if (!spacedAfter) {
              context.report({
                node: attrNode,
                messageId: 'needSpaceAfter',
                loc: equalToken.loc.start,
                fix(fixer) {
                  return fixer.insertTextAfter(equalToken, ' ')
                },
              })
            }
          }
        })
      },
    }
  },
})
