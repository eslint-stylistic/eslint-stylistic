/**
 * @fileoverview Rule to flag use of a leading/trailing decimal point in a numeric literal
 * @author James Allardice
 */

import type { MessageIds, RuleOptions } from './types'
import { canTokensBeAdjacent } from '#utils/ast'
import { createRule } from '#utils/create-rule'

export default createRule<RuleOptions, MessageIds>({
  name: 'no-floating-decimal',
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallow leading or trailing decimal points in numeric literals',
    },
    languages: ['js/js'],
    fixable: 'code',
    schema: [],
    messages: {
      leading: 'A leading decimal point can be confused with a dot.',
      trailing: 'A trailing decimal point can be confused with a dot.',
    },
  },
  create(context) {
    const sourceCode = context.sourceCode
    if (!sourceCode.text.includes('.'))
      return {}

    return {
      Literal(node) {
        if (typeof node.value !== 'number')
          return

        const raw = node.raw
        if (raw.charCodeAt(0) === 46) {
          context.report({
            node,
            messageId: 'leading',
            fix(fixer) {
              const tokenBefore = sourceCode.getTokenBefore(node)
              const needsSpaceBefore = tokenBefore
                && tokenBefore.range[1] === node.range[0]
                && !canTokensBeAdjacent(tokenBefore, `0${raw}`)

              return fixer.insertTextBefore(node, needsSpaceBefore ? ' 0' : '0')
            },
          })
        }
        if (raw.charCodeAt(raw.length - 1) === 46) {
          context.report({
            node,
            messageId: 'trailing',
            fix: fixer => fixer.insertTextAfter(node, '0'),
          })
        }
      },
    }
  },
})
