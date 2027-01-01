import type { ASTNode, Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { AST_NODE_TYPES, AST_TOKEN_TYPES, isNotOpeningParenToken } from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { getTokenIndex, lowerBoundToken } from '#utils/token-index'

export default createRule<RuleOptions, MessageIds>({
  name: 'space-infix-ops',
  meta: {
    type: 'layout',
    docs: {
      description: 'Require spacing around infix operators',
    },
    languages: ['js/js'],
    fixable: 'whitespace',
    schema: [
      {
        type: 'object',
        properties: {
          int32Hint: {
            type: 'boolean',
          },
          ignoreOperators: {
            type: 'array',
            items: {
              type: 'string',
            },
            uniqueItems: true,
          },
          ignoreTypes: {
            type: 'boolean',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      {
        int32Hint: false,
        ignoreOperators: [],
        ignoreTypes: false,
      },
    ],
    messages: {
      missingSpace: 'Operator \'{{operator}}\' must be spaced.',
    },
  },
  create(context, [options]) {
    const { int32Hint, ignoreOperators, ignoreTypes } = options!
    const ignoredOperators = new Set(ignoreOperators)

    const sourceCode = context.sourceCode
    const tokenIndex = getTokenIndex(sourceCode)
    const allTokens = tokenIndex.tokens

    function report(node: ASTNode, operator: Token): void {
      context.report({
        node,
        loc: operator.loc,
        messageId: 'missingSpace',
        data: {
          operator: operator.value,
        },
        fix(fixer) {
          const previousToken = tokenIndex.getTokenBefore(operator)
          const afterToken = tokenIndex.getTokenAfter(operator)
          let fixString = ''

          if (!tokenIndex.isSpaceBetween(previousToken, operator))
            fixString = ' '

          fixString += operator.value

          if (!tokenIndex.isSpaceBetween(operator, afterToken))
            fixString += ' '

          return fixer.replaceText(operator, fixString)
        },
      })
    }

    /**
     * Returns the first token which violates the rule
     * @param left The left node of the main node
     * @param right The right node of the main node
     * @param op The operator of the main node
     * @returns The violator token or null
     * @private
     */
    function getFirstNonSpacedToken(left: ASTNode, right: ASTNode, op: string) {
      const end = right.range[0]
      let idx = lowerBoundToken(allTokens, left.range[1])
      while (idx < allTokens.length && allTokens[idx].range[1] <= end && allTokens[idx].value !== op)
        idx++

      const operator = allTokens[idx]
      const prev = allTokens[idx - 1]
      const next = allTokens[idx + 1]

      if (!tokenIndex.isSpaceBetween(prev, operator) || !tokenIndex.isSpaceBetween(operator, next))
        return operator
      return null
    }

    /**
     * Check if the node is binary then report
     * @param node node to evaluate
     * @private
     */
    function checkBinary(
      node:
        | Tree.AssignmentExpression
        | Tree.AssignmentPattern
        | Tree.BinaryExpression
        | Tree.LogicalExpression,
    ) {
      const leftNode = ('typeAnnotation' in node.left && node.left.typeAnnotation)
        ? node.left.typeAnnotation
        : node.left
      const rightNode = node.right

      // search for = in AssignmentPattern nodes
      const operator = ('operator' in node && node.operator)
        ? node.operator
        : '='

      const nonSpacedNode = getFirstNonSpacedToken(leftNode, rightNode, operator)

      if (!nonSpacedNode)
        return

      if (int32Hint && sourceCode.getText(node).endsWith('|0'))
        return

      if (ignoredOperators.has(operator))
        return

      report(node, nonSpacedNode)
    }

    function isSpaceChar(token: Token): boolean {
      const val = token.value
      return token.type === AST_TOKEN_TYPES.Punctuator && (val === '=' || val === '?' || val === ':')
    }

    function checkAndReportAssignmentSpace(
      node: ASTNode,
      leftNode: ASTNode | Token | null,
      rightNode?: ASTNode | Token | null,
    ): void {
      if (!rightNode || !leftNode)
        return

      const end = rightNode.range[0]
      let idx = tokenIndex.lowerBound(leftNode.range[1])
      while (idx < allTokens.length && allTokens[idx].range[1] <= end && !isSpaceChar(allTokens[idx]))
        idx++

      const operator = allTokens[idx]
      if (!operator || ignoredOperators.has(operator.value))
        return

      const prev = allTokens[idx - 1]
      const next = allTokens[idx + 1]

      if (
        !tokenIndex.isSpaceBetween(prev, operator)
        || !tokenIndex.isSpaceBetween(operator, next)
      ) {
        report(node, operator)
      }
    }

    /**
     * Check if it has an assignment char and report if it's faulty
     * @param node The node to report
     */
    function checkPropertyAssignment(
      node: Tree.PropertyDefinition | Tree.AccessorProperty,
    ): void {
      const leftNode
        = node.optional && !node.typeAnnotation
          ? tokenIndex.getTokenAfter(node.key)
          : node.typeAnnotation ?? node.key

      checkAndReportAssignmentSpace(node, leftNode, node.value)
    }

    /**
     * Check if it is missing spaces between type annotations chaining
     * @param typeAnnotation TypeAnnotations list
     */
    function checkTSBinary(
      typeAnnotation: Tree.TSIntersectionType | Tree.TSUnionType,
    ): void {
      if (ignoreTypes)
        return

      const types = typeAnnotation.types
      for (let i = 0; i < types.length; i++) {
        const type = types[i]
        let opIdx = tokenIndex.lowerBound(type.range[0]) - 1
        if (type.type === AST_NODE_TYPES.TSFunctionType) {
          while (opIdx >= 0 && !isNotOpeningParenToken(allTokens[opIdx]))
            opIdx--
        }

        if (opIdx >= 0) {
          const operator = allTokens[opIdx]
          const val = operator.value
          if (
            (val === '|' || val === '&')
            && !ignoredOperators.has(val)
          ) {
            const prev = allTokens[opIdx - 1]
            const next = allTokens[opIdx + 1]

            if (
              !tokenIndex.isSpaceBetween(prev, operator)
              || !tokenIndex.isSpaceBetween(operator, next)
            ) {
              report(typeAnnotation, operator)
            }
          }
        }
      }
    }

    return {
      AssignmentExpression: checkBinary,
      AssignmentPattern: checkBinary,
      BinaryExpression: checkBinary,
      LogicalExpression: checkBinary,
      ConditionalExpression(node) {
        checkAndReportAssignmentSpace(node, node.test, node.consequent)
        checkAndReportAssignmentSpace(node, node.consequent, node.alternate)
      },
      VariableDeclarator(node) {
        checkAndReportAssignmentSpace(
          node,
          node.id.typeAnnotation ?? node.id,
          node.init,
        )
      },
      PropertyDefinition: checkPropertyAssignment,
      AccessorProperty: checkPropertyAssignment,
      TSEnumMember(node) {
        checkAndReportAssignmentSpace(node, node.id, node.initializer)
      },
      TSTypeAliasDeclaration(node) {
        checkAndReportAssignmentSpace(
          node,
          node.typeParameters ?? node.id,
          node.typeAnnotation,
        )
      },
      TSUnionType: checkTSBinary,
      TSIntersectionType: checkTSBinary,
      TSConditionalType(node) {
        checkAndReportAssignmentSpace(node, node.extendsType, node.trueType)
        checkAndReportAssignmentSpace(node, node.trueType, node.falseType)
      },
      TSTypeParameter(node) {
        checkAndReportAssignmentSpace(node, node.constraint ?? node.name, node.default)
      },
    }
  },
})
