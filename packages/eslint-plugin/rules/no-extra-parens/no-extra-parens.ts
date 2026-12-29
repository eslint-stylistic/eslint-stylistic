import type { ASTNode, RuleFunction, RuleListener, Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import {
  AST_NODE_TYPES,
  canTokensBeAdjacent,
  getStaticPropertyName,
  isClosingParenToken,
  isDecimalInteger,
  isJSDocComment,
  isKeywordToken,
  isMixedLogicalAndCoalesceExpressions,
  isNodeOfTypes,
  isNotClosingParenToken,
  isNotOpeningParenToken,
  isOpeningBraceToken,
  isOpeningBracketToken,
  isOpeningParenToken,
  isParenthesized as isParenthesizedRaw,
  isRegExpLiteral,
  isSingleLine,
  isTokenOnSameLine,
  isTopLevelExpressionStatement,
  getPrecedence as precedence,
  skipChainExpression,
} from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { warnDeprecatedOptions } from '#utils/index'

/**
 * extends from https://github.com/typescript-eslint/typescript-eslint/blob/bd9e490eb76705ed4dec2f3f705eb18e4fe313e0/packages/utils/src/ast-utils/predicates.ts#L57
 *
 * Checks if a node is a type assertion:
 *
 * ``` ts
 * x as foo
 * <foo>x
 * x satisfies foo
 * ```
 */
const isTypeAssertion = isNodeOfTypes([
  AST_NODE_TYPES.TSAsExpression,
  AST_NODE_TYPES.TSSatisfiesExpression,
  AST_NODE_TYPES.TSTypeAssertion,
])

export default createRule<RuleOptions, MessageIds>({
  name: 'no-extra-parens',
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallow unnecessary parentheses',
    },
    fixable: 'code',
    schema: {
      anyOf: [
        {
          type: 'array',
          items: [
            {
              type: 'string',
              enum: ['functions'],
            },
          ],
          minItems: 0,
          maxItems: 1,
        },
        {
          type: 'array',
          items: [
            {
              type: 'string',
              enum: ['all'],
            },
            {
              type: 'object',
              properties: {
                conditionalAssign: { type: 'boolean' },
                ternaryOperandBinaryExpressions: { type: 'boolean' },
                nestedBinaryExpressions: { type: 'boolean' },
                returnAssign: { type: 'boolean' },
                ignoreJSX: {
                  type: 'string',
                  enum: [
                    'none',
                    'all',
                    'single-line',
                    'multi-line',
                  ],
                },
                /** @deprecated */
                enforceForArrowConditionals: { type: 'boolean' },
                enforceForSequenceExpressions: { type: 'boolean' },
                /** @deprecated */
                enforceForNewInMemberExpressions: { type: 'boolean' },
                enforceForFunctionPrototypeMethods: { type: 'boolean' },
                allowParensAfterCommentPattern: { type: 'string' },
                nestedConditionalExpressions: { type: 'boolean' },
                /** @deprecated */
                allowNodesInSpreadElement: {
                  type: 'object',
                  properties: {
                    ConditionalExpression: { type: 'boolean' },
                    LogicalExpression: { type: 'boolean' },
                    AwaitExpression: { type: 'boolean' },
                  },
                  additionalProperties: false,
                },
                ignoredNodes: {
                  type: 'array',
                  items: {
                    type: 'string',
                    not: {
                      type: 'string',
                      pattern: ':exit$',
                    },
                  },
                },
              },
              additionalProperties: false,
            },
          ],
          minItems: 0,
          maxItems: 2,
        },
      ],
    },
    defaultOptions: ['all'],
    messages: {
      unexpected: 'Unnecessary parentheses around expression.',
    },
  },
  create(context, [nodes, options]) {
    const sourceCode = context.sourceCode
    if (!sourceCode.text.includes('('))
      return {}

    const tokensToIgnore = new WeakSet()
    const reportedParens = new WeakSet<Token>()
    const ALL_NODES = nodes !== 'functions'
    const EXCEPT_COND_ASSIGN = ALL_NODES && options?.conditionalAssign === false
    const EXCEPT_COND_TERNARY = ALL_NODES && options?.ternaryOperandBinaryExpressions === false
    const IGNORE_NESTED_BINARY = ALL_NODES && options?.nestedBinaryExpressions === false
    const EXCEPT_RETURN_ASSIGN = ALL_NODES && options?.returnAssign === false
    const IGNORE_JSX = ALL_NODES && options?.ignoreJSX
    /** @deprecated */
    const IGNORE_ARROW_CONDITIONALS = ALL_NODES && options?.enforceForArrowConditionals === false
    const IGNORE_SEQUENCE_EXPRESSIONS = ALL_NODES && options?.enforceForSequenceExpressions === false
    /** @deprecated */
    const IGNORE_NEW_IN_MEMBER_EXPR = ALL_NODES && options?.enforceForNewInMemberExpressions === false
    const IGNORE_FUNCTION_PROTOTYPE_METHODS = ALL_NODES && options?.enforceForFunctionPrototypeMethods === false
    const ALLOW_PARENS_AFTER_COMMENT_PATTERN = ALL_NODES && options?.allowParensAfterCommentPattern
    const ALLOW_NESTED_TERNARY = ALL_NODES && options?.nestedConditionalExpressions === false
    /** @deprecated */
    const ALLOW_NODES_IN_SPREAD = ALL_NODES && options
      && new Set(Object.entries(options.allowNodesInSpreadElement || {}).filter(([_, value]) => value).map(([key]) => key))

    warnDeprecatedOptions(
      options,
      ['enforceForArrowConditionals', 'enforceForNewInMemberExpressions', 'allowNodesInSpreadElement'],
      'ignoredNodes',
      'no-extra-parens',
    )

    const PRECEDENCE_OF_ASSIGNMENT_EXPR = precedence({ type: 'AssignmentExpression' } as Tree.AssignmentExpression) as 1
    const PRECEDENCE_OF_LOGICAL_EXPR = precedence({ type: 'LogicalExpression', operator: '||' } as Tree.LogicalExpression) as 4
    const PRECEDENCE_OF_RELATIONAL_EXPR = precedence({ type: 'BinaryExpression', operator: '<' } as Tree.BinaryExpression) as 10
    const PRECEDENCE_OF_UPDATE_EXPR = precedence({ type: 'UpdateExpression' } as Tree.UpdateExpression) as 17

    type ReportsBuffer = {
      upper: ReportsBuffer
      inExpressionNodes: ASTNode[]
      reports: { node: ASTNode, finishReport: () => void }[]
    } | undefined
    let reportsBuffer: ReportsBuffer

    /**
     * Finds the path from the given node to the specified ancestor.
     * @param node First node in the path.
     * @param ancestor Last node in the path.
     * @returns Path, including both nodes.
     * @throws {Error} If the given node does not have the specified ancestor.
     */
    function pathToAncestor(node: ASTNode, ancestor: ASTNode) {
      const path = [node]
      let currentNode: ASTNode | null | undefined = node

      while (currentNode !== ancestor) {
        currentNode = currentNode.parent

        if (currentNode === null || currentNode === undefined)
          throw new Error('Nodes are not in the ancestor-descendant relationship.')

        path.push(currentNode)
      }

      return path
    }

    /**
     * Finds the path from the given node to the specified descendant.
     * @param node First node in the path.
     * @param descendant Last node in the path.
     * @returns Path, including both nodes.
     * @throws {Error} If the given node does not have the specified descendant.
     */
    function pathToDescendant(node: ASTNode, descendant: ASTNode) {
      return pathToAncestor(descendant, node).reverse()
    }

    /**
     * Checks whether the syntax of the given ancestor of an 'in' expression inside a for-loop initializer
     * is preventing the 'in' keyword from being interpreted as a part of an ill-formed for-in loop.
     * @param node Ancestor of an 'in' expression.
     * @param child Child of the node, ancestor of the same 'in' expression or the 'in' expression itself.
     * @returns True if the keyword 'in' would be interpreted as the 'in' operator, without any parenthesis.
     */
    function isSafelyEnclosingInExpression(node: ASTNode, child: ASTNode) {
      switch (node.type) {
        case 'ArrayExpression':
        case 'ArrayPattern':
        case 'BlockStatement':
        case 'ObjectExpression':
        case 'ObjectPattern':
        case 'TemplateLiteral':
          return true
        case 'ArrowFunctionExpression':
        case 'FunctionExpression':
          // @ts-expect-error type cast
          return node.params.includes(child)
        case 'CallExpression':
        case 'NewExpression':
          // @ts-expect-error type cast
          return node.arguments.includes(child)
        case 'MemberExpression':
          return node.computed && node.property === child
        case 'ConditionalExpression':
          return node.consequent === child
        default:
          return false
      }
    }

    /**
     * Starts a new reports buffering. Warnings will be stored in a buffer instead of being reported immediately.
     * An additional logic that requires multiple nodes (e.g. a whole subtree) may dismiss some of the stored warnings.
     */
    function startNewReportsBuffering() {
      reportsBuffer = {
        upper: reportsBuffer,
        inExpressionNodes: [],
        reports: [],
      }
    }

    /**
     * Ends the current reports buffering.
     */
    function endCurrentReportsBuffering() {
      const { upper, inExpressionNodes, reports } = reportsBuffer ?? {}

      if (upper) {
        upper.inExpressionNodes.push(...inExpressionNodes ?? [])
        upper.reports.push(...reports ?? [])
      }
      else {
        // flush remaining reports
        reports?.forEach(({ finishReport }) => finishReport())
      }

      reportsBuffer = upper
    }

    /**
     * Checks whether the given node is in the current reports buffer.
     * @param node Node to check.
     * @returns True if the node is in the current buffer, false otherwise.
     */
    function isInCurrentReportsBuffer(node: ASTNode) {
      return reportsBuffer?.reports.some(r => r.node === node)
    }

    /**
     * Removes the given node from the current reports buffer.
     * @param node Node to remove.
     */
    function removeFromCurrentReportsBuffer(node: ASTNode) {
      if (reportsBuffer)
        reportsBuffer.reports = reportsBuffer.reports.filter(r => r.node !== node)
    }

    /**
     * Determines whether the given node is a `call` or `apply` method call, invoked directly on a `FunctionExpression` node.
     * Example: function(){}.call()
     * @param node The node to be checked.
     * @returns True if the node is an immediate `call` or `apply` method call.
     * @private
     */
    function isImmediateFunctionPrototypeMethodCall(node: ASTNode) {
      const callNode = skipChainExpression(node)

      if (callNode.type !== 'CallExpression')
        return false

      const callee = skipChainExpression(callNode.callee)

      return (
        callee.type === 'MemberExpression'
        && callee.object.type === 'FunctionExpression'
        && ['call', 'apply'].includes(getStaticPropertyName(callee)!)
      )
    }

    /**
     * Determines if this rule should be enforced for a node given the current configuration.
     * @param node The node to be checked.
     * @returns True if the rule should be enforced for this node.
     * @private
     */
    function ruleApplies(node: ASTNode) {
      if (!ALL_NODES) {
        const t = node.type
        return t === 'FunctionExpression'
          || t === 'ArrowFunctionExpression'
      }

      if (IGNORE_JSX && (node.type === 'JSXElement' || node.type === 'JSXFragment')) {
        switch (IGNORE_JSX) {
          // Exclude this JSX element from linting
          case 'all':
            return false

          // Exclude this JSX element if it is multi-line element
          case 'multi-line':
            return isSingleLine(node)

          // Exclude this JSX element if it is single-line element
          case 'single-line':
            return !isSingleLine(node)

          // Nothing special to be done for JSX elements
          case 'none':
            break

          // no default
        }
      }

      if (IGNORE_SEQUENCE_EXPRESSIONS && node.type === 'SequenceExpression')
        return false

      if (IGNORE_FUNCTION_PROTOTYPE_METHODS && isImmediateFunctionPrototypeMethodCall(node))
        return false

      return true
    }

    /**
     * Determines if a node is surrounded by parentheses.
     * @param node The node to be checked.
     * @returns True if the node is parenthesised.
     * @private
     */
    function isParenthesised(node: ASTNode) {
      return isParenthesizedRaw(1, node, sourceCode)
    }

    /**
     * Determines if a node is surrounded by parentheses twice.
     * @param node The node to be checked.
     * @returns True if the node is doubly parenthesised.
     * @private
     */
    function isParenthesisedTwice(node: ASTNode) {
      return isParenthesizedRaw(2, node, sourceCode)
    }

    /**
     * Determines if a node is surrounded by (potentially) invalid parentheses.
     * @param node The node to be checked.
     * @returns True if the node is incorrectly parenthesised.
     * @private
     */
    function hasExcessParens(node: ASTNode) {
      return ruleApplies(node) && isParenthesised(node)
    }

    /**
     * Determines if a node that is expected to be parenthesised is surrounded by
     * (potentially) invalid extra parentheses.
     * @param node The node to be checked.
     * @returns True if the node is has an unexpected extra pair of parentheses.
     * @private
     */
    function hasDoubleExcessParens(node: ASTNode) {
      return ruleApplies(node) && isParenthesisedTwice(node)
    }

    /**
     * Determines if a node that is expected to be parenthesised is surrounded by
     * (potentially) invalid extra parentheses with considering precedence level of the node.
     * If the preference level of the node is not higher or equal to precedence lower limit, it also checks
     * whether the node is surrounded by parentheses twice or not.
     * @param node The node to be checked.
     * @param precedenceLowerLimit The lower limit of precedence.
     * @returns True if the node is has an unexpected extra pair of parentheses.
     * @private
     */
    function hasExcessParensWithPrecedence(node: ASTNode, precedenceLowerLimit: number) {
      return ruleApplies(node)
        && (
          precedence(node) >= precedenceLowerLimit
            ? isParenthesised(node)
            : isParenthesisedTwice(node)
        )
    }

    /**
     * Determines if a node test expression is allowed to have a parenthesised assignment
     * @param node The node to be checked.
     * @returns True if the assignment can be parenthesised.
     * @private
     */
    function isCondAssignException(node: Tree.ConditionalExpression | Tree.DoWhileStatement | Tree.WhileStatement | Tree.IfStatement | Tree.ForStatement) {
      return EXCEPT_COND_ASSIGN && node.test && node.test.type === 'AssignmentExpression'
    }

    /**
     * Determines if a node is in a return statement
     * @param node The node to be checked.
     * @returns True if the node is in a return statement.
     * @private
     */
    function isInReturnStatement(node: ASTNode) {
      for (let currentNode = node; currentNode; currentNode = currentNode.parent!) {
        if (
          currentNode.type === 'ReturnStatement'
          || (currentNode.type === 'ArrowFunctionExpression' && currentNode.body.type !== 'BlockStatement')
        ) {
          return true
        }
      }

      return false
    }

    /**
     * Determines if a constructor function is newed-up with parens
     * @param newExpression The NewExpression node to be checked.
     * @returns True if the constructor is called with parens.
     * @private
     */
    function isNewExpressionWithParens(newExpression: Tree.NewExpression) {
      const lastToken = sourceCode.getLastToken(newExpression)!
      const penultimateToken = sourceCode.getTokenBefore(lastToken)!

      return newExpression.arguments.length > 0
        || (

      // The expression should end with its own parens, e.g., new new foo() is not a new expression with parens
          isOpeningParenToken(penultimateToken)
          && isClosingParenToken(lastToken)
          && newExpression.callee.range[1] < newExpression.range[1]
        )
    }

    /**
     * Checks whether a node is a MemberExpression at NewExpression's callee.
     * @param node node to check.
     * @returns True if the node is a MemberExpression at NewExpression's callee. false otherwise.
     */
    function isMemberExpInNewCallee(node: ASTNode): boolean {
      if (node.type === 'MemberExpression') {
        return node.parent.type === 'NewExpression' && node.parent.callee === node
          ? true
          : 'object' in node.parent && node.parent.object === node && isMemberExpInNewCallee(node.parent)
      }
      return false
    }

    /**
     * Check if a member expression contains a call expression
     * @param node MemberExpression node to evaluate
     * @returns true if found, false if not
     */
    function doesMemberExpressionContainCallExpression(node: Tree.MemberExpression) {
      let currentNode = node.object
      let currentNodeType = node.object.type

      while (currentNodeType === 'MemberExpression') {
        if (!('object' in currentNode))
          break
        currentNode = currentNode.object
        currentNodeType = currentNode.type
      }

      return currentNodeType === 'CallExpression'
    }

    /**
     * Determines if a node is or contains an assignment expression
     * @param node The node to be checked.
     * @returns True if the node is or contains an assignment expression.
     * @private
     */
    function containsAssignment(node: ASTNode) {
      if (node.type === 'AssignmentExpression')
        return true

      if (node.type === 'ConditionalExpression'
        && (node.consequent.type === 'AssignmentExpression' || node.alternate.type === 'AssignmentExpression')) {
        return true
      }

      if ('left' in node && ((node.left && node.left.type === 'AssignmentExpression')
        || (node.right && node.right.type === 'AssignmentExpression'))) {
        return true
      }

      return false
    }

    /**
     * Determines if a node is contained by or is itself a return statement and is allowed to have a parenthesised assignment
     * @param node The node to be checked.
     * @returns True if the assignment can be parenthesised.
     * @private
     */
    function isReturnAssignException(node: ASTNode) {
      if (!EXCEPT_RETURN_ASSIGN || !isInReturnStatement(node))
        return false

      if (node.type === 'ReturnStatement')
        return node.argument && containsAssignment(node.argument)

      if (node.type === 'ArrowFunctionExpression' && node.body.type !== 'BlockStatement')
        return containsAssignment(node.body)

      return containsAssignment(node)
    }

    /**
     * Determines whether a node should be preceded by an additional space when removing parens
     * @param node node to evaluate; must be surrounded by parentheses
     * @returns `true` if a space should be inserted before the node
     * @private
     */
    function requiresLeadingSpace(node: ASTNode) {
      const leftParenToken = sourceCode.getTokenBefore(node)!
      const tokenBeforeLeftParen = sourceCode.getTokenBefore(leftParenToken, { includeComments: true })!
      const tokenAfterLeftParen = sourceCode.getTokenAfter(leftParenToken, { includeComments: true })!

      return tokenBeforeLeftParen
        && tokenBeforeLeftParen.range[1] === leftParenToken.range[0]
        && leftParenToken.range[1] === tokenAfterLeftParen.range[0]
        && !canTokensBeAdjacent(tokenBeforeLeftParen, tokenAfterLeftParen)
    }

    /**
     * Determines whether a node should be followed by an additional space when removing parens
     * @param node node to evaluate; must be surrounded by parentheses
     * @returns `true` if a space should be inserted after the node
     * @private
     */
    function requiresTrailingSpace(node: ASTNode) {
      const nextTwoTokens = sourceCode.getTokensAfter(node, { count: 2 })
      const rightParenToken = nextTwoTokens[0]
      const tokenAfterRightParen = nextTwoTokens[1]
      const tokenBeforeRightParen = sourceCode.getLastToken(node)!

      return rightParenToken && tokenAfterRightParen
        && !sourceCode.isSpaceBetween(rightParenToken, tokenAfterRightParen)
        && !canTokensBeAdjacent(tokenBeforeRightParen, tokenAfterRightParen)
    }

    /**
     * Determines if a given expression node is an IIFE
     * @param node The node to check
     * @returns `true` if the given node is an IIFE
     */
    function isIIFE(node: ASTNode) {
      const maybeCallNode = skipChainExpression(node)

      return maybeCallNode.type === 'CallExpression' && maybeCallNode.callee.type === 'FunctionExpression'
    }

    /**
     * Determines if the given node can be the assignment target in destructuring or the LHS of an assignment.
     * This is to avoid an autofix that could change behavior because parsers mistakenly allow invalid syntax,
     * such as `(a = b) = c` and `[(a = b) = c] = []`. Ideally, this function shouldn't be necessary.
     * @param [node] The node to check
     * @returns `true` if the given node can be a valid assignment target
     */
    function canBeAssignmentTarget(node: ASTNode) {
      return !!(node && (node.type === 'Identifier' || node.type === 'MemberExpression'))
    }

    /**
     * Checks if the left-hand side of an assignment is an identifier, the operator is one of
     * `=`, `&&=`, `||=` or `??=` and the right-hand side is an anonymous class or function.
     *
     * As per https://tc39.es/ecma262/#sec-assignment-operators-runtime-semantics-evaluation, an
     * assignment involving one of the operators `=`, `&&=`, `||=` or `??=` where the right-hand
     * side is an anonymous class or function and the left-hand side is an *unparenthesized*
     * identifier has different semantics than other assignments.
     * Specifically, when an expression like `foo = function () {}` is evaluated, `foo.name`
     * will be set to the string "foo", i.e. the identifier name. The same thing does not happen
     * when evaluating `(foo) = function () {}`.
     * Since the parenthesizing of the identifier in the left-hand side is significant in this
     * special case, the parentheses, if present, should not be flagged as unnecessary.
     * @param node an AssignmentExpression node.
     * @returns `true` if the left-hand side of the assignment is an identifier, the
     * operator is one of `=`, `&&=`, `||=` or `??=` and the right-hand side is an anonymous
     * class or function; otherwise, `false`.
     */
    function isAnonymousFunctionAssignmentException({ left, operator, right }: Tree.AssignmentExpression) {
      if (left.type === 'Identifier' && ['=', '&&=', '||=', '??='].includes(operator)) {
        const rhsType = right.type

        if (rhsType === 'ArrowFunctionExpression')
          return true

        if ((rhsType === 'FunctionExpression' || rhsType === 'ClassExpression') && !right.id)
          return true
      }
      return false
    }

    /**
     * Checks if a node is fixable.
     * A node is fixable if removing a single pair of surrounding parentheses does not turn it
     * into a directive after fixing other nodes.
     * Almost all nodes are fixable, except if all of the following conditions are met:
     * The node is a string Literal
     * It has a single pair of parentheses
     * It is the only child of an ExpressionStatement, apart from type assertions, which compile away
     * @param node The node to evaluate.
     * @returns Whether or not the node is fixable.
     * @private
     */
    function isFixable(node: ASTNode) {
      // if it's not a string literal it can be autofixed
      if (node.type !== 'Literal' || typeof node.value !== 'string')
        return true

      if (isParenthesisedTwice(node))
        return true

      let parent = node.parent!
      while (isTypeAssertion(parent))
        parent = parent.parent!

      return !isTopLevelExpressionStatement(parent)
    }

    /**
     * Checks if the parentheses are allowed by a preceding comment directive,
     * such as a JSDoc `@type` cast or a user-specified comment pattern.
     */
    function isAllowedByCommentDirective(leftParenToken: Token) {
      const comments = sourceCode.getCommentsBefore(leftParenToken)
      if (comments.length === 0)
        return false

      const lastComment = comments.at(-1)!

      if (isJSDocComment(lastComment) && /@type\s*\{[^}]+\}/.test(lastComment.value))
        return true

      if (ALLOW_PARENS_AFTER_COMMENT_PATTERN) {
        const ignorePattern = new RegExp(ALLOW_PARENS_AFTER_COMMENT_PATTERN, 'u')
        if (ignorePattern.test(lastComment.value))
          return true
      }

      return false
    }

    /**
     * Checks whether an instantiation expression such as `a<T>` can be unwrapped before the token
     * that follows `token`. TypeScript only treats `<T>` as type arguments if the next token can't
     * continue the expression, so `a<T> + b` is parsed as `a < T > +b`, `a<T>()` is a call with type
     * arguments, and `a<T>.b` is a syntax error.
     * @param node the instantiation expression
     * @param token the closing paren to remove
     * @returns true if the type arguments keep their meaning without the parens
     * @private
     */
    function canEndInstantiationExpression(node: ASTNode, token: Token) {
      if (node.parent?.type === 'NewExpression' && node.parent.callee === node)
        return false

      const nextToken = sourceCode.getTokenAfter(token)
      if (!nextToken)
        return true
      if (nextToken.type === 'Template')
        return false
      if (nextToken.type === 'Identifier' && nextToken.value === 'of')
        return !isTokenOnSameLine(sourceCode.getLastToken(node)!, nextToken)
      if (nextToken.type !== 'Punctuator')
        return true

      switch (nextToken.value) {
        case '(':
        case '+':
        case '-':
        case '<':
        case '.':
          return false
        case '?.': {
          const afterOptional = sourceCode.getTokenAfter(nextToken)
          return !!afterOptional
            && afterOptional.type === 'Punctuator'
            && (afterOptional.value === '(' || afterOptional.value === '[' || afterOptional.value === '<')
        }
        case '[':
        case '++':
        case '--':
        case '!':
          // the line break that matters is the one after `>`, which stays when the paren is removed
          return !isTokenOnSameLine(sourceCode.getLastToken(node)!, nextToken)
        default:
          return !nextToken.value.startsWith('>')
      }
    }

    /**
     * Gets the leading `|` or `&` of a parenthesized union or intersection type
     * if the token before the parens is the same operator.
     * @param node node to evaluate
     * @param leftParenToken the opening paren that will be removed
     * @private
     */
    function getRedundantLeadingTypeOperator(node: ASTNode, leftParenToken: Token) {
      if (node.type !== 'TSUnionType' && node.type !== 'TSIntersectionType')
        return null

      const operator = node.type === 'TSUnionType'
        ? '|'
        : '&'
      const firstToken = sourceCode.getFirstToken(node)!
      const tokenBeforeLeftParen = sourceCode.getTokenBefore(leftParenToken)

      if (
        firstToken.value === operator
        && tokenBeforeLeftParen?.value === operator
        && sourceCode.getTokenAfter(leftParenToken) === firstToken
      ) {
        return firstToken
      }

      return null
    }

    /**
     * Determines whether parentheses that stay, those of an ancestor, already open before the first token of a node.
     * Ancestors are checked before their descendants, so any that lose their parentheses have been reported by now.
     * @param node The node to check.
     * @returns True if an ancestor starts with the same token and keeps its parentheses.
     * @private
     */
    function startsInKeptParens(node: ASTNode) {
      const firstToken = sourceCode.getFirstToken(node)
      let ancestor = node.parent
      while (ancestor && sourceCode.getFirstToken(ancestor, isNotOpeningParenToken) === firstToken) {
        if (isParenthesised(ancestor) && !reportedParens.has(sourceCode.getTokenBefore(ancestor)!))
          return true
        ancestor = ancestor.parent
      }
      return false
    }

    /**
     * Report the node
     * @param node node to evaluate
     * @private
     */
    function report(node: ASTNode) {
      let leftParenToken = sourceCode.getTokenBefore(node)!
      let rightParenToken = sourceCode.getTokenAfter(node)!

      if (!isParenthesisedTwice(node)) {
        if (tokensToIgnore.has(sourceCode.getFirstToken(node)!) && !(ALL_NODES && startsInKeptParens(node)))
          return

        if (isIIFE(node) && !('callee' in node && isParenthesised(node.callee)))
          return

        if (node.type === 'TSInstantiationExpression' && !canEndInstantiationExpression(node, rightParenToken))
          return
      }

      let parenLayers = 2
      while (isAllowedByCommentDirective(leftParenToken)) {
        if (!isParenthesizedRaw(parenLayers, node, sourceCode))
          return
        leftParenToken = sourceCode.getTokenBefore(leftParenToken, isOpeningParenToken)!
        rightParenToken = sourceCode.getTokenAfter(rightParenToken, isClosingParenToken)!
        parenLayers++
      }

      const tokenBeforeLeftParen = sourceCode.getTokenBefore(leftParenToken)

      // Without the parentheses, a line break after `return`, `throw` or `yield` would end the statement
      if (
        isKeywordToken(tokenBeforeLeftParen)
        && ['return', 'throw', 'yield'].includes(tokenBeforeLeftParen.value)
        && !isTokenOnSameLine(tokenBeforeLeftParen, sourceCode.getTokenAfter(leftParenToken)!)
        && sourceCode.getNodeByRangeIndex(tokenBeforeLeftParen.range[0])!.range[1] >= node.range[1]
      ) {
        return
      }

      // Without the parentheses, a line break before `[` would end the type
      if (
        (node.parent?.type === 'TSArrayType' && node.parent.elementType === node)
        || (node.parent?.type === 'TSIndexedAccessType' && node.parent.objectType === node)
      ) {
        const tokenAfterRightParen = sourceCode.getTokenAfter(rightParenToken)
        if (
          tokenAfterRightParen
          && isOpeningBracketToken(tokenAfterRightParen)
          && !isTokenOnSameLine(sourceCode.getTokenBefore(rightParenToken)!, tokenAfterRightParen)
        ) {
          return
        }
      }

      /**
       * Finishes reporting
       * @private
       */
      function finishReport() {
        context.report({
          node,
          loc: leftParenToken.loc,
          messageId: 'unexpected',
          fix: isFixable(node)
            ? (fixer) => {
                const fixes = [
                  fixer.replaceText(leftParenToken, requiresLeadingSpace(node)
                    ? ' '
                    : ''),
                  fixer.replaceText(rightParenToken, requiresTrailingSpace(node)
                    ? ' '
                    : ''),
                ]

                // `A | (| B | C)`: drop the leading `|` too, as `A | | B | C` is a syntax error
                const leadingOperator = getRedundantLeadingTypeOperator(node, leftParenToken)
                if (leadingOperator) {
                  const tokenAfterOperator = sourceCode.getTokenAfter(leadingOperator, { includeComments: true })!
                  fixes.push(fixer.removeRange([leadingOperator.range[0], tokenAfterOperator.range[0]]))
                }

                return fixes
              }
            : null,
        })
      }

      reportedParens.add(leftParenToken)

      if (reportsBuffer) {
        reportsBuffer.reports.push({ node, finishReport })
        return
      }

      finishReport()
    }

    /**
     * Evaluate a argument of the node.
     * @param node node to evaluate
     * @private
     */
    function checkArgumentWithPrecedence(node: ASTNode) {
      if ('argument' in node && node.argument && hasExcessParensWithPrecedence(node.argument, precedence(node)))
        report(node.argument)
    }

    /**
     * Evaluate binary logicals
     * @param node node to evaluate
     * @private
     */
    function checkBinaryLogical(node: Tree.BinaryExpression | Tree.LogicalExpression) {
      function shouldSkip(expression: ASTNode) {
        if (expression.type === 'TSTypeAssertion')
          return !hasDoubleExcessParens(expression)

        return (
          IGNORE_NESTED_BINARY
          && (expression.type === 'BinaryExpression' || expression.type === 'LogicalExpression')
        )
        || !hasExcessParens(expression)
      }

      /**
       * `as` and `satisfies` bind like a relational operator, but without parentheses,
       * their type would take in a following `|`, `&`, `<` or `?`.
       */
      function getOperandPrecedence(expression: ASTNode) {
        if (expression.type !== 'TSAsExpression' && expression.type !== 'TSSatisfiesExpression')
          return precedence(expression)

        const tokenAfterParens = sourceCode.getTokenAfter(expression, { skip: 1 })

        return tokenAfterParens && ['|', '&', '<', '?'].includes(tokenAfterParens.value)
          ? precedence(expression)
          : PRECEDENCE_OF_RELATIONAL_EXPR
      }

      const nodePrecedence = precedence(node)
      const isExponentiation = node.operator === '**'

      if (!shouldSkip(node.left)) {
        const leftPrecedence = getOperandPrecedence(node.left)

        if (
          !(['AwaitExpression', 'UnaryExpression'].includes(node.left.type) && isExponentiation)
          && !isMixedLogicalAndCoalesceExpressions(node.left, node)
          && (leftPrecedence > nodePrecedence || (leftPrecedence === nodePrecedence && !isExponentiation))
          || isParenthesisedTwice(node.left)
        ) {
          report(node.left)
        }
      }

      if (!shouldSkip(node.right)) {
        const rightPrecedence = getOperandPrecedence(node.right)

        if (
          !isMixedLogicalAndCoalesceExpressions(node.right, node)
          && (rightPrecedence > nodePrecedence || (rightPrecedence === nodePrecedence && isExponentiation))
          || isParenthesisedTwice(node.right)
        ) {
          report(node.right)
        }
      }
    }

    function checkCallNew(
      node: Tree.CallExpression | Tree.NewExpression,
    ): void {
      const callee = node.callee

      if (hasExcessParensWithPrecedence(callee, precedence(node))) {
        if (
          hasDoubleExcessParens(callee)
          || !(
            isIIFE(node)
            // (new A)(); new (new A)();
            || (
              callee.type === 'NewExpression'
              && !isNewExpressionWithParens(callee)
              && !(
                node.type === 'NewExpression'
                && !isNewExpressionWithParens(node)
              )
            )

            // new (a().b)(); new (a.b().c);
            || (
              node.type === 'NewExpression'
              && callee.type === 'MemberExpression'
              && doesMemberExpressionContainCallExpression(callee)
            )

            // (a?.b)(); (a?.())();
            || (
              (!('optional' in node) || !node.optional)
              && callee.type === 'ChainExpression'
            )
          )
        ) {
          report(node.callee)
        }
      }

      node.arguments.forEach((arg) => {
        if (hasExcessParensWithPrecedence(arg, PRECEDENCE_OF_ASSIGNMENT_EXPR))
          report(arg)
      })
    }

    /**
     * Check the parentheses around the super class of the given class definition.
     * @param node The node of class declarations to check.
     */
    function checkClass(node: Tree.ClassExpression | Tree.ClassDeclaration) {
      if (!node.superClass)
        return

      /**
       * If `node.superClass` is a LeftHandSideExpression, parentheses are extra.
       * Otherwise, parentheses are needed.
       */
      const hasExtraParens = precedence(node.superClass) > PRECEDENCE_OF_UPDATE_EXPR
        ? hasExcessParens(node.superClass)
        : hasDoubleExcessParens(node.superClass)

      if (hasExtraParens)
        report(node.superClass)
    }

    /**
     * Checks the parentheses for an ExpressionStatement or ExportDefaultDeclaration
     * @param node The ExpressionStatement.expression or ExportDefaultDeclaration.declaration node
     */
    function checkExpressionOrExportStatement(node: Tree.ExportDefaultDeclaration | Tree.ExpressionStatement | Tree.DefaultExportDeclarations) {
      const firstToken = isParenthesised(node)
        ? sourceCode.getTokenBefore(node)!
        : sourceCode.getFirstToken(node)!
      const secondToken = sourceCode.getTokenAfter(firstToken, isNotOpeningParenToken)!
      const thirdToken = secondToken
        ? sourceCode.getTokenAfter(secondToken)
        : null
      const tokenAfterClosingParens = secondToken
        ? sourceCode.getTokenAfter(secondToken, isNotClosingParenToken)
        : null

      if (
        isOpeningParenToken(firstToken)
        && (
          isOpeningBraceToken(secondToken)
          || isKeywordToken(secondToken) && (
            secondToken.value === 'function'
            || secondToken.value === 'class'
          )
          || node.parent.type !== 'ExportDefaultDeclaration'
          && secondToken
          && secondToken.value === 'let'
          && (isKeywordToken(secondToken) || secondToken.type === 'Identifier')
          && tokenAfterClosingParens
          && (
            isOpeningBracketToken(tokenAfterClosingParens)
            || tokenAfterClosingParens.type === 'Identifier'
          )
          || secondToken && secondToken.type === 'Identifier' && secondToken.value === 'async' && isKeywordToken(thirdToken) && thirdToken.value === 'function'
        )
      ) {
        tokensToIgnore.add(secondToken)
      }

      const hasExtraParens = node.parent.type === 'ExportDefaultDeclaration'
        ? hasExcessParensWithPrecedence(node, PRECEDENCE_OF_ASSIGNMENT_EXPR)
        : hasExcessParens(node)

      if (hasExtraParens)
        report(node)
    }

    function checkClassProperty(node: Tree.PropertyDefinition | Tree.AccessorProperty) {
      if (node.computed && hasExcessParensWithPrecedence(node.key, PRECEDENCE_OF_ASSIGNMENT_EXPR))
        report(node.key)

      if (node.value && hasExcessParensWithPrecedence(node.value, PRECEDENCE_OF_ASSIGNMENT_EXPR))
        report(node.value)
    }

    function checkSpread(node: Tree.SpreadElement | Tree.JSXSpreadAttribute) {
      if (ALLOW_NODES_IN_SPREAD && ALLOW_NODES_IN_SPREAD.has(node.argument.type))
        return

      if (!hasExcessParensWithPrecedence(node.argument, PRECEDENCE_OF_ASSIGNMENT_EXPR))
        return

      report(node.argument)
    }

    function checkTSBinaryType(node: Tree.TSUnionType | Tree.TSIntersectionType) {
      node.types.forEach((type) => {
        const shouldReport = IGNORE_NESTED_BINARY && isNodeOfTypes([AST_NODE_TYPES.TSUnionType, AST_NODE_TYPES.TSIntersectionType])(type)
          ? isParenthesisedTwice(type)
          : hasExcessParensWithPrecedence(type, precedence(node))

        if (shouldReport)
          report(type)
      })
    }

    /**
     * Determines whether the `let` that starts a `for` head is inside a type assertion. Only the TypeScript
     * parser accepts type assertions, and it reads any `for` head that starts with `let` as a declaration.
     * @param letToken The `let` token.
     * @param head The `for` head expression.
     * @returns True if the `let` is inside a type assertion.
     * @private
     */
    function isLetInTypeAssertion(letToken: Token, head: ASTNode) {
      let node = sourceCode.getNodeByRangeIndex(letToken.range[0])!
      while (node !== head && !isTypeAssertion(node))
        node = node.parent!

      return isTypeAssertion(node)
    }

    function checkTypeAssertionOperand(node: Tree.TSAsExpression | Tree.TSSatisfiesExpression) {
      if (
        hasExcessParensWithPrecedence(node.expression, PRECEDENCE_OF_RELATIONAL_EXPR)
        // Without the parentheses, a line break before `as` or `satisfies` would end the expression
        && isTokenOnSameLine(sourceCode.getLastToken(node.expression)!, sourceCode.getTokenAfter(node.expression, isNotClosingParenToken)!)
      ) {
        report(node.expression)
      }
    }

    // TODO: Maybe we can add `ignoreNodes` to `createRule`, so that every rule can specific AST Nodes to ignore.
    const baseListeners: RuleListener = {
      ArrayExpression(node) {
        node.elements.forEach((ele) => {
          if (!!ele && hasExcessParensWithPrecedence(ele, PRECEDENCE_OF_ASSIGNMENT_EXPR))
            report(ele)
        })
      },
      ArrayPattern(node) {
        node.elements.forEach((ele) => {
          if (!!ele && canBeAssignmentTarget(ele) && hasExcessParens(ele))
            report(ele)
        })
      },
      ArrowFunctionExpression(node) {
        const firstBodyToken = sourceCode.getFirstToken(node.body, isNotOpeningParenToken)!
        const tokenBeforeFirst = sourceCode.getTokenBefore(firstBodyToken)!

        if (isOpeningParenToken(tokenBeforeFirst) && isOpeningBraceToken(firstBodyToken))
          tokensToIgnore.add(firstBodyToken)

        if (isTypeAssertion(node.body))
          return

        if (isReturnAssignException(node))
          return

        if (
          node.body.type === 'ConditionalExpression'
          && IGNORE_ARROW_CONDITIONALS
        ) {
          return
        }

        if (node.body.type === 'BlockStatement')
          return

        if (hasExcessParensWithPrecedence(node.body, PRECEDENCE_OF_ASSIGNMENT_EXPR))
          report(node.body)
      },
      AssignmentExpression(node) {
        if (canBeAssignmentTarget(node.left) && hasExcessParens(node.left)
          && (!isAnonymousFunctionAssignmentException(node) || isParenthesisedTwice(node.left))) {
          report(node.left)
        }

        if (!isReturnAssignException(node) && hasExcessParensWithPrecedence(node.right, precedence(node)))
          report(node.right)
      },
      AssignmentPattern(node) {
        const { left, right } = node

        if (canBeAssignmentTarget(left) && hasExcessParens(left))
          report(left)

        if (right && hasExcessParensWithPrecedence(right, PRECEDENCE_OF_ASSIGNMENT_EXPR))
          report(right)
      },
      'AwaitExpression': checkArgumentWithPrecedence,
      BinaryExpression(node) {
        if (reportsBuffer && node.operator === 'in')
          reportsBuffer.inExpressionNodes.push(node)

        checkBinaryLogical(node)
      },
      'CallExpression': checkCallNew,
      'ClassDeclaration': checkClass,
      'ClassExpression': checkClass,

      ConditionalExpression(node) {
        if (isReturnAssignException(node))
          return

        const availableTypes = new Set(['BinaryExpression', 'LogicalExpression'])

        if (
          !(EXCEPT_COND_TERNARY && availableTypes.has(node.test.type))
          && !(ALLOW_NESTED_TERNARY && ['ConditionalExpression'].includes(node.test.type))
          && !isCondAssignException(node)
          && hasExcessParensWithPrecedence(node.test, PRECEDENCE_OF_LOGICAL_EXPR)
        ) {
          report(node.test)
        }

        if (
          !(EXCEPT_COND_TERNARY && availableTypes.has(node.consequent.type))
          && !(ALLOW_NESTED_TERNARY && ['ConditionalExpression'].includes(node.consequent.type))
          && hasExcessParensWithPrecedence(node.consequent, PRECEDENCE_OF_ASSIGNMENT_EXPR)
        ) {
          report(node.consequent)
        }

        if (
          !(EXCEPT_COND_TERNARY && availableTypes.has(node.alternate.type))
          && !(ALLOW_NESTED_TERNARY && ['ConditionalExpression'].includes(node.alternate.type))
          && hasExcessParensWithPrecedence(node.alternate, PRECEDENCE_OF_ASSIGNMENT_EXPR)
        ) {
          report(node.alternate)
        }
      },
      DoWhileStatement(node) {
        if (hasExcessParens(node.test) && !isCondAssignException(node))
          report(node.test)
      },
      ExportDefaultDeclaration(node) {
        checkExpressionOrExportStatement(node.declaration)
      },
      ExpressionStatement(node) {
        checkExpressionOrExportStatement(node.expression)
      },
      ForInStatement(node) {
        if (node.left.type !== 'VariableDeclaration') {
          const firstLeftToken = sourceCode.getFirstToken(node.left, isNotOpeningParenToken)!

          if (
            firstLeftToken.value === 'let'
            && (
              isOpeningBracketToken(sourceCode.getTokenAfter(firstLeftToken, isNotClosingParenToken)!)
              || isLetInTypeAssertion(firstLeftToken, node.left)
            )
          ) {
            // ForInStatement#left expression cannot start with `let[`, or with `let` in TypeScript.
            tokensToIgnore.add(firstLeftToken)
          }
        }

        if (isTypeAssertion(node.right)) {
          // as of 7.20.0 there's no way to skip checking the right of the ForIn
          // so just don't validate it at all
          return
        }

        if (hasExcessParens(node.left))
          report(node.left)

        if (hasExcessParens(node.right))
          report(node.right)
      },
      ForOfStatement(node) {
        if (node.left.type !== 'VariableDeclaration') {
          const firstLeftToken = sourceCode.getFirstToken(node.left, isNotOpeningParenToken)!

          if (firstLeftToken.value === 'let') {
            // ForOfStatement#left expression cannot start with `let`.
            tokensToIgnore.add(firstLeftToken)
          }
        }

        if (hasExcessParens(node.left))
          report(node.left)

        if (!isTypeAssertion(node.right) && hasExcessParensWithPrecedence(node.right, PRECEDENCE_OF_ASSIGNMENT_EXPR))
          report(node.right)
      },
      ForStatement(node) {
        if (node.test && hasExcessParens(node.test) && !isCondAssignException(node) && !isTypeAssertion(node.test))
          report(node.test)

        if (node.update && hasExcessParens(node.update) && !isTypeAssertion(node.update))
          report(node.update)

        if (node.init) {
          if (node.init.type !== 'VariableDeclaration') {
            const firstToken = sourceCode.getFirstToken(node.init, isNotOpeningParenToken)!

            if (
              firstToken.value === 'let'
              && (
                isOpeningBracketToken(sourceCode.getTokenAfter(firstToken, isNotClosingParenToken)!)
                || isLetInTypeAssertion(firstToken, node.init)
              )
            ) {
              // ForStatement#init expression cannot start with `let[`, or with `let` in TypeScript.
              tokensToIgnore.add(firstToken)
            }
          }

          startNewReportsBuffering()

          if (!isTypeAssertion(node.init) && hasExcessParens(node.init))
            report(node.init)
        }
      },
      'ForStatement > *.init:exit': function (node: ASTNode) {
        /**
         * Removing parentheses around `in` expressions might change semantics and cause errors.
         *
         * For example, this valid for loop:
         *      for (let a = (b in c); ;);
         * after removing parentheses would be treated as an invalid for-in loop:
         *      for (let a = b in c; ;);
         */

        if (reportsBuffer?.reports.length) {
          reportsBuffer.inExpressionNodes.forEach((inExpressionNode) => {
            const path = pathToDescendant(node, inExpressionNode)
            let nodeToExclude: ASTNode | null = null

            for (let i = 0; i < path.length; i++) {
              const pathNode = path[i]

              if (i < path.length - 1) {
                const nextPathNode = path[i + 1]

                if (isSafelyEnclosingInExpression(pathNode, nextPathNode)) {
                  // The 'in' expression in safely enclosed by the syntax of its ancestor nodes (e.g. by '{}' or '[]').
                  return
                }
              }

              if (isParenthesised(pathNode)) {
                if (isInCurrentReportsBuffer(pathNode)) {
                  // This node was supposed to be reported, but parentheses might be necessary.

                  if (isParenthesisedTwice(pathNode)) {
                    /**
                     * This node is parenthesised twice, it certainly has at least one pair of `extra` parentheses.
                     * If the --fix option is on, the current fixing iteration will remove only one pair of parentheses.
                     * The remaining pair is safely enclosing the 'in' expression.
                     */
                    return
                  }

                  // Exclude the outermost node only.
                  if (!nodeToExclude)
                    nodeToExclude = pathNode

                  // Don't break the loop here, there might be some safe nodes or parentheses that will stay inside.
                }
                else {
                  // This node will stay parenthesised, the 'in' expression in safely enclosed by '()'.
                  return
                }
              }
            }

            if (nodeToExclude)
              // Exclude the node from the list (i.e. treat parentheses as necessary)
              removeFromCurrentReportsBuffer(nodeToExclude)
          })
        }

        endCurrentReportsBuffering()
      },
      IfStatement(node) {
        if (hasExcessParens(node.test) && !isCondAssignException(node))
          report(node.test)
      },
      ImportExpression(node) {
        const { source } = node

        if (source.type === 'SequenceExpression') {
          if (hasDoubleExcessParens(source))
            report(source)
        }
        else if (hasExcessParens(source)) {
          report(source)
        }
      },
      'JSXSpreadAttribute': checkSpread,
      'LogicalExpression': checkBinaryLogical,
      MemberExpression(node) {
        const isObjectTypeAssertion = isTypeAssertion(node.object)
        const shouldAllowWrapOnce = isObjectTypeAssertion
          || (isMemberExpInNewCallee(node) && doesMemberExpressionContainCallExpression(node))
        const nodeObjHasExcessParens = shouldAllowWrapOnce
          ? hasDoubleExcessParens(node.object)
          : (
              hasExcessParens(node.object)
              && !(
                isImmediateFunctionPrototypeMethodCall(node.parent)
                && 'callee' in node.parent && node.parent.callee === node
                && IGNORE_FUNCTION_PROTOTYPE_METHODS
              )
            )

        if (
          nodeObjHasExcessParens
          && precedence(node.object) >= precedence(node)
          && (
            node.computed
            || !(
              isDecimalInteger(node.object)
              // RegExp literal is allowed to have parens (https://github.com/eslint/eslint/issues/1589)
              || isRegExpLiteral(node.object)
            )
          )
        ) {
          report(node.object)
        }

        if (
          nodeObjHasExcessParens
          && (isObjectTypeAssertion || node.object.type === 'CallExpression')
        ) {
          report(node.object)
        }

        if (nodeObjHasExcessParens
          && !IGNORE_NEW_IN_MEMBER_EXPR
          && node.object.type === 'NewExpression'
          && isNewExpressionWithParens(node.object)) {
          report(node.object)
        }

        if (nodeObjHasExcessParens
          && node.optional
          && node.object.type === 'ChainExpression') {
          report(node.object)
        }

        if (node.computed && hasExcessParens(node.property))
          report(node.property)
      },
      MethodDefinition(node) {
        if (!node.computed)
          return
        if (hasExcessParensWithPrecedence(node.key, PRECEDENCE_OF_ASSIGNMENT_EXPR))
          report(node.key)
      },
      'NewExpression': checkCallNew,
      ObjectExpression(node) {
        node.properties.forEach((property) => {
          if (
            property.type === 'Property'
            && property.value
            && hasExcessParensWithPrecedence(property.value, PRECEDENCE_OF_ASSIGNMENT_EXPR)
          ) {
            report(property.value)
          }
        })
      },
      ObjectPattern(node) {
        node.properties.forEach(({ value }) => {
          if (
            value
            && canBeAssignmentTarget(value)
            && hasExcessParens(value)
          ) {
            report(value)
          }
        })
      },
      Property(node) {
        if (node.computed) {
          const { key } = node

          if (key && hasExcessParensWithPrecedence(key, PRECEDENCE_OF_ASSIGNMENT_EXPR))
            report(key)
        }
      },
      'PropertyDefinition': checkClassProperty,
      'AccessorProperty': checkClassProperty,
      RestElement(node) {
        const argument = node.argument

        if (canBeAssignmentTarget(argument) && hasExcessParens(argument))
          report(argument)
      },
      ReturnStatement(node) {
        if (isReturnAssignException(node))
          return

        if (
          node.argument
          && hasExcessParens(node.argument)
          // RegExp literal is allowed to have parens (https://github.com/eslint/eslint/issues/1589)
          && !isRegExpLiteral(node.argument)
        ) {
          report(node.argument)
        }
      },
      SequenceExpression(node) {
        const precedenceOfNode = precedence(node)

        node.expressions.forEach((expression) => {
          if (hasExcessParensWithPrecedence(expression, precedenceOfNode))
            report(expression)
        })
      },
      'SpreadElement': checkSpread,
      SwitchCase(node) {
        if (node.test && !isTypeAssertion(node.test) && hasExcessParens(node.test))
          report(node.test)
      },
      SwitchStatement(node) {
        if (hasExcessParens(node.discriminant))
          report(node.discriminant)
      },
      TemplateLiteral(node) {
        node.expressions.forEach((expression) => {
          if (hasExcessParens(expression))
            report(expression)
        })
      },
      ThrowStatement(node) {
        if (!node.argument || isTypeAssertion(node.argument))
          return

        if (hasExcessParens(node.argument))
          report(node.argument)
      },
      'UnaryExpression': checkArgumentWithPrecedence,
      UpdateExpression(node) {
        if (node.prefix) {
          checkArgumentWithPrecedence(node)
        }
        else {
          const { argument } = node
          const operatorToken = sourceCode.getLastToken(node)!

          if (isTokenOnSameLine(argument, operatorToken)) {
            checkArgumentWithPrecedence(node)
          }
          else {
            if (hasDoubleExcessParens(argument))
              report(argument)
          }
        }
      },
      VariableDeclarator(node) {
        if (
          node.init
          && hasExcessParensWithPrecedence(node.init, PRECEDENCE_OF_ASSIGNMENT_EXPR)
          // RegExp literal is allowed to have parens (https://github.com/eslint/eslint/issues/1589)
          && !isRegExpLiteral(node.init)
        ) {
          report(node.init)
        }
      },
      WhileStatement(node) {
        if (hasExcessParens(node.test) && !isCondAssignException(node))
          report(node.test)
      },
      WithStatement(node) {
        if (hasExcessParens(node.object))
          report(node.object)
      },
      YieldExpression(node) {
        if (!node.argument || isTypeAssertion(node.argument))
          return

        if ((precedence(node.argument) >= precedence(node)
          && hasExcessParens(node.argument))
        || hasDoubleExcessParens(node.argument)) {
          report(node.argument)
        }
      },
      TSArrayType(node) {
        if (hasExcessParensWithPrecedence(node.elementType, precedence(node)))
          report(node.elementType)
      },
      TSIndexedAccessType(node) {
        if (hasExcessParensWithPrecedence(node.objectType, precedence(node)))
          report(node.objectType)

        if (hasExcessParens(node.indexType))
          report(node.indexType)
      },
      // The check type and extends type are not checked, as a nested conditional type needs its parens there.
      TSConditionalType(node) {
        if (hasExcessParens(node.trueType))
          report(node.trueType)

        if (hasExcessParens(node.falseType))
          report(node.falseType)
      },
      TSTypeParameter(node) {
        if (node.constraint && hasExcessParens(node.constraint))
          report(node.constraint)

        if (node.default && hasExcessParens(node.default))
          report(node.default)
      },
      TSTypeParameterInstantiation(node) {
        node.params.forEach((param) => {
          if (hasExcessParens(param))
            report(param)
        })
      },
      'TSIntersectionType': checkTSBinaryType,
      'TSUnionType': checkTSBinaryType,
      TSTypeAnnotation(node) {
        if (hasExcessParens(node.typeAnnotation)) {
          report(node.typeAnnotation)
        }
      },
      TSTypeAliasDeclaration(node) {
        if (hasExcessParens(node.typeAnnotation)) {
          report(node.typeAnnotation)
        }
      },
      TSEnumMember(node) {
        if (!node.initializer)
          return
        if (hasExcessParens(node.initializer)) {
          report(node.initializer)
        }
      },
      'TSAsExpression': checkTypeAssertionOperand,
      'TSSatisfiesExpression': checkTypeAssertionOperand,
    }

    if (!sourceCode.text.includes('for')) {
      delete baseListeners.ForStatement
      delete baseListeners['ForStatement > *.init:exit']
    }

    if (!options?.ignoredNodes?.length)
      return baseListeners

    const listeners: Record<string, (node: ASTNode) => void> = {}
    const ignoreNodes = new Set<ASTNode>()
    const queuedListeners: RuleFunction<ASTNode>[] = []
    const queuedNodes: ASTNode[] = []

    for (const key in baseListeners) {
      const fn = baseListeners[key]! as RuleFunction<ASTNode>
      listeners[key] = (node) => {
        queuedNodes.push(node)
        queuedListeners.push(fn)
      }
    }

    return {
      ...listeners,

      ...options.ignoredNodes.reduce(
        (listener, selector) =>
          Object.assign(listener, {
            [selector]: (node: ASTNode) => ignoreNodes.add(node),
          }),
        {} as RuleListener,
      ),

      'Program:exit': function () {
        const hasIgnored = ignoreNodes.size > 0
        for (let i = 0, len = queuedNodes.length; i < len; i++) {
          const node = queuedNodes[i]
          if (!hasIgnored || !ignoreNodes.has(node))
            queuedListeners[i](node)
        }
      },
    }
  },
})
