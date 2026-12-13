import type { ASTNode, SourceCode, Token, Tree } from '#types'
import { AST_NODE_TYPES, AST_TOKEN_TYPES } from '@typescript-eslint/types'
import { getTokenIndex } from '../token-index'

/**
 * A regular expression to match line terminators.
 * @see https://tc39.es/ecma262/multipage/ecmascript-language-lexical-grammar.html#prod-LineTerminator
 */
export const LINEBREAK_MATCHER = /\r\n|[\r\n\u2028\u2029]/

/**
 * Determines whether two adjacent tokens are on the same line.
 */
export function isTokenOnSameLine(left: ASTNode | Token, right: ASTNode | Token): boolean {
  return left.loc.end.line === right.loc.start.line
}

// Punctuator token predicates (direct, zero-allocation, JIT-inlineable)

export function isArrowToken(token: Token | null | undefined): token is Tree.PunctuatorToken & { value: '=>' } {
  return token != null && token.value === '=>' && token.type === AST_TOKEN_TYPES.Punctuator
}

export function isCommaToken(token: Token | null | undefined): token is Tree.PunctuatorToken & { value: ',' } {
  return token != null && token.value === ',' && token.type === AST_TOKEN_TYPES.Punctuator
}

export function isNotCommaToken(token: Token): boolean {
  return token.value !== ',' || token.type !== AST_TOKEN_TYPES.Punctuator
}

export function isSemicolonToken(token: Token | null | undefined): token is Tree.PunctuatorToken & { value: ';' } {
  return token != null && token.value === ';' && token.type === AST_TOKEN_TYPES.Punctuator
}

export function isNotSemicolonToken(token: Token): boolean {
  return token.value !== ';' || token.type !== AST_TOKEN_TYPES.Punctuator
}

export function isColonToken(token: Token | null | undefined): token is Tree.PunctuatorToken & { value: ':' } {
  return token != null && token.value === ':' && token.type === AST_TOKEN_TYPES.Punctuator
}

export function isOpeningParenToken(token: Token | null | undefined): token is Tree.PunctuatorToken & { value: '(' } {
  return token != null && token.value === '(' && token.type === AST_TOKEN_TYPES.Punctuator
}

export function isNotOpeningParenToken(token: Token): boolean {
  return token.value !== '(' || token.type !== AST_TOKEN_TYPES.Punctuator
}

export function isClosingParenToken(token: Token | null | undefined): token is Tree.PunctuatorToken & { value: ')' } {
  return token != null && token.value === ')' && token.type === AST_TOKEN_TYPES.Punctuator
}

export function isNotClosingParenToken(token: Token): boolean {
  return token.value !== ')' || token.type !== AST_TOKEN_TYPES.Punctuator
}

export function isOpeningBracketToken(token: Token | null | undefined): token is Tree.PunctuatorToken & { value: '[' } {
  return token != null && token.value === '[' && token.type === AST_TOKEN_TYPES.Punctuator
}

export function isClosingBracketToken(token: Token | null | undefined): token is Tree.PunctuatorToken & { value: ']' } {
  return token != null && token.value === ']' && token.type === AST_TOKEN_TYPES.Punctuator
}

export function isOpeningBraceToken(token: Token | null | undefined): token is Tree.PunctuatorToken & { value: '{' } {
  return token != null && token.value === '{' && token.type === AST_TOKEN_TYPES.Punctuator
}

export function isClosingBraceToken(token: Token | null | undefined): token is Tree.PunctuatorToken & { value: '}' } {
  return token != null && token.value === '}' && token.type === AST_TOKEN_TYPES.Punctuator
}

export function isOptionalChainPunctuator(token: Token | null | undefined): token is Tree.PunctuatorToken & { value: '?.' } {
  return token != null && token.value === '?.' && token.type === AST_TOKEN_TYPES.Punctuator
}

export function isNotOptionalChainPunctuator(token: Token | null | undefined): boolean {
  return token == null || token.value !== '?.' || token.type !== AST_TOKEN_TYPES.Punctuator
}

export function isTypeKeyword(token: Token | null | undefined): token is Tree.IdentifierToken & { value: 'type' } {
  return token != null && token.value === 'type' && token.type === AST_TOKEN_TYPES.Identifier
}

export function isCommentToken(token: Token | null | undefined): token is Tree.Comment {
  if (token == null)
    return false
  const t = token.type
  return t === 'Block' || t === 'Line' || (t as string) === 'Shebang'
}

// AST node predicates

export function isNodeOfTypes<T extends readonly AST_NODE_TYPES[]>(
  nodeTypes: T,
): (node: ASTNode | null | undefined) => node is Extract<ASTNode, { type: T[number] }> {
  if (nodeTypes.length <= 4) {
    return (node): node is Extract<ASTNode, { type: T[number] }> =>
      node != null && nodeTypes.includes(node.type as T[number])
  }
  const typeSet = new Set<string>(nodeTypes)
  return (node): node is Extract<ASTNode, { type: T[number] }> =>
    node != null && typeSet.has(node.type)
}

export function isIdentifier(node: ASTNode | null | undefined): node is Tree.Identifier {
  return node != null && node.type === AST_NODE_TYPES.Identifier
}

export function isVariableDeclarator(node: ASTNode | null | undefined): node is Tree.VariableDeclarator {
  return node != null && node.type === AST_NODE_TYPES.VariableDeclarator
}

export function isTSFunctionType(node: ASTNode | null | undefined): node is Tree.TSFunctionType {
  return node != null && node.type === AST_NODE_TYPES.TSFunctionType
}

export function isTSConstructorType(node: ASTNode | null | undefined): node is Tree.TSConstructorType {
  return node != null && node.type === AST_NODE_TYPES.TSConstructorType
}

export function isOptionalCallExpression(node: ASTNode | null | undefined): node is Tree.CallExpression & { optional: true } {
  return node != null && node.type === AST_NODE_TYPES.CallExpression && node.optional === true
}

export function isFunction(
  node: ASTNode | null | undefined,
): node is Tree.ArrowFunctionExpression | Tree.FunctionDeclaration | Tree.FunctionExpression {
  if (node == null)
    return false
  const t = node.type
  return t === AST_NODE_TYPES.ArrowFunctionExpression
    || t === AST_NODE_TYPES.FunctionDeclaration
    || t === AST_NODE_TYPES.FunctionExpression
}

const FUNCTION_OR_FUNCTION_TYPE_SET = /* @__PURE__ */ new Set<string>([
  AST_NODE_TYPES.ArrowFunctionExpression,
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.TSCallSignatureDeclaration,
  AST_NODE_TYPES.TSConstructorType,
  AST_NODE_TYPES.TSConstructSignatureDeclaration,
  AST_NODE_TYPES.TSDeclareFunction,
  AST_NODE_TYPES.TSEmptyBodyFunctionExpression,
  AST_NODE_TYPES.TSFunctionType,
  AST_NODE_TYPES.TSMethodSignature,
])

export function isFunctionOrFunctionType(
  node: ASTNode | null | undefined,
): node is
| Tree.ArrowFunctionExpression
| Tree.FunctionDeclaration
| Tree.FunctionExpression
| Tree.TSCallSignatureDeclaration
| Tree.TSConstructorType
| Tree.TSConstructSignatureDeclaration
| Tree.TSDeclareFunction
| Tree.TSEmptyBodyFunctionExpression
| Tree.TSFunctionType
| Tree.TSMethodSignature {
  return node != null && FUNCTION_OR_FUNCTION_TYPE_SET.has(node.type)
}

const CLASS_OR_TYPE_ELEMENT_SET = /* @__PURE__ */ new Set<string>([
  AST_NODE_TYPES.PropertyDefinition,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.MethodDefinition,
  AST_NODE_TYPES.TSAbstractPropertyDefinition,
  AST_NODE_TYPES.TSAbstractMethodDefinition,
  AST_NODE_TYPES.TSEmptyBodyFunctionExpression,
  AST_NODE_TYPES.TSIndexSignature,
  AST_NODE_TYPES.TSCallSignatureDeclaration,
  AST_NODE_TYPES.TSConstructSignatureDeclaration,
  AST_NODE_TYPES.TSMethodSignature,
  AST_NODE_TYPES.TSPropertySignature,
])

export function isClassOrTypeElement(
  node: ASTNode | null | undefined,
): node is Tree.ClassElement | Tree.TypeElement | Tree.FunctionExpression {
  return node != null && CLASS_OR_TYPE_ELEMENT_SET.has(node.type)
}

function getParentSyntaxParen(node: ASTNode, sourceCode: SourceCode): Token | null {
  const parent = node.parent
  if (!parent)
    return null

  const tokenIndex = getTokenIndex(sourceCode)

  switch (parent.type) {
    case 'CallExpression':
    case 'NewExpression':
      if (parent.arguments.length === 1 && parent.arguments[0] === node) {
        return tokenIndex.getTokenAfterMatching(
          parent.typeArguments || (parent as any).typeParameters || parent.callee,
          isOpeningParenToken,
        )
      }
      return null

    case 'DoWhileStatement':
      if (parent.test === node)
        return tokenIndex.getTokenAfterMatching(parent.body, isOpeningParenToken)
      return null

    case 'IfStatement':
    case 'WhileStatement':
      if (parent.test === node)
        return tokenIndex.getFirstToken(parent, 1)
      return null

    case 'ImportExpression':
      // the paren is not always the second token: `import.defer(...)`
      if (parent.source === node)
        return tokenIndex.getFirstTokenMatching(parent, isOpeningParenToken)
      return null

    case 'SwitchStatement':
      if (parent.discriminant === node)
        return tokenIndex.getFirstToken(parent, 1)
      return null

    case 'WithStatement':
      if (parent.object === node)
        return tokenIndex.getFirstToken(parent, 1)
      return null

    default:
      return null
  }
}

export function isParenthesized(times: number, node: ASTNode, sourceCode: SourceCode): boolean
export function isParenthesized(node: ASTNode, sourceCode: SourceCode): boolean
export function isParenthesized(
  timesOrNode: ASTNode | number,
  nodeOrSourceCode: ASTNode | SourceCode,
  optionalSourceCode?: SourceCode,
): boolean {
  let times: number
  let node: ASTNode
  let sourceCode: SourceCode

  if (typeof timesOrNode === 'number') {
    times = timesOrNode | 0
    node = nodeOrSourceCode as ASTNode
    sourceCode = optionalSourceCode!
    if (!(times >= 1))
      throw new TypeError('\'times\' should be a positive integer.')
  }
  else {
    times = 1
    node = timesOrNode
    sourceCode = nodeOrSourceCode as SourceCode
  }

  if (
    node == null
    || node.parent == null
    || (node.parent.type === 'CatchClause' && node.parent.param === node)
  ) {
    return false
  }

  const tokenIndex = getTokenIndex(sourceCode)
  let maybeLeftParen: ASTNode | Token | null = node
  let maybeRightParen: ASTNode | Token | null = node
  let parentSyntaxParen: Token | null | undefined

  do {
    maybeLeftParen = tokenIndex.getTokenBefore(maybeLeftParen)
    maybeRightParen = tokenIndex.getTokenAfter(maybeRightParen)

    if (
      maybeLeftParen == null
      || maybeRightParen == null
      || !isOpeningParenToken(maybeLeftParen)
      || !isClosingParenToken(maybeRightParen)
    ) {
      return false
    }

    if (parentSyntaxParen === undefined)
      parentSyntaxParen = getParentSyntaxParen(node, sourceCode)

    if (maybeLeftParen === parentSyntaxParen)
      return false
  } while (--times > 0)

  return true
}
