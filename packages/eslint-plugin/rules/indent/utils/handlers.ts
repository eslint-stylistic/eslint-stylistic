import type { ASTNode, SourceCode, Token, Tree } from '#types'
import type { FastTokenIndex } from '#utils/token-index'
import type { RuleOptions } from '../types'
import type { OffsetStorage } from './offset-storage'
import type { TokenInfo } from './token-info'
import {
  AST_NODE_TYPES,
  isClosingBraceToken,
  isClosingBracketToken,
  isClosingParenToken,
  isColonToken,
  isEqToken,
  isNotOpeningParenToken,
  isOpeningBraceToken,
  isOpeningBracketToken,
  isOpeningParenToken,
  isOptionalChainPunctuator,
  isQuestionToken,
  isSemicolonToken,
  isTokenOnSameLine,
  skipChainExpression,
  STATEMENT_LIST_PARENTS,
} from '#utils/ast'
import { lowerBoundToken } from '#utils/token-index'

type IndentOptions = NonNullable<RuleOptions[1]>
type BaseIndentConfig = {
  [K in keyof IndentOptions]-?: Required<NonNullable<IndentOptions[K]>>
}
type ElementListOffset = NonNullable<IndentOptions['ArrayExpression']>

export type IndentConfig = BaseIndentConfig & {
  VariableDeclarator: Required<Extract<IndentOptions['VariableDeclarator'], object>>
}

export interface IndentContext {
  sourceCode: SourceCode
  tokenIndex: FastTokenIndex
  offsets: OffsetStorage
  tokenInfo: TokenInfo
  parameterParens: Set<Token>
  indentSize: number
  indentType: 'space' | 'tab'
  options: IndentConfig
}

/**
 * Check to see if the node is a file level IIFE
 * @param node The function node to check.
 * @returns True if the node is the outer IIFE
 */
export function isOuterIIFE(node: ASTNode) {
  if (!node.parent || node.parent.type !== 'CallExpression' || node.parent.callee !== node)
    return false

  let statement = node.parent && node.parent.parent

  while (
    (statement.type === 'UnaryExpression' && (statement.operator === '!' || statement.operator === '~' || statement.operator === '+' || statement.operator === '-'))
    || statement.type === 'AssignmentExpression'
    || statement.type === 'LogicalExpression'
    || statement.type === 'SequenceExpression'
    || statement.type === 'VariableDeclarator'
  ) {
    statement = statement.parent
  }

  return (statement.type === 'ExpressionStatement' || statement.type === 'VariableDeclaration') && statement.parent.type === 'Program'
}

const TRAILING_WHITESPACE_RE = /\s*$/u
const LINEBREAK_GLOBAL_RE = /\r\n|[\r\n\u2028\u2029]/gu

/**
 * Counts the number of linebreaks that follow the last non-whitespace character in a string
 * @param string The string to check
 * @returns The number of JavaScript linebreaks that follow the last non-whitespace character,
 * or the total number of linebreaks if the string is all whitespace.
 */
export function countTrailingLinebreaks(string: string): number {
  const len = string.length
  if (len === 0)
    return 0
  // Fast path: 99.9% of tokens do not end with whitespace or a line terminator
  const lastCh = string.charCodeAt(len - 1)
  if (lastCh > 32 && lastCh < 0xA0)
    return 0

  const trailingWhitespace = string.match(TRAILING_WHITESPACE_RE)![0]
  const linebreakMatches = trailingWhitespace.match(LINEBREAK_GLOBAL_RE)

  return linebreakMatches === null
    ? 0
    : linebreakMatches.length
}

function getFirstTokenWithLeadingParens(tokenIndex: FastTokenIndex, element: ASTNode, startToken: Token): Token {
  const tokens = tokenIndex.tokens
  let idx = lowerBoundToken(tokens, element.range[0]) - 1
  while (idx >= 0 && tokens[idx] !== startToken && isOpeningParenToken(tokens[idx]))
    idx--
  return tokens[idx + 1]
}

/**
 * Check indentation for lists of elements (arrays, objects, function params)
 * @param elements List of elements that should be offset
 * @param startToken The start token of the list that element should be aligned against, e.g. '['
 * @param endToken The end token of the list, e.g. ']'
 * @param offset The amount that the elements should be offset
 */
export function addElementListIndent(
  ctx: IndentContext,
  elements: (ASTNode | null)[],
  startToken: Token,
  endToken: Token,
  offset: ElementListOffset,
) {
  const { tokenIndex, offsets, tokenInfo } = ctx

  if (isTokenOnSameLine(startToken, endToken)) {
    // A token after the list can be offset from the end token, e.g. `.baz` in `.bar().baz(`
    offsets.setDesiredOffset(endToken, startToken, 0)
    return
  }

  // Run through all the tokens in the list, and offset them by one indent level (mainly for comments, other things will end up overridden)
  offsets.setDesiredOffsets(
    [startToken.range[1], endToken.range[0]],
    startToken,
    typeof offset === 'number'
      ? offset
      : 1,
  )
  offsets.setDesiredOffset(endToken, startToken, 0)

  const len = elements.length
  if (len === 0)
    return

  // If the preference is "first" but there is no first element (e.g. sparse arrays w/ empty first slot), fall back to 1 level.
  if (offset === 'first' && !elements[0])
    return

  const firstElementToken = offset === 'first'
    ? getFirstTokenWithLeadingParens(tokenIndex, elements[0]!, startToken)
    : null

  for (let index = 0; index < len; index++) {
    const element = elements[index]
    if (!element)
      continue

    if (offset === 'off')
      offsets.ignoreToken(getFirstTokenWithLeadingParens(tokenIndex, element, startToken))

    // Offset the following elements correctly relative to the first element
    if (index === 0)
      continue

    if (offset === 'first') {
      const elementFirstToken = getFirstTokenWithLeadingParens(tokenIndex, element, startToken)
      if (tokenInfo.isFirstTokenOfLine(elementFirstToken)) {
        offsets.matchOffsetOf(firstElementToken!, elementFirstToken)
        continue
      }
    }

    const previousElement = elements[index - 1]
    if (previousElement) {
      const previousElementLastToken = tokenIndex.getLastToken(previousElement)!
      if (previousElementLastToken.loc.end.line - countTrailingLinebreaks(previousElementLastToken.value) > startToken.loc.end.line) {
        const firstTokenOfPreviousElement = getFirstTokenWithLeadingParens(tokenIndex, previousElement, startToken)
        offsets.setDesiredOffsets(
          [previousElement.range[1], element.range[1]],
          firstTokenOfPreviousElement,
          0,
        )
      }
    }
  }
}

/**
 * Check and decide whether to check for indentation for blockless nodes
 * Scenarios are for or while statements without braces around them
 * @param node node to examine
 */
export function addBlocklessNodeIndent(ctx: IndentContext, node: ASTNode) {
  if (node.type === 'BlockStatement')
    return

  const { tokenIndex, offsets } = ctx
  const tokens = tokenIndex.tokens
  let firstIdx = lowerBoundToken(tokens, node.range[0])
  let lastIdx = lowerBoundToken(tokens, node.range[1]) - 1
  while (lastIdx >= 0 && tokens[lastIdx].range[1] > node.range[1])
    lastIdx--

  let parentIdx = firstIdx - 1
  while (parentIdx >= 0 && isOpeningParenToken(tokens[parentIdx]))
    parentIdx--
  const lastParentToken = tokens[parentIdx]

  while (
    firstIdx > 0
    && lastIdx + 1 < tokens.length
    && isOpeningParenToken(tokens[firstIdx - 1])
    && isClosingParenToken(tokens[lastIdx + 1])
  ) {
    firstIdx--
    lastIdx++
  }

  offsets.setDesiredOffsets([tokens[firstIdx].range[0], tokens[lastIdx].range[1]], lastParentToken, 1)
}

/**
 * Checks the indentation for nodes that are like function calls (`CallExpression` and `NewExpression`)
 * @param node A CallExpression or NewExpression node
 */
export function addFunctionCallIndent(ctx: IndentContext, node: Tree.CallExpression | Tree.NewExpression) {
  const { tokenIndex, offsets, parameterParens, options } = ctx
  let openingParen: Token

  if (node.arguments.length) {
    openingParen = tokenIndex.getTokenAfterMatching(
      node.typeArguments ?? node.callee,
      isOpeningParenToken,
    )!
  }
  else {
    openingParen = tokenIndex.getLastToken(node, 1)!
  }

  const closingParen = tokenIndex.getLastToken(node)!

  parameterParens.add(openingParen)
  parameterParens.add(closingParen)

  /**
   * If `?.` token exists, set desired offset for that.
   * This logic is copied from `MemberExpression`'s.
   */
  if ('optional' in node && node.optional) {
    const tokens = tokenIndex.tokens
    let dotIdx = lowerBoundToken(tokens, node.callee.range[1])
    let calleeParenCount = 0
    while (dotIdx < tokens.length && !isOptionalChainPunctuator(tokens[dotIdx])) {
      if (isClosingParenToken(tokens[dotIdx]))
        calleeParenCount++
      dotIdx++
    }
    const dotToken = tokens[dotIdx]
    const firstTokenOfCallee = calleeParenCount
      ? tokenIndex.getTokenBefore(node.callee, calleeParenCount - 1)!
      : tokenIndex.getFirstToken(node.callee)!
    const lastTokenOfCallee = tokens[dotIdx - 1]
    const offsetBase = isTokenOnSameLine(lastTokenOfCallee, openingParen)
      ? lastTokenOfCallee
      : firstTokenOfCallee

    offsets.setDesiredOffset(dotToken, offsetBase, 1)
  }

  const offsetAfterToken = node.callee.type === 'TaggedTemplateExpression'
    ? tokenIndex.getFirstToken(node.callee.quasi)!
    : node.typeArguments ?? openingParen
  const offsetToken = tokenIndex.getTokenBefore(offsetAfterToken)!

  offsets.setDesiredOffset(openingParen, offsetToken, 0)

  addElementListIndent(ctx, node.arguments, openingParen, closingParen, options.CallExpression.arguments)
}

/**
 * Checks the indentation of parenthesized values, given a list of tokens in a program
 * @param tokens A list of tokens
 */
export function addParensIndent(ctx: IndentContext, tokens: readonly Token[]) {
  const { offsets, parameterParens } = ctx
  const parenStack: number[] = []
  const parenLeftIndices: number[] = []
  const parenRightIndices: number[] = []

  const len = tokens.length
  for (let i = 0; i < len; i++) {
    const nextToken = tokens[i]
    if (nextToken.type === 'Punctuator') {
      const val = nextToken.value
      if (val === '(') {
        parenStack.push(i)
      }
      else if (val === ')') {
        parenLeftIndices.push(parenStack.pop()!)
        parenRightIndices.push(i)
      }
    }
  }

  for (let i = parenLeftIndices.length - 1; i >= 0; i--) {
    const leftIdx = parenLeftIndices[i]
    const rightIdx = parenRightIndices[i]
    const leftParen = tokens[leftIdx]
    const rightParen = tokens[rightIdx]

    if (leftParen.loc.end.line === rightParen.loc.start.line)
      continue

    // We only want to handle parens around expressions, so exclude parentheses that are in function parameters and function call arguments.
    if (!parameterParens.has(leftParen) && !parameterParens.has(rightParen)) {
      const minStart = leftParen.range[1]
      const maxEnd = rightParen.range[0]

      for (let j = leftIdx + 1; j < rightIdx; j++) {
        const token = tokens[j]
        const dependency = offsets.getFirstDependency(token)

        // `dependency` is in `parenthesizedTokens` iff it is a non-comment token strictly between leftParen and rightParen
        if (
          !dependency
          || dependency.range[0] < minStart
          || dependency.range[1] > maxEnd
          || dependency.type === 'Line'
          || dependency.type === 'Block'
        ) {
          offsets.setDesiredOffset(token, leftParen, 1)
        }
      }
    }

    offsets.setDesiredOffset(rightParen, leftParen, 0)
  }
}

/**
 * Ignore all tokens within an unknown node whose offset do not depend
 * on another token's offset within the unknown node
 * @param node Unknown Node
 */
export function ignoreNode(ctx: IndentContext, node: ASTNode) {
  const { tokenIndex, offsets, tokenInfo } = ctx
  const allTokens = tokenIndex.tokensAndComments
  const minStart = node.range[0]
  const maxEnd = node.range[1]
  const startIdx = lowerBoundToken(allTokens, minStart)
  const len = allTokens.length

  for (let i = startIdx; i < len; i++) {
    const token = allTokens[i]
    if (token.range[1] > maxEnd)
      break

    const dependency = offsets.getFirstDependency(token)

    if (!dependency || dependency.range[0] < minStart || dependency.range[1] > maxEnd) {
      const firstTokenOfLine = tokenInfo.getFirstTokenOfLine(token)!

      if (token === firstTokenOfLine)
        offsets.ignoreToken(token)
      else
        offsets.setDesiredOffset(token, firstTokenOfLine, 0)
    }
  }
}

/**
 * Check whether the given token is on the first line of a statement.
 * @param token The token to check.
 * @param leafNode The expression node that the token belongs directly.
 * @returns `true` if the token is on the first line of a statement.
 */
export function isOnFirstLineOfStatement(token: Token, leafNode: ASTNode): boolean {
  let node = leafNode

  while (node.parent && !node.parent.type.endsWith('Statement') && !node.parent.type.endsWith('Declaration'))
    node = node.parent

  node = node.parent!

  return !node || node.loc.start.line === token.loc.start.line
}

/**
 * Check indentation for assignment operator and its right-hand side
 */
export function checkAssignmentOperator(ctx: IndentContext, operator: Token) {
  const { tokenIndex, offsets, options } = ctx
  const tokens = tokenIndex.tokens
  const idx = lowerBoundToken(tokens, operator.range[0])
  const left = tokens[idx - 1]
  const right = tokens[idx + 1]

  if (typeof options.assignmentOperator === 'number') {
    offsets.setDesiredOffset(operator, left, options.assignmentOperator)
    offsets.setDesiredOffset(right, operator, options.assignmentOperator)
  }
  else {
    offsets.ignoreToken(operator)
    offsets.ignoreToken(right)
  }
}

/**
 * Check indentation for array-like nodes (ArrayExpression, ArrayPattern, TSTupleType)
 */
export function checkArrayLikeNode(ctx: IndentContext, node: Tree.ArrayExpression | Tree.ArrayPattern | Tree.TSTupleType) {
  const { tokenIndex, options } = ctx
  const elementList = node.type === AST_NODE_TYPES.TSTupleType
    ? node.elementTypes
    : node.elements
  const openingBracket = tokenIndex.getFirstToken(node)!

  let lastElement: ASTNode | null = null
  for (let i = elementList.length - 1; i >= 0; i--) {
    if (elementList[i]) {
      lastElement = elementList[i]
      break
    }
  }

  const closingBracket = tokenIndex.getTokenAfterMatching(lastElement || openingBracket, isClosingBracketToken)!

  addElementListIndent(ctx, elementList, openingBracket, closingBracket, options.ArrayExpression)
}

/**
 * Check indentation for object-like nodes (ObjectExpression, ObjectPattern, TSEnumDeclaration, TSTypeLiteral)
 */
export function checkObjectLikeNode(ctx: IndentContext, node: Tree.ObjectExpression | Tree.ObjectPattern | Tree.TSEnumDeclaration | Tree.TSTypeLiteral, properties: ASTNode[]) {
  const { tokenIndex, options } = ctx
  const openingCurly = tokenIndex.getFirstTokenMatching(node, isOpeningBraceToken)!
  const closingCurly = tokenIndex.getTokenAfterMatching(
    properties.length
      ? properties[properties.length - 1]
      : openingCurly,
    isClosingBraceToken,
  )!

  addElementListIndent(ctx, properties, openingCurly, closingCurly, options.ObjectExpression)
}

/**
 * Check indentation for conditional/ternary expressions
 */
export function checkConditionalNode(
  ctx: IndentContext,
  node: Tree.ConditionalExpression | Tree.TSConditionalType,
  test: ASTNode,
  consequent: ASTNode,
  alternate: ASTNode,
) {
  const { tokenIndex, offsets, options } = ctx
  const ternaryOptions: false | Partial<Record<string, boolean>> = options.offsetTernaryExpressions !== false
    ? {
        CallExpression: true,
        AwaitExpression: true,
        NewExpression: true,
        ...options.offsetTernaryExpressions === true
          ? {}
          : options.offsetTernaryExpressions,
      }
    : false
  const firstToken = tokenIndex.getFirstToken(node)!

  if (options.flatTernaryExpressions && isTokenOnSameLine(test, consequent) && !isOnFirstLineOfStatement(firstToken, node))
    return

  const alignsWithEnclosingConditionalTypeChain
    = node.type === AST_NODE_TYPES.TSConditionalType
      && node.parent.type === AST_NODE_TYPES.TSConditionalType
      && node.parent.falseType === node
      && isTokenOnSameLine(test, consequent)

  function checkBranch(branch: ASTNode, branchFirstToken: Token) {
    let offset = alignsWithEnclosingConditionalTypeChain ? 0 : 1
    if (!alignsWithEnclosingConditionalTypeChain && ternaryOptions) {
      const branchType = skipChainExpression(branch).type

      if (branchFirstToken.type === 'Punctuator' || ternaryOptions[branchType])
        offset = 2
    }

    offsets.setDesiredOffset(
      branchFirstToken,
      firstToken,
      offset,
    )
  }

  const tokens = tokenIndex.tokens
  const questionMarkToken = tokenIndex.getFirstTokenBetweenMatching(test, consequent, isQuestionToken)!
  const colonToken = tokenIndex.getFirstTokenBetweenMatching(consequent, alternate, isColonToken)!

  const qIdx = lowerBoundToken(tokens, questionMarkToken.range[0])
  const cIdx = lowerBoundToken(tokens, colonToken.range[0])
  const firstConsequentToken = tokens[qIdx + 1]
  const lastConsequentToken = tokens[cIdx - 1]
  const firstAlternateToken = tokens[cIdx + 1]

  const operatorOffset = alignsWithEnclosingConditionalTypeChain ? 0 : 1
  offsets.setDesiredOffset(questionMarkToken, firstToken, operatorOffset)
  offsets.setDesiredOffset(colonToken, firstToken, operatorOffset)

  checkBranch(consequent, firstConsequentToken)

  if (isTokenOnSameLine(lastConsequentToken, firstAlternateToken))
    offsets.setDesiredOffset(firstAlternateToken, firstConsequentToken, 0)
  else
    checkBranch(alternate, firstAlternateToken)
}

/**
 * Check indentation for binary/logical operator tokens
 */
export function checkOperatorToken(ctx: IndentContext, left: ASTNode, right: ASTNode, operator: string) {
  const { tokenIndex, offsets } = ctx
  const tokens = tokenIndex.tokens
  const end = right.range[0]
  let idx = lowerBoundToken(tokens, left.range[1])
  while (idx < tokens.length && tokens[idx].range[1] <= end && tokens[idx].value !== operator)
    idx++

  const operatorToken = tokens[idx]
  const tokenAfterOperator = tokens[idx + 1]
  offsets.ignoreToken(operatorToken)
  offsets.ignoreToken(tokenAfterOperator)
  offsets.setDesiredOffset(tokenAfterOperator, operatorToken, 0)
}

/**
 * Check indentation for member expressions
 */
export function checkMemberExpression(
  ctx: IndentContext,
  node: Tree.MemberExpression | Tree.JSXMemberExpression | Tree.MetaProperty | Tree.TSIndexedAccessType | Tree.TSQualifiedName,
  object: ASTNode,
  property: ASTNode,
  computed = false,
) {
  const { tokenIndex, offsets, options } = ctx
  const tokens = tokenIndex.tokens
  const propStart = property.range[0]

  // Single scan between `object` and `property`: finds firstNonObjectToken AND counts closing parens
  const idx = lowerBoundToken(tokens, object.range[1])
  let objectParenCount = 0
  let firstNonObjectIdx = -1
  for (let i = idx; i < tokens.length && tokens[i].range[1] <= propStart; i++) {
    const t = tokens[i]
    if (isClosingParenToken(t)) {
      objectParenCount++
    }
    else if (firstNonObjectIdx === -1) {
      firstNonObjectIdx = i
    }
  }

  const firstNonObjectToken = tokens[firstNonObjectIdx]
  const secondNonObjectToken = tokens[firstNonObjectIdx + 1]
  const lastObjectToken = tokens[firstNonObjectIdx - 1]
  const firstObjectToken = objectParenCount
    ? tokenIndex.getTokenBefore(object, objectParenCount - 1)!
    : tokenIndex.getFirstToken(object)!
  const firstPropertyToken = computed ? firstNonObjectToken : secondNonObjectToken

  if (computed) {
    // For computed MemberExpressions, match the closing bracket with the opening bracket.
    offsets.setDesiredOffset(tokenIndex.getLastToken(node)!, firstNonObjectToken, 0)
    offsets.setDesiredOffsets(property.range, firstNonObjectToken, 1)
  }

  const offsetBase = isTokenOnSameLine(lastObjectToken, firstPropertyToken)
    ? lastObjectToken
    : firstObjectToken

  if (typeof options.MemberExpression === 'number') {
    offsets.setDesiredOffset(firstNonObjectToken, offsetBase, options.MemberExpression)
    offsets.setDesiredOffset(secondNonObjectToken, computed ? firstNonObjectToken : offsetBase, options.MemberExpression)
  }
  else {
    offsets.ignoreToken(firstNonObjectToken)
    offsets.ignoreToken(secondNonObjectToken)

    offsets.setDesiredOffset(firstNonObjectToken, offsetBase, 0)
    offsets.setDesiredOffset(secondNonObjectToken, firstNonObjectToken, 0)
  }
}

/**
 * Check indentation for block-like nodes (BlockStatement, ClassBody, TSInterfaceBody, TSEnumBody, TSModuleBlock)
 */
export function checkBlockLikeNode(ctx: IndentContext, node: Tree.BlockStatement | Tree.ClassBody | Tree.TSInterfaceBody | Tree.TSEnumBody | Tree.TSModuleBlock) {
  const { tokenIndex, offsets, options } = ctx
  let blockIndentLevel

  if (node.parent && isOuterIIFE(node.parent))
    blockIndentLevel = options.outerIIFEBody
  else if (node.parent && (node.parent.type === 'FunctionExpression' || node.parent.type === 'ArrowFunctionExpression'))
    blockIndentLevel = options.FunctionExpression.body
  else if (node.parent && node.parent.type === 'FunctionDeclaration')
    blockIndentLevel = options.FunctionDeclaration.body
  else
    blockIndentLevel = 1

  const firstToken = tokenIndex.getFirstToken(node)!

  if (!STATEMENT_LIST_PARENTS.has(node.parent.type))
    offsets.setDesiredOffset(firstToken, tokenIndex.getFirstToken(node.parent)!, 0)

  addElementListIndent(
    ctx,
    node.type === AST_NODE_TYPES.TSEnumBody
      ? node.members
      : node.body,
    firstToken,
    tokenIndex.getLastToken(node)!,
    blockIndentLevel,
  )
}

/**
 * Check indentation for class/interface heritage clauses
 */
export function checkHeritages(ctx: IndentContext, node: Tree.ClassDeclaration | Tree.ClassExpression | Tree.TSInterfaceDeclaration, heritages: ASTNode[]) {
  const { tokenIndex, offsets } = ctx
  const classToken = tokenIndex.getFirstToken(node)!
  const extendsToken = tokenIndex.getTokenBeforeMatching(heritages[0], isNotOpeningParenToken)!

  offsets.setDesiredOffsets([extendsToken.range[0], node.body.range[0]], classToken, 1)
}

/**
 * Check indentation for class properties
 */
export function checkClassProperty(ctx: IndentContext, node: Tree.PropertyDefinition | Tree.AccessorProperty | Tree.TSAbstractPropertyDefinition | Tree.TSAbstractAccessorProperty) {
  const { tokenIndex, offsets } = ctx
  const firstToken = tokenIndex.getFirstToken(node)!
  const lastToken = tokenIndex.getLastToken(node)!
  let keyLastToken: Token

  // Indent key.
  if (node.computed) {
    const bracketTokenL = tokenIndex.getTokenBeforeMatching(node.key, isOpeningBracketToken)!
    const bracketTokenR = keyLastToken = tokenIndex.getTokenAfterMatching(node.key, isClosingBracketToken)!
    const keyRange: [number, number] = [bracketTokenL.range[1], bracketTokenR.range[0]]

    if (bracketTokenL !== firstToken)
      offsets.setDesiredOffset(bracketTokenL, firstToken, 0)

    offsets.setDesiredOffsets(keyRange, bracketTokenL, 1)
    offsets.setDesiredOffset(bracketTokenR, bracketTokenL, 0)
  }
  else {
    const idToken = keyLastToken = tokenIndex.getFirstToken(node.key)!

    if (!node.decorators?.length && idToken !== firstToken)
      offsets.setDesiredOffset(idToken, firstToken, 1)
  }

  // Indent initializer.
  if (node.value) {
    const operator = tokenIndex.getTokenBeforeMatching(node.value, isEqToken)!
    checkAssignmentOperator(ctx, operator)

    if (isSemicolonToken(lastToken))
      offsets.setDesiredOffset(lastToken, operator, 1)
  }
  else if (isSemicolonToken(lastToken)) {
    offsets.setDesiredOffset(lastToken, keyLastToken, 1)
  }
}
