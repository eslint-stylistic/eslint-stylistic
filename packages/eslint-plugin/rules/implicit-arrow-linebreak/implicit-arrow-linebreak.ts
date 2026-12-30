/**
 * @fileoverview enforce the location of arrow function bodies
 * @author Sharmila Jesupaul
 */

import type { Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { isNotOpeningParenToken, isTokenOnSameLine } from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { safeReplaceTextBetween } from '#utils/fix'

export default createRule<RuleOptions, MessageIds>({
  name: 'implicit-arrow-linebreak',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce the location of arrow function bodies',
    },
    languages: ['js/js'],
    fixable: 'whitespace',
    schema: [
      {
        type: 'string',
        enum: ['beside', 'below'],
      },
    ],
    defaultOptions: ['beside'],
    messages: {
      expected: 'Expected a linebreak before this expression.',
      unexpected: 'Expected no linebreak before this expression.',
    },
  },
  create(context, [option]) {
    const sourceCode = context.sourceCode

    /**
     * Validates the location of an arrow function body
     * @param node The arrow function body
     */
    function validateExpression(node: Tree.ArrowFunctionExpression) {
      if (node.body.type === 'BlockStatement')
        return

      const arrowToken = sourceCode.getTokenBefore(node.body, isNotOpeningParenToken)!
      const firstTokenOfBody = sourceCode.getTokenAfter(arrowToken)!

      const onSameLine = isTokenOnSameLine(arrowToken, firstTokenOfBody)

      if (onSameLine && option === 'below') {
        context.report({
          node: firstTokenOfBody,
          messageId: 'expected',
          fix: fixer => fixer.insertTextBefore(firstTokenOfBody, '\n'),
        })
      }
      else if (!onSameLine && option === 'beside') {
        context.report({
          node: firstTokenOfBody,
          messageId: 'unexpected',
          fix: safeReplaceTextBetween(sourceCode, arrowToken, firstTokenOfBody, ' '),
        })
      }
    }
    return {
      ArrowFunctionExpression: node => validateExpression(node),
    }
  },
})
