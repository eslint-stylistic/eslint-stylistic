/**
 * @fileoverview Comma style - enforces comma styles of two types: last and first
 * @author Vignesh Anand aka vegetableman
 */

import type { ASTNode, NodeTypes, RuleFixer, RuleListener, Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import {
  isCommaToken,
  isNotClosingParenToken,
  isNotOpeningParenToken,
  isOpeningBracketToken,
  isTokenOnSameLine,
  LINEBREAK_MATCHER,
} from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { getTokenIndex, lowerBoundToken } from '#utils/token-index'

export default createRule<RuleOptions, MessageIds>({
  name: 'comma-style',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce consistent comma style',
    },
    fixable: 'code',
    schema: [
      {
        type: 'string',
        enum: ['first', 'last'],
      },
      {
        type: 'object',
        properties: {
          exceptions: {
            type: 'object',
            additionalProperties: {
              type: 'boolean',
            },
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: ['last'],
    messages: {
      unexpectedLineBeforeAndAfterComma: 'Bad line breaking before and after \',\'.',
      expectedCommaFirst: '\',\' should be placed first.',
      expectedCommaLast: '\',\' should be placed last.',
    },
  },
  create(context, [style, options]) {
    const sourceCode = context.sourceCode
    const tokenIndex = getTokenIndex(sourceCode)
    const allTokens = tokenIndex.tokens
    const exceptions = (options?.exceptions ?? {}) as Record<NodeTypes, boolean>

    /**
     * Modified text based on the style
     * @param styleType Style type
     * @param text Source code text
     * @returns modified text
     * @private
     */
    function getReplacedText(styleType: string, text: string): string {
      switch (styleType) {
        case 'between':
          return `,${text.replace(LINEBREAK_MATCHER, '')}`

        case 'first':
          return `${text},`

        case 'last':
          return `,${text}`

        default:
          return ''
      }
    }

    /**
     * Determines the fixer function for a given style.
     * @param styleType comma style
     * @param tokenBeforeComma The token before the comma token.
     * @param commaToken The token representing the comma.
     * @param tokenAfterComma The token after the comma token.
     * @returns Fixer function
     * @private
     */
    function getFixerFunction(styleType: string, tokenBeforeComma: Token, commaToken: Token, tokenAfterComma: Token) {
      const text
        = sourceCode.text.slice(tokenBeforeComma.range[1], commaToken.range[0])
          + sourceCode.text.slice(commaToken.range[1], tokenAfterComma.range[0])
      const range = [tokenBeforeComma.range[1], tokenAfterComma.range[0]] as const

      return function (fixer: RuleFixer) {
        return fixer.replaceTextRange(range, getReplacedText(styleType, text))
      }
    }

    /**
     * Validates the spacing around single items in lists.
     * @param tokenBeforeComma The token before the comma token.
     * @param commaToken The token representing the comma.
     * @param tokenAfterComma The token after the comma token.
     * @private
     */
    function validateCommaItemSpacing(tokenBeforeComma: Token, commaToken: Token, tokenAfterComma: Token): void {
      // if single line
      if (isTokenOnSameLine(commaToken, tokenAfterComma)
        && isTokenOnSameLine(tokenBeforeComma, commaToken)) {

        // do nothing.

      }
      else if (!isTokenOnSameLine(commaToken, tokenAfterComma)
        && !isTokenOnSameLine(tokenBeforeComma, commaToken)) {
        const comment = sourceCode.getCommentsAfter(commaToken)[0]
        const styleType = comment && comment.type === 'Block' && isTokenOnSameLine(commaToken, comment)
          ? style!
          : 'between'

        // lone comma
        context.report({
          node: commaToken,
          messageId: 'unexpectedLineBeforeAndAfterComma',
          fix: getFixerFunction(styleType, tokenBeforeComma, commaToken, tokenAfterComma),
        })
      }
      else if (style === 'first' && !isTokenOnSameLine(commaToken, tokenAfterComma)) {
        context.report({
          node: commaToken,
          messageId: 'expectedCommaFirst',
          fix: getFixerFunction(style, tokenBeforeComma, commaToken, tokenAfterComma),
        })
      }
      else if (style === 'last' && isTokenOnSameLine(commaToken, tokenAfterComma)) {
        context.report({
          node: commaToken,
          messageId: 'expectedCommaLast',
          fix: getFixerFunction(style, tokenBeforeComma, commaToken, tokenAfterComma),
        })
      }
    }

    /**
     * Checks the comma placement with regards to a declaration/property/element
     * @param node The node to check
     * @param items The child nodes.
     * @private
     */
    function validateComma(node: NodeType, items: (ASTNode | null)[]): void {
      const itemsLen = items.length
      if (itemsLen === 0)
        return

      // Fast path: all tokens strictly inside a single-line node are on the same line,
      // so `isTokenOnSameLine(tokenBeforeComma, commaToken) && isTokenOnSameLine(commaToken, tokenAfterComma)` is always true.
      if (node.loc.start.line === node.loc.end.line)
        return

      let firstItem: ASTNode | null = null
      for (let i = 0; i < itemsLen; i++) {
        if (items[i]) {
          firstItem = items[i]
          break
        }
      }

      const commaIndices: number[] = []

      if (!firstItem) {
        // No items are defined (e.g. [,,,]): collect all commas in the node.
        const end = node.range[1]
        for (let i = lowerBoundToken(allTokens, node.range[0]); i < allTokens.length; i++) {
          const t = allTokens[i]
          if (t.range[1] > end)
            break
          if (isCommaToken(t))
            commaIndices.push(i)
        }
      }
      else {
        // Extracts all commas before the first item
        const nodeStart = node.range[0]
        const nodeEnd = node.range[1]
        let prevIdx = lowerBoundToken(allTokens, firstItem.range[0]) - 1
        let leadingCount = 0
        while (prevIdx >= 0 && nodeStart <= allTokens[prevIdx].range[0]) {
          const t = allTokens[prevIdx]
          if (isCommaToken(t)) {
            commaIndices.push(prevIdx)
            leadingCount++
          }
          else if (isNotOpeningParenToken(t)) {
            break
          }
          prevIdx--
        }
        if (leadingCount > 1) {
          // Restore source order for leading commas
          for (let l = 0, r = leadingCount - 1; l < r; l++, r--) {
            const tmp = commaIndices[l]
            commaIndices[l] = commaIndices[r]
            commaIndices[r] = tmp
          }
        }

        // Extracts all commas between the items
        let prevItem: ASTNode | null = null
        for (let i = 0; i < itemsLen; i++) {
          const item = items[i]
          if (!item)
            continue

          if (prevItem) {
            const itemStart = item.range[0]
            for (let k = lowerBoundToken(allTokens, prevItem.range[1]); k < allTokens.length; k++) {
              const t = allTokens[k]
              if (t.range[1] > itemStart)
                break
              if (isCommaToken(t))
                commaIndices.push(k)
            }
          }

          let lastIdx = lowerBoundToken(allTokens, item.range[1]) - 1
          while (lastIdx >= 0 && allTokens[lastIdx].range[1] > item.range[1])
            lastIdx--
          if (lastIdx >= 0 && allTokens[lastIdx].range[0] >= item.range[0] && isCommaToken(allTokens[lastIdx])) {
            // TypeElement such as TSPropertySignature may have a comma at the end of the node.
            commaIndices.push(lastIdx)
          }
          prevItem = item
        }

        // Extracts all commas after the last item
        let nextIdx = lowerBoundToken(allTokens, prevItem!.range[1])
        while (nextIdx < allTokens.length && allTokens[nextIdx].range[1] <= nodeEnd) {
          const t = allTokens[nextIdx]
          if (isCommaToken(t))
            commaIndices.push(nextIdx)
          else if (isNotClosingParenToken(t))
            break
          nextIdx++
        }
      }

      for (let i = 0; i < commaIndices.length; i++) {
        const idx = commaIndices[i]
        const commaToken = allTokens[idx]
        const tokenBeforeComma = allTokens[idx - 1]
        const tokenAfterComma = allTokens[idx + 1]

        // Fast path: single-line comma check first
        if (
          tokenBeforeComma.loc.end.line === commaToken.loc.start.line
          && commaToken.loc.end.line === tokenAfterComma.loc.start.line
        ) {
          continue
        }

        if (isOpeningBracketToken(tokenBeforeComma)) {
          // Ignore the first comma in an array.
          continue
        }
        if (isCommaToken(tokenBeforeComma)) {
          let k = idx - 2
          while (k >= 0 && isCommaToken(allTokens[k]))
            k--
          if (k >= 0 && isOpeningBracketToken(allTokens[k])) {
            // Ignore commas at the beginning of an array.
            continue
          }
        }
        if (isCommaToken(tokenAfterComma) && !isTokenOnSameLine(commaToken, tokenAfterComma)) {
          // Ignore consecutive commas.
          continue
        }

        validateCommaItemSpacing(tokenBeforeComma, commaToken, tokenAfterComma)
      }
    }

    type NodeType =
      | Tree.VariableDeclaration
      | Tree.ArrayExpression
      | Tree.ObjectExpression
      | Tree.ObjectPattern
      | Tree.ArrayPattern
      | Tree.FunctionDeclaration
      | Tree.FunctionExpression
      | Tree.CallExpression
      | Tree.ImportDeclaration
      | Tree.NewExpression
      | Tree.ArrowFunctionExpression
      | Tree.ExportAllDeclaration
      | Tree.ExportNamedDeclaration
      | Tree.ImportExpression
      | Tree.SequenceExpression
      | Tree.ClassDeclaration
      | Tree.ClassExpression
      | Tree.TSDeclareFunction
      | Tree.TSFunctionType
      | Tree.TSConstructorType
      | Tree.TSEmptyBodyFunctionExpression
      | Tree.TSEnumBody
      | Tree.TSTypeLiteral
      | Tree.TSIndexSignature
      | Tree.TSMethodSignature
      | Tree.TSCallSignatureDeclaration
      | Tree.TSConstructSignatureDeclaration
      | Tree.TSInterfaceBody
      | Tree.TSInterfaceDeclaration
      | Tree.TSTupleType
      | Tree.TSTypeParameterDeclaration
      | Tree.TSTypeParameterInstantiation

    const nodes: RuleListener = {}

    if (!exceptions.VariableDeclaration) {
      nodes.VariableDeclaration = node =>
        validateComma(node, node.declarations)
    }
    if (!exceptions.ObjectExpression) {
      nodes.ObjectExpression = validateObjectProperties
    }
    if (!exceptions.ObjectPattern) {
      nodes.ObjectPattern = validateObjectProperties
    }
    if (!exceptions.ArrayExpression) {
      nodes.ArrayExpression = validateArrayElements
    }
    if (!exceptions.ArrayPattern) {
      nodes.ArrayPattern = validateArrayElements
    }
    if (!exceptions.FunctionDeclaration) {
      nodes.FunctionDeclaration = validateFunctionParams
    }
    if (!exceptions.FunctionExpression) {
      nodes.FunctionExpression = validateFunctionParams
    }
    if (!exceptions.ArrowFunctionExpression) {
      nodes.ArrowFunctionExpression = validateFunctionParams
    }
    if (!exceptions.CallExpression) {
      nodes.CallExpression = validateCallArguments
    }
    if (!exceptions.ImportDeclaration) {
      nodes.ImportDeclaration = (node) => {
        validateComma(node, node.specifiers)
        visitImportAttributes(node)
      }
    }
    if (!exceptions.NewExpression) {
      nodes.NewExpression = validateCallArguments
    }
    if (!exceptions.ExportAllDeclaration) {
      nodes.ExportAllDeclaration = visitImportAttributes
    }
    if (!exceptions.ExportNamedDeclaration) {
      nodes.ExportNamedDeclaration = (node) => {
        validateComma(node, node.specifiers)
        visitImportAttributes(node)
      }
    }
    if (!exceptions.ImportExpression) {
      nodes.ImportExpression = (node) => {
        validateComma(node, [node.source, node.options ?? null])
      }
    }
    if (!exceptions.SequenceExpression) {
      nodes.SequenceExpression = node =>
        validateComma(node, node.expressions)
    }
    if (!exceptions.ClassDeclaration) {
      nodes.ClassDeclaration = visitClassImplements
    }
    if (!exceptions.ClassExpression) {
      nodes.ClassExpression = visitClassImplements
    }
    if (!exceptions.TSDeclareFunction) {
      nodes.TSDeclareFunction = validateFunctionParams
    }
    if (!exceptions.TSFunctionType) {
      nodes.TSFunctionType = validateFunctionParams
    }
    if (!exceptions.TSConstructorType) {
      nodes.TSConstructorType = validateFunctionParams
    }
    if (!exceptions.TSEmptyBodyFunctionExpression) {
      nodes.TSEmptyBodyFunctionExpression = validateFunctionParams
    }
    if (!exceptions.TSMethodSignature) {
      nodes.TSMethodSignature = validateFunctionParams
    }
    if (!exceptions.TSCallSignatureDeclaration) {
      nodes.TSCallSignatureDeclaration = validateFunctionParams
    }
    if (!exceptions.TSConstructSignatureDeclaration) {
      nodes.TSConstructSignatureDeclaration = validateFunctionParams
    }
    if (!exceptions.TSTypeParameterDeclaration) {
      nodes.TSTypeParameterDeclaration = validateTypeParams
    }
    if (!exceptions.TSTypeParameterInstantiation) {
      nodes.TSTypeParameterInstantiation = validateTypeParams
    }
    if (!exceptions.TSEnumBody) {
      nodes.TSEnumBody = visitMembers
    }
    if (!exceptions.TSTypeLiteral) {
      nodes.TSTypeLiteral = visitMembers
    }
    if (!exceptions.TSIndexSignature) {
      nodes.TSIndexSignature = node =>
        validateComma(node, node.parameters)
    }
    if (!exceptions.TSInterfaceDeclaration) {
      nodes.TSInterfaceDeclaration = node =>
        validateComma(node, node.extends)
    }
    if (!exceptions.TSInterfaceBody) {
      nodes.TSInterfaceBody = node =>
        validateComma(node, node.body)
    }
    if (!exceptions.TSTupleType) {
      nodes.TSTupleType = node =>
        validateComma(node, node.elementTypes)
    }

    return nodes

    /** Checks the comma placement in object properties. */
    function validateObjectProperties(node: Tree.ObjectExpression | Tree.ObjectPattern) {
      validateComma(node, node.properties)
    }
    /** Checks the comma placement in array elements. */
    function validateArrayElements(node: Tree.ArrayExpression | Tree.ArrayPattern) {
      validateComma(node, node.elements)
    }
    /** Checks the comma placement in function parameters. */
    function validateFunctionParams(
      node: Tree.FunctionDeclaration
        | Tree.FunctionExpression
        | Tree.ArrowFunctionExpression
        | Tree.TSDeclareFunction
        | Tree.TSFunctionType
        | Tree.TSConstructorType
        | Tree.TSEmptyBodyFunctionExpression
        | Tree.TSMethodSignature
        | Tree.TSCallSignatureDeclaration
        | Tree.TSConstructSignatureDeclaration,
    ) {
      validateComma(node, node.params)
    }
    /** Checks the comma placement in call arguments. */
    function validateCallArguments(node: Tree.CallExpression | Tree.NewExpression) {
      validateComma(node, node.arguments)
    }
    /** Checks the comma placement in import attributes. */
    function visitImportAttributes(node: Tree.ImportDeclaration | Tree.ExportAllDeclaration | Tree.ExportNamedDeclaration) {
      if (!node.attributes)
        // The old parser's AST does not have attributes.
        return
      validateComma(node, node.attributes)
    }

    /** Checks the comma placement in TypeScript class implements. */
    function visitClassImplements(node: Tree.ClassDeclaration | Tree.ClassExpression) {
      if (!node.implements)
        // The js parser's AST does not have implements.
        return
      validateComma(node, node.implements)
    }
    /** Checks the comma placement in TypeScript enum/literal members. */
    function visitMembers(node: Tree.TSEnumBody | Tree.TSTypeLiteral) {
      validateComma(node, node.members)
    }
    /** Checks the comma placement in type parameters. */
    function validateTypeParams(
      node: Tree.TSTypeParameterDeclaration
        | Tree.TSTypeParameterInstantiation,
    ) {
      validateComma(node, node.params)
    }
  },
})
