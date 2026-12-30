/**
 * @fileoverview Rule to flag when regex literals are not wrapped in parens
 * @author Matt DuVall <http://www.mattduvall.com>
 */

import type { MessageIds, RuleOptions } from './types'
import { createRule } from '#utils/create-rule'
import { getTokenIndex } from '#utils/token-index'

export default createRule<RuleOptions, MessageIds>({
  name: 'wrap-regex',
  meta: {
    type: 'layout',
    docs: {
      description: 'Require parenthesis around regex literals',
    },
    languages: ['js/js'],
    fixable: 'code',
    schema: [],
    messages: {
      requireParens: 'Wrap the regexp literal in parens to disambiguate the slash.',
    },
  },
  create(context) {
    const sourceCode = context.sourceCode
    if (!sourceCode.text.includes('/'))
      return {}

    const tokenIndex = getTokenIndex(sourceCode)

    return {
      Literal(node) {
        if (!('regex' in node))
          return

        const { parent } = node
        if (parent.type !== 'MemberExpression' || parent.object !== node)
          return

        const beforeToken = tokenIndex.getTokenBefore(node)
        const afterToken = tokenIndex.getTokenAfter(node)

        if (!(beforeToken && beforeToken.value === '(' && afterToken && afterToken.value === ')')) {
          context.report({
            node,
            messageId: 'requireParens',
            fix: fixer => fixer.replaceText(node, `(${sourceCode.getText(node)})`),
          })
        }
      },
    }
  },
})
