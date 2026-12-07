/**
 * @fileoverview Rule to flag when using constructor without parentheses
 * @author Ilya Volodin
 */

import type { MessageIds, RuleOptions } from './types'
import { AST_NODE_TYPES, isClosingParenToken, isOpeningParenToken } from '#utils/ast'
import { createRule } from '#utils/create-rule'

export default createRule<RuleOptions, MessageIds>({
  name: 'new-parens',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce or disallow parentheses when invoking a constructor with no arguments',
    },
    fixable: 'code',
    schema: [
      {
        type: 'string',
        enum: ['always', 'never'],
      },
      {
        type: 'object',
        additionalProperties: false,
        properties: {
          overrides: {
            type: 'object',
            additionalProperties: false,
            properties: {
              anonymousClasses: {
                type: 'string',
                enum: ['always', 'never', 'ignore'],
              },
            },
          },
        },
      },
    ],
    defaultOptions: ['always'],
    messages: {
      missing: 'Missing \'()\' invoking a constructor.',
      unnecessary: 'Unnecessary \'()\' invoking a constructor with no arguments.',
    },
  },
  create(context, [style, extra]) {
    const always = style !== 'never' // Default is always
    const anonymousClasses = extra?.overrides?.anonymousClasses
    const ignoreAnonClasses = anonymousClasses === 'ignore'
    const alwaysIfAnon = anonymousClasses == null
      ? always
      : anonymousClasses !== 'never'

    const sourceCode = context.sourceCode

    return {
      NewExpression(node) {
        if (node.arguments.length !== 0)
          return // if there are arguments, there have to be parens
        const isNewAnonClass = node.callee.type === AST_NODE_TYPES.ClassExpression
        let needsParens = always
        if (isNewAnonClass) {
          if (ignoreAnonClasses) {
            return
          }
          else {
            needsParens = alwaysIfAnon
          }
        }

        const lastToken = sourceCode.getLastToken(node)!
        const hasLastParen = lastToken && isClosingParenToken(lastToken)
        const tokenBeforeLastToken = sourceCode.getTokenBefore(lastToken)!

        // `hasParens` is true only if the new expression ends with its own parens, e.g., new new foo() does not end with its own parens
        const hasParens = hasLastParen
          && isOpeningParenToken(tokenBeforeLastToken)
          && node.callee.range[1] < node.range[1]

        if (needsParens) {
          if (!hasParens) {
            context.report({
              node,
              messageId: 'missing',
              fix: fixer => fixer.insertTextAfter(node, '()'),
            })
          }
        }
        else {
          if (hasParens) {
            context.report({
              node,
              messageId: 'unnecessary',
              fix: fixer => [
                fixer.remove(tokenBeforeLastToken),
                fixer.remove(lastToken),
                fixer.insertTextBefore(node, '('),
                fixer.insertTextAfter(node, ')'),
              ],
            })
          }
        }
      },
    }
  },
})
