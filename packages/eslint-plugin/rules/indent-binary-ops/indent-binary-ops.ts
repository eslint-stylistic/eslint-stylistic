import type { ASTNode, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { ASSIGNMENT_OPERATOR, isKeywordToken } from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { getTokenIndex, lowerBoundToken } from '#utils/token-index'

const EXCLUDED_KEYWORDS = new Set(['typeof', 'instanceof', 'this'])
const LINE_END_ADD_INDENT = new Set([
  ':',
  '[',
  '(',
  '<',
  ...ASSIGNMENT_OPERATOR,
])
const BEFORE_ALL_ADD_INDENT = new Set([
  '[',
  '(',
  '{',
  '=>',
  ':',
  ...ASSIGNMENT_OPERATOR,
])
const CLOSING_BRACKETS = new Set([']', ')', '}'])
const LEADING_WS_RE = /^\s*/

export default createRule<RuleOptions, MessageIds>({
  name: 'indent-binary-ops',
  meta: {
    type: 'layout',
    docs: {
      description: 'Indentation for binary operators',
    },
    languages: ['js/js'],
    fixable: 'whitespace',
    schema: [
      {
        oneOf: [
          {
            type: 'integer',
            minimum: 0,
          },
          {
            type: 'string',
            enum: ['tab'],
          },
        ],
      },
    ],
    defaultOptions: [2],
    messages: {
      wrongIndentation: 'Expected indentation of {{expected}}',
    },
  },
  create: (context, options) => {
    const { sourceCode } = context
    const tokenIndex = getTokenIndex(sourceCode)
    const indentOpt = options[0]
    const indentStr = indentOpt === 'tab'
      ? '\t'
      : ' '.repeat(indentOpt ?? 2)

    const indentCache = new Map<number, string>()
    function getIndentOfLine(line: number) {
      if (indentCache.has(line))
        return indentCache.get(line)!
      return sourceCode.lines[line - 1].match(LEADING_WS_RE)?.[0] ?? ''
    }

    function subtractionIndent(indent: string) {
      if (indentOpt === 'tab')
        return indent.slice(1)
      return indent.slice(indentOpt ?? 2)
    }

    function getTargetIndent(indent: string, needAdditionIndent: boolean, needSubtractionIndent: boolean) {
      if (needAdditionIndent && !needSubtractionIndent)
        return indent + indentStr
      if (!needAdditionIndent && needSubtractionIndent)
        return subtractionIndent(indent)
      return indent
    }

    function isGreaterThanCloseBracketOfLine(line: number) {
      const tokensAndComments = tokenIndex.tokensAndComments
      const firstOnLine = tokenIndex.getFirstTokensStartingOnLine()[line]!

      // Start at the first token on or before `line` and scan only tokens starting on `line`
      let idx = lowerBoundToken(tokensAndComments, firstOnLine.range[0])
      let openBracketCount = 0
      let closeBracketCount = 0
      const len = tokensAndComments.length
      for (; idx < len; idx++) {
        const token = tokensAndComments[idx]
        const startLine = token.loc.start.line
        if (startLine > line)
          break
        if (startLine === line) {
          if (token.value === '(')
            openBracketCount++
          else if (token.value === ')')
            closeBracketCount++
        }
      }
      return openBracketCount < closeBracketCount
    }

    function isTypeKeywordOfNode(typeToken: Tree.IdentifierToken, node: ASTNode): boolean {
      while (node.parent) {
        node = node.parent
        if (
          node.type === 'TSTypeAliasDeclaration'
          && tokenIndex.getTokenBefore(node.id) === typeToken
        ) {
          return true
        }
      }
      return false
    }

    function handler(node: ASTNode, right: ASTNode) {
      if (node.loc.start.line === node.loc.end.line)
        return

      const allTokens = tokenIndex.tokens
      const rightIdx = lowerBoundToken(allTokens, right.range[0])
      let tokenRight = allTokens[rightIdx]
      let opIdx = rightIdx - 1
      let tokenOperator = allTokens[opIdx]
      while (tokenOperator.value === '(') {
        tokenRight = tokenOperator
        opIdx--
        tokenOperator = allTokens[opIdx]
        if (tokenOperator.range[0] <= right.parent!.range[0])
          return
      }
      const tokenLeft = allTokens[opIdx - 1]

      if (tokenRight.loc.start.line === tokenLeft.loc.end.line)
        return

      const tokenBeforeAll = tokenIndex.getTokenBefore(node)
      const leftLine = tokenLeft.loc.start.line
      const firstTokenOfLineLeft = tokenIndex.getFirstTokensStartingOnLine()[leftLine]
      const lastTokenOfLineLeft = tokenIndex.getLastTokensByLine()[leftLine]
      const hasMoreCloseParensOnLeftLine = lastTokenOfLineLeft?.value === ')' && isGreaterThanCloseBracketOfLine(leftLine)
      const firstLeftVal = firstTokenOfLineLeft?.value || ''
      const isMemberChainCloseLine = hasMoreCloseParensOnLeftLine && (firstLeftVal === '.' || firstLeftVal === '?.')

      const needAdditionIndent = false
        || (isKeywordToken(firstTokenOfLineLeft) && !EXCLUDED_KEYWORDS.has(firstTokenOfLineLeft.value))
        || (firstTokenOfLineLeft?.type === 'Identifier' && firstTokenOfLineLeft.value === 'type' && isTypeKeywordOfNode(firstTokenOfLineLeft, node))
        || (lastTokenOfLineLeft != null && LINE_END_ADD_INDENT.has(lastTokenOfLineLeft.value))
        || (tokenBeforeAll != null && BEFORE_ALL_ADD_INDENT.has(tokenBeforeAll.value) && firstTokenOfLineLeft?.loc.start.line === tokenBeforeAll.loc.start.line)

      const needSubtractionIndent = hasMoreCloseParensOnLeftLine
        && !CLOSING_BRACKETS.has(firstLeftVal)
        && !isMemberChainCloseLine

      const indentLeft = getIndentOfLine(isMemberChainCloseLine ? node.loc.start.line : leftLine)
      const indentRight = getIndentOfLine(tokenRight.loc.start.line)
      const indentTarget = getTargetIndent(indentLeft, needAdditionIndent, needSubtractionIndent)

      if (indentTarget !== indentRight) {
        const start = {
          line: tokenRight.loc.start.line,
          column: 0,
        }
        const end = {
          line: tokenRight.loc.start.line,
          column: indentRight.length,
        }
        context.report({
          loc: {
            start,
            end,
          },
          messageId: 'wrongIndentation',
          data: {
            expected: `${indentTarget.length} ${indentOpt === 'tab'
              ? 'tab'
              : 'space'}${indentTarget.length === 1
              ? ''
              : 's'}`,
          },
          fix(fixer) {
            return fixer.replaceTextRange(
              [
                sourceCode.getIndexFromLoc(start),
                sourceCode.getIndexFromLoc(end),
              ],
              indentTarget,
            )
          },
        })
        indentCache.set(tokenRight.loc.start.line, indentTarget)
      }
    }

    function handlerBinary(node: Tree.BinaryExpression | Tree.LogicalExpression) {
      handler(node, node.right)
    }

    function handlerType(node: Tree.TSIntersectionType | Tree.TSUnionType) {
      if (node.loc.start.line === node.loc.end.line || node.types.length <= 1)
        return
      // In a branch of a conditional type, a first type on the line of the `?` or `:`
      // has no operator before it, and `indent` handles that line
      const { parent } = node
      const isConditionalBranch = parent.type === 'TSConditionalType'
        && (parent.trueType === node || parent.falseType === node)
      const start = isConditionalBranch && tokenIndex.getTokenBefore(node)!.loc.end.line === node.loc.start.line
        ? 1
        : 0
      for (let i = start; i < node.types.length; i++)
        handler(node, node.types[i])
    }

    return {
      BinaryExpression: handlerBinary,
      LogicalExpression: handlerBinary,
      TSIntersectionType: handlerType,
      TSUnionType: handlerType,
    }
  },
})
