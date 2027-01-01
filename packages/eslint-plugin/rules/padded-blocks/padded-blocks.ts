/**
 * @fileoverview A rule to ensure blank lines within blocks.
 * @author Mathias Schreck <https://github.com/lo1tuma>
 */

import type { ASTNode, Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { isTokenOnSameLine } from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { getTokenIndex } from '#utils/token-index'

const OPTION_ENUMS = ['always', 'never', 'start', 'end']

export default createRule<RuleOptions, MessageIds>({
  name: 'padded-blocks',
  meta: {
    type: 'layout',
    docs: {
      description: 'Require or disallow padding within blocks',
    },
    languages: ['js/js'],
    fixable: 'whitespace',
    schema: [
      {
        oneOf: [
          {
            type: 'string',
            enum: OPTION_ENUMS,
          },
          {
            type: 'object',
            properties: {
              blocks: {
                type: 'string',
                enum: OPTION_ENUMS,
              },
              switches: {
                type: 'string',
                enum: OPTION_ENUMS,
              },
              classes: {
                type: 'string',
                enum: OPTION_ENUMS,
              },
            },
            additionalProperties: false,
            minProperties: 1,
          },
        ],
      },
      {
        type: 'object',
        properties: {
          allowSingleLineBlocks: {
            type: 'boolean',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      'always',
      { allowSingleLineBlocks: false },
    ],
    messages: {
      missingPadBlock: 'Block must be padded by blank lines.',
      extraPadBlock: 'Block must not be padded by blank lines.',
    },
  },
  create(context, [typeOptions, { allowSingleLineBlocks } = {}]) {
    const options = typeof typeOptions === 'string'
      ? {
          blocks: typeOptions,
          switches: typeOptions,
          classes: typeOptions,
        }
      : typeOptions!

    const sourceCode = context.sourceCode
    const tokenIndex = getTokenIndex(sourceCode)

    function getOpenBrace(node: Tree.BlockStatement | Tree.StaticBlock | Tree.SwitchStatement | Tree.ClassBody): Token {
      if (node.type === 'SwitchStatement')
        return tokenIndex.getTokenBefore(node.cases[0])!

      if (node.type === 'StaticBlock')
        return tokenIndex.getFirstToken(node, 1)!

      // `BlockStatement` or `ClassBody`
      return tokenIndex.getFirstToken(node)!
    }

    function isComment(node: ASTNode | Token) {
      return node.type === 'Line' || node.type === 'Block'
    }

    function isPaddingBetweenTokens(first: Token, second: Token) {
      return second.loc.start.line - first.loc.end.line >= 2
    }

    function requirePaddingFor(node: ASTNode) {
      switch (node.type) {
        case 'BlockStatement':
        case 'StaticBlock':
          return options.blocks
        case 'SwitchStatement':
          return options.switches
        case 'ClassBody':
          return options.classes
        default:
          throw new Error('unreachable')
      }
    }

    function checkPadding(node: Tree.BlockStatement | Tree.SwitchStatement | Tree.ClassBody) {
      const openBrace = getOpenBrace(node)
      const all = tokenIndex.tokensAndComments

      let firstIdx = tokenIndex.lowerBoundAll(openBrace.range[0])
      let prevIdx: number
      do {
        prevIdx = firstIdx
        firstIdx++
      } while (isComment(all[firstIdx]) && all[prevIdx].loc.end.line === all[firstIdx].loc.start.line)
      const firstBlockToken = all[firstIdx]
      const tokenBeforeFirst = all[firstIdx - 1]

      const closeBrace = tokenIndex.getLastToken(node)!
      let lastIdx = tokenIndex.lowerBoundAll(closeBrace.range[0])
      let nextIdx: number
      do {
        nextIdx = lastIdx
        lastIdx--
      } while (isComment(all[lastIdx]) && all[lastIdx].loc.end.line === all[nextIdx].loc.start.line)
      const lastBlockToken = all[lastIdx]
      const tokenAfterLast = all[lastIdx + 1]

      const blockHasTopPadding = isPaddingBetweenTokens(tokenBeforeFirst, firstBlockToken)
      const blockHasBottomPadding = isPaddingBetweenTokens(lastBlockToken, tokenAfterLast)

      if (allowSingleLineBlocks && isTokenOnSameLine(tokenBeforeFirst, tokenAfterLast))
        return

      const requiredPadding = requirePaddingFor(node)

      if (blockHasTopPadding) {
        if (requiredPadding === 'never' || requiredPadding === 'end') {
          context.report({
            node,
            loc: {
              start: tokenBeforeFirst.loc.start,
              end: firstBlockToken.loc.start,
            },
            fix(fixer) {
              return fixer.replaceTextRange([tokenBeforeFirst.range[1], firstBlockToken.range[0] - firstBlockToken.loc.start.column], '\n')
            },
            messageId: 'extraPadBlock',
          })
        }
      }
      else {
        if (requiredPadding === 'always' || requiredPadding === 'start') {
          context.report({
            node,
            loc: {
              start: tokenBeforeFirst.loc.start,
              end: firstBlockToken.loc.start,
            },
            fix(fixer) {
              return fixer.insertTextAfter(tokenBeforeFirst, '\n')
            },
            messageId: 'missingPadBlock',
          })
        }
      }

      if (blockHasBottomPadding) {
        if (requiredPadding === 'never' || requiredPadding === 'start') {
          context.report({
            node,
            loc: {
              end: tokenAfterLast.loc.start,
              start: lastBlockToken.loc.end,
            },
            messageId: 'extraPadBlock',
            fix(fixer) {
              return fixer.replaceTextRange([lastBlockToken.range[1], tokenAfterLast.range[0] - tokenAfterLast.loc.start.column], '\n')
            },
          })
        }
      }
      else {
        if (requiredPadding === 'always' || requiredPadding === 'end') {
          context.report({
            node,
            loc: {
              end: tokenAfterLast.loc.start,
              start: lastBlockToken.loc.end,
            },
            fix(fixer) {
              return fixer.insertTextBefore(tokenAfterLast, '\n')
            },
            messageId: 'missingPadBlock',
          })
        }
      }
    }

    const rule: Record<string, any> = {}

    if (Object.hasOwn(options, 'switches')) {
      rule.SwitchStatement = function (node: Tree.SwitchStatement) {
        if (node.cases.length === 0)
          return

        checkPadding(node)
      }
    }

    if (Object.hasOwn(options, 'blocks')) {
      rule.BlockStatement = function (node: Tree.BlockStatement) {
        if (node.body.length === 0)
          return

        checkPadding(node)
      }
      rule.StaticBlock = rule.BlockStatement
    }

    if (Object.hasOwn(options, 'classes')) {
      rule.ClassBody = function (node: Tree.ClassBody) {
        if (node.body.length === 0)
          return

        checkPadding(node)
      }
    }

    return rule
  },
})
