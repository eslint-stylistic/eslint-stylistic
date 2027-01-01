/**
 * @fileoverview Disallows or enforces spaces inside of parentheses.
 * @author Jonathan Rajavuori
 */

import type { Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { AST_TOKEN_TYPES, isClosingParenToken, isOpeningParenToken } from '#utils/ast'
import { createRule } from '#utils/create-rule'

export default createRule<RuleOptions, MessageIds>({
  name: 'space-in-parens',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce consistent spacing inside parentheses',
    },
    languages: ['js/js'],
    fixable: 'whitespace',
    schema: [
      {
        type: 'string',
        enum: ['always', 'never'],
      },
      {
        type: 'object',
        properties: {
          exceptions: {
            type: 'array',
            items: {
              type: 'string',
              enum: ['{}', '[]', '()', 'empty'],
            },
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: ['never'],
    messages: {
      missingOpeningSpace: 'There must be a space after this paren.',
      missingClosingSpace: 'There must be a space before this paren.',
      rejectedOpeningSpace: 'There should be no space after this paren.',
      rejectedClosingSpace: 'There should be no space before this paren.',
    },
  },
  create(context, [style, { exceptions: exceptionsArrayOptions = [] } = {}]) {
    const sourceCode = context.sourceCode
    if (!sourceCode.text.includes('(') && !sourceCode.text.includes(')'))
      return {}

    const ALWAYS = style === 'always'
    const hasExceptions = exceptionsArrayOptions.length > 0
    const emptyException = hasExceptions && exceptionsArrayOptions.includes('empty')

    const openers: string[] = []
    const closers: string[] = []

    if (hasExceptions) {
      if (exceptionsArrayOptions.includes('{}')) {
        openers.push('{')
        closers.push('}')
      }
      if (exceptionsArrayOptions.includes('[]')) {
        openers.push('[')
        closers.push(']')
      }
      if (exceptionsArrayOptions.includes('()')) {
        openers.push('(')
        closers.push(')')
      }
      if (emptyException) {
        openers.push(')')
        closers.push('(')
      }
    }

    function openerMissingSpace(openingParenToken: Token, tokenAfterOpeningParen: Token, hasSpace: boolean) {
      if (hasSpace)
        return false

      if (!emptyException && isClosingParenToken(tokenAfterOpeningParen))
        return false

      if (ALWAYS)
        return !openers.includes(tokenAfterOpeningParen.value)

      return openers.includes(tokenAfterOpeningParen.value)
    }

    function openerRejectsSpace(openingParenToken: Token, tokenAfterOpeningParen: Token, hasSpace: boolean) {
      if (!hasSpace || openingParenToken.loc.end.line !== tokenAfterOpeningParen.loc.start.line)
        return false

      if (tokenAfterOpeningParen.type === 'Line')
        return false

      if (ALWAYS)
        return openers.includes(tokenAfterOpeningParen.value)

      return !openers.includes(tokenAfterOpeningParen.value)
    }

    function closerMissingSpace(tokenBeforeClosingParen: Token, closingParenToken: Token, hasSpace: boolean) {
      if (hasSpace)
        return false

      if (!emptyException && isOpeningParenToken(tokenBeforeClosingParen))
        return false

      if (ALWAYS)
        return !closers.includes(tokenBeforeClosingParen.value)

      return closers.includes(tokenBeforeClosingParen.value)
    }

    function closerRejectsSpace(tokenBeforeClosingParen: Token, closingParenToken: Token, hasSpace: boolean) {
      if (!hasSpace || tokenBeforeClosingParen.loc.end.line !== closingParenToken.loc.start.line)
        return false

      if (ALWAYS)
        return closers.includes(tokenBeforeClosingParen.value)

      return !closers.includes(tokenBeforeClosingParen.value)
    }

    return {
      Program: function checkParenSpaces(node: Tree.Program) {
        const tokens = sourceCode.tokensAndComments
        const len = tokens.length

        // Ultra-fast path for the most common config: ['never'] with no exceptions
        if (!ALWAYS && !hasExceptions) {
          for (let i = 0; i < len; i++) {
            const token = tokens[i]
            if (token.type !== AST_TOKEN_TYPES.Punctuator)
              continue

            const val = token.value
            if (val === '(') {
              const nextToken = tokens[i + 1]
              if (
                nextToken
                && token.range[1] !== nextToken.range[0]
                && token.loc.end.line === nextToken.loc.start.line
                && nextToken.type !== AST_TOKEN_TYPES.Line
              ) {
                context.report({
                  node,
                  loc: { start: token.loc.end, end: nextToken.loc.start },
                  messageId: 'rejectedOpeningSpace',
                  fix(fixer) {
                    return fixer.removeRange([token.range[1], nextToken.range[0]])
                  },
                })
              }
            }
            else if (val === ')') {
              const prevToken = tokens[i - 1]
              if (
                prevToken
                && prevToken.range[1] !== token.range[0]
                && prevToken.loc.end.line === token.loc.start.line
              ) {
                context.report({
                  node,
                  loc: { start: prevToken.loc.end, end: token.loc.start },
                  messageId: 'rejectedClosingSpace',
                  fix(fixer) {
                    return fixer.removeRange([prevToken.range[1], token.range[0]])
                  },
                })
              }
            }
          }
          return
        }

        for (let i = 0; i < len; i++) {
          const token = tokens[i]
          if (token.type !== AST_TOKEN_TYPES.Punctuator)
            continue

          const val = token.value
          if (val === '(') {
            const nextToken = tokens[i + 1]
            const hasSpace = token.range[1] !== nextToken.range[0]

            if (openerMissingSpace(token, nextToken, hasSpace)) {
              context.report({
                node,
                loc: token.loc,
                messageId: 'missingOpeningSpace',
                fix(fixer) {
                  return fixer.insertTextAfter(token, ' ')
                },
              })
            }
            else if (openerRejectsSpace(token, nextToken, hasSpace)) {
              context.report({
                node,
                loc: { start: token.loc.end, end: nextToken.loc.start },
                messageId: 'rejectedOpeningSpace',
                fix(fixer) {
                  return fixer.removeRange([token.range[1], nextToken.range[0]])
                },
              })
            }
          }
          else if (val === ')') {
            const prevToken = tokens[i - 1]
            const hasSpace = prevToken.range[1] !== token.range[0]

            if (closerMissingSpace(prevToken, token, hasSpace)) {
              context.report({
                node,
                loc: token.loc,
                messageId: 'missingClosingSpace',
                fix(fixer) {
                  return fixer.insertTextBefore(token, ' ')
                },
              })
            }
            else if (closerRejectsSpace(prevToken, token, hasSpace)) {
              context.report({
                node,
                loc: { start: prevToken.loc.end, end: token.loc.start },
                messageId: 'rejectedClosingSpace',
                fix(fixer) {
                  return fixer.removeRange([prevToken.range[1], token.range[0]])
                },
              })
            }
          }
        }
      },
    }
  },
})
