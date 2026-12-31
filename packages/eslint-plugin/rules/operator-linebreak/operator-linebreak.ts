/**
 * @fileoverview Operator linebreak - enforces operator linebreak style of two types: after and before
 * @author Benoît Zugmeyer
 */

import type { ASTNode, ReportFixFunction, Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { AST_TOKEN_TYPES, canTokensBeAdjacent, createGlobalLinebreakMatcher, isTokenOnSameLine } from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { getTokenIndex } from '#utils/token-index'

export default createRule<RuleOptions, MessageIds>({
  name: 'operator-linebreak',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce consistent linebreak style for operators',
    },
    fixable: 'code',
    schema: [
      {
        oneOf: [
          {
            type: 'string',
            enum: ['after', 'before', 'none'],
          },
          {
            type: 'null',
          },
        ],
      },
      {
        type: 'object',
        properties: {
          overrides: {
            type: 'object',
            additionalProperties: {
              type: 'string',
              enum: ['after', 'before', 'none', 'ignore'],
            },
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [null],
    messages: {
      operatorAtBeginning: '\'{{operator}}\' should be placed at the beginning of the line.',
      operatorAtEnd: '\'{{operator}}\' should be placed at the end of the line.',
      badLinebreak: 'Bad line breaking before and after \'{{operator}}\'.',
      noLinebreak: 'There should be no line break before or after \'{{operator}}\'.',
    },
  },
  create(context) {
    const usedDefaultGlobal = !context.options[0]
    const globalStyle = context.options[0] || 'after'
    const options = context.options[1] || {}
    const styleOverrides = options.overrides
      ? Object.assign({}, options.overrides)
      : {}

    if (usedDefaultGlobal && !styleOverrides['?'])
      styleOverrides['?'] = 'before'

    if (usedDefaultGlobal && !styleOverrides[':'])
      styleOverrides[':'] = 'before'

    const sourceCode = context.sourceCode
    const tokenIndex = getTokenIndex(sourceCode)
    const allTokens = tokenIndex.tokens

    /**
     * Gets a fixer function to fix rule issues
     * @param operatorToken The operator token of an expression
     * @param desiredStyle The style for the rule. One of 'before', 'after', 'none'
     * @returns A fixer function
     */
    function getFixer(operatorToken: Token, desiredStyle: string): ReportFixFunction {
      return (fixer) => {
        const tokenBefore = sourceCode.getTokenBefore(operatorToken)!
        const tokenAfter = sourceCode.getTokenAfter(operatorToken)!
        const tokenBeforeIncludingComments = sourceCode.getTokenBefore(operatorToken, { includeComments: true })
        const tokenAfterIncludingComments = sourceCode.getTokenAfter(operatorToken, { includeComments: true })
        const hasCommentBefore = tokenBeforeIncludingComments !== tokenBefore
        const hasCommentAfter = tokenAfterIncludingComments !== tokenAfter
        const hasBlockCommentBefore = hasCommentBefore && tokenBeforeIncludingComments?.type === AST_TOKEN_TYPES.Block
        const hasBlockCommentAfter = hasCommentAfter && tokenAfterIncludingComments?.type === AST_TOKEN_TYPES.Block
        const tokenBeforeForSwap = desiredStyle === 'after' && hasBlockCommentBefore
          ? tokenBeforeIncludingComments
          : tokenBefore
        const tokenAfterForSwap = desiredStyle === 'before' && hasBlockCommentAfter
          ? tokenAfterIncludingComments
          : tokenAfter
        const textBefore = sourceCode.text.slice(tokenBeforeForSwap.range[1], operatorToken.range[0])
        const textAfter = sourceCode.text.slice(operatorToken.range[1], tokenAfterForSwap.range[0])
        const hasLinebreakBefore = !isTokenOnSameLine(tokenBefore, operatorToken)
        const hasLinebreakAfter = !isTokenOnSameLine(operatorToken, tokenAfter)
        let newTextBefore, newTextAfter

        if (hasLinebreakBefore !== hasLinebreakAfter && desiredStyle !== 'none') {
          // If there is a comment before and after the operator, don't do a fix.
          if (hasCommentBefore && hasCommentAfter) {
            return null
          }

          /**
           * If there is only one linebreak and it's on the wrong side of the operator, swap the text before and after the operator.
           * foo &&
           *           bar
           * would get fixed to
           * foo
           *        && bar
           */
          newTextBefore = textAfter
          newTextAfter = textBefore
        }
        else {
          const LINEBREAK_REGEX = createGlobalLinebreakMatcher()

          // Otherwise, if no linebreak is desired and no comments interfere, replace the linebreaks with empty strings.
          newTextBefore = desiredStyle === 'before' || textBefore.trim()
            ? textBefore
            : textBefore.replace(LINEBREAK_REGEX, '')
          newTextAfter = desiredStyle === 'after' || textAfter.trim()
            ? textAfter
            : textAfter.replace(LINEBREAK_REGEX, '')

          // If there was no change (due to interfering comments), don't output a fix.
          if (newTextBefore === textBefore && newTextAfter === textAfter)
            return null
        }

        // Insert a space where the operator would merge with the token before it (`a in`), or with the token or comment after it (`+ +a`, `/ // comment`).
        if (newTextBefore === '' && !canTokensBeAdjacent(tokenBeforeForSwap, operatorToken))
          newTextBefore = ' '

        const mergesWithNext = newTextAfter === ''
          ? !canTokensBeAdjacent(operatorToken, tokenAfterForSwap)
          : operatorToken.value === '/' && newTextAfter.startsWith('/')
        if (mergesWithNext)
          newTextAfter = ` ${newTextAfter}`

        return fixer.replaceTextRange([tokenBeforeForSwap.range[1], tokenAfterForSwap.range[0]], newTextBefore + operatorToken.value + newTextAfter)
      }
    }

    /**
     * Checks the operator placement
     * @param node The node to check
     * @param rightSide The node that comes after the operator in `node`
     * @param operator The operator
     * @private
     */
    function validateNode(node: ASTNode, rightSide: ASTNode, operator: string) {
      if (node.loc.start.line === node.loc.end.line && node.loc.end.line === rightSide.loc.end.line)
        return

      let opIdx = tokenIndex.lowerBound(rightSide.range[0]) - 1
      while (opIdx >= 0 && allTokens[opIdx].value !== operator)
        opIdx--

      const operatorToken = allTokens[opIdx]
      const leftToken = allTokens[opIdx - 1]
      const rightToken = allTokens[opIdx + 1]

      // Fast path: single-line operator placement
      if (leftToken.loc.end.line === operatorToken.loc.start.line && operatorToken.loc.end.line === rightToken.loc.start.line)
        return

      const operatorStyleOverride = styleOverrides[operator]
      let style = operatorStyleOverride || globalStyle
      // Keep the type alias `=` next to its leading `|`/`&`, unless the
      // operator is explicitly configured as `before` through `overrides`.
      if (operatorStyleOverride !== 'before' && style !== 'ignore' && node.type === 'TSTypeAliasDeclaration' && (rightToken.value === '|' || rightToken.value === '&'))
        style = 'after'

      if (
        operatorStyleOverride !== 'ignore'
        && leftToken.loc.end.line !== operatorToken.loc.start.line
        && operatorToken.loc.end.line !== rightToken.loc.start.line
      ) {
        // lone operator
        context.report({
          node,
          loc: operatorToken.loc,
          messageId: 'badLinebreak',
          data: {
            operator,
          },
          fix: getFixer(operatorToken, style),
        })
      }
      else if (style === 'before' && leftToken.loc.end.line === operatorToken.loc.start.line) {
        context.report({
          node,
          loc: operatorToken.loc,
          messageId: 'operatorAtBeginning',
          data: {
            operator,
          },
          fix: getFixer(operatorToken, style),
        })
      }
      else if (style === 'after' && operatorToken.loc.end.line === rightToken.loc.start.line) {
        context.report({
          node,
          loc: operatorToken.loc,
          messageId: 'operatorAtEnd',
          data: {
            operator,
          },
          fix: getFixer(operatorToken, style),
        })
      }
      else if (style === 'none') {
        context.report({
          node,
          loc: operatorToken.loc,
          messageId: 'noLinebreak',
          data: {
            operator,
          },
          fix: getFixer(operatorToken, style),
        })
      }
    }

    /**
     * Validates a binary expression using `validateNode`
     * @param node node to be validated
     */
    function validateBinaryExpression(node: Tree.BinaryExpression | Tree.LogicalExpression | Tree.AssignmentExpression) {
      validateNode(node, node.right, node.operator)
    }

    return {
      BinaryExpression: validateBinaryExpression,
      LogicalExpression: validateBinaryExpression,
      AssignmentExpression: validateBinaryExpression,
      VariableDeclarator(node) {
        if (node.init)
          validateNode(node, node.init, '=')
      },
      PropertyDefinition(node) {
        if (node.value)
          validateNode(node, node.value, '=')
      },
      AccessorProperty(node) {
        if (node.value)
          validateNode(node, node.value, '=')
      },
      ConditionalExpression(node) {
        validateNode(node, node.consequent, '?')
        validateNode(node, node.alternate, ':')
      },
      TSImportEqualsDeclaration(node) {
        validateNode(node, node.moduleReference, '=')
      },
      TSTypeAliasDeclaration(node) {
        validateNode(node, node.typeAnnotation, '=')
      },
      TSConditionalType(node) {
        validateNode(node, node.trueType, '?')
        validateNode(node, node.falseType, ':')
      },
      TSIntersectionType(node) {
        const { types } = node
        for (let idx = 0; idx < types.length - 1; idx++) {
          validateNode(types[idx], types[idx + 1], '&')
        }
      },
      TSUnionType(node) {
        const { types } = node
        for (let idx = 0; idx < types.length - 1; idx++) {
          validateNode(types[idx], types[idx + 1], '|')
        }
      },
      TSTypeParameter(node) {
        if (!node.default)
          return
        validateNode(node, node.default, '=')
      },
      TSEnumMember(node) {
        if (!node.initializer)
          return
        validateNode(node, node.initializer, '=')
      },
    }
  },
})
