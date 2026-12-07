import type { EcmaVersion, Token, Tree } from '#types'
import type { MessageIds, RuleOptions, ValueWithIgnore } from './types'
import { AST_NODE_TYPES, getNextLocation, isCommaToken } from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { getTokenIndex, lowerBoundToken } from '#utils/token-index'

type Extract<T> = T extends Record<any, any> ? T : never
type Option = RuleOptions[0]
type NormalizedOptions = Required<
  Extract<Exclude<Option, string>>
>

const OPTION_VALUE_SCHEME = [
  'always-multiline',
  'always',
  'never',
  'only-multiline',
]

const CLOSE_BRACES = new Set(['}', ']', ')', '>'])

type TargetASTNode =
  | Tree.ArrayExpression
  | Tree.ArrayPattern
  | Tree.ObjectExpression
  | Tree.ObjectPattern
  | Tree.ImportDeclaration
  | Tree.ExportNamedDeclaration
  | Tree.FunctionDeclaration
  | Tree.FunctionExpression
  | Tree.ArrowFunctionExpression
  | Tree.CallExpression
  | Tree.NewExpression
  | Tree.ImportExpression
  | Tree.ExportAllDeclaration
  | Tree.TSEnumDeclaration
  | Tree.TSTypeParameterDeclaration
  | Tree.TSTypeParameterInstantiation
  | Tree.TSTupleType
  | Tree.TSDeclareFunction
  | Tree.TSFunctionType

type ItemASTNode = NonNullable<
  | Tree.ObjectLiteralElement
  | Tree.ObjectPattern['properties'][number]
  | Tree.ArrayExpression['elements'][number]
  | Tree.ArrayPattern['elements'][number]
  | Tree.ImportClause
  | Tree.ExportSpecifier
  | Tree.Parameter
  | Tree.ImportAttribute
  | Tree.TSEnumMember
  | Tree.TSTypeParameter
  | Tree.TypeNode
>

export default createRule<RuleOptions, MessageIds>({
  name: 'comma-dangle',
  meta: {
    type: 'layout',
    docs: {
      description: 'Require or disallow trailing commas',
    },
    fixable: 'code',
    schema: {
      $defs: {
        value: {
          type: 'string',
          enum: OPTION_VALUE_SCHEME,
        },
        valueWithIgnore: {
          type: 'string',
          enum: [...OPTION_VALUE_SCHEME, 'ignore'],
        },
      },
      type: 'array',
      items: [
        {
          oneOf: [
            {
              $ref: '#/$defs/value',
            },
            {
              type: 'object',
              properties: {
                arrays: { $ref: '#/$defs/valueWithIgnore' },
                objects: { $ref: '#/$defs/valueWithIgnore' },
                imports: { $ref: '#/$defs/valueWithIgnore' },
                exports: { $ref: '#/$defs/valueWithIgnore' },
                functions: { $ref: '#/$defs/valueWithIgnore' },
                importAttributes: { $ref: '#/$defs/valueWithIgnore' },
                dynamicImports: { $ref: '#/$defs/valueWithIgnore' },
                enums: { $ref: '#/$defs/valueWithIgnore' },
                generics: { $ref: '#/$defs/valueWithIgnore' },
                tuples: { $ref: '#/$defs/valueWithIgnore' },
              },
              additionalProperties: false,
            },
          ],
        },
      ],
      additionalItems: false,
    },
    defaultOptions: ['never'],
    messages: {
      unexpected: 'Unexpected trailing comma.',
      missing: 'Missing trailing comma.',
    },
  },
  create(context, [options]) {
    function normalizeOptions(options: Option = {}, ecmaVersion: EcmaVersion | 'latest' | undefined): NormalizedOptions {
      const DEFAULT_OPTION_VALUE = 'never'

      if (typeof options === 'string') {
        return {
          arrays: options,
          objects: options,
          imports: options,
          exports: options,
          functions: !ecmaVersion || ecmaVersion === 'latest'
            ? options
            : ecmaVersion < 2017
              ? 'ignore'
              : options,
          importAttributes: options,
          dynamicImports: !ecmaVersion || ecmaVersion === 'latest'
            ? options
            : ecmaVersion < 2025
              ? 'ignore'
              : options,
          enums: options,
          generics: options,
          tuples: options,
        }
      }
      return {
        arrays: options.arrays ?? DEFAULT_OPTION_VALUE,
        objects: options.objects ?? DEFAULT_OPTION_VALUE,
        imports: options.imports ?? DEFAULT_OPTION_VALUE,
        exports: options.exports ?? DEFAULT_OPTION_VALUE,
        functions: options.functions ?? DEFAULT_OPTION_VALUE,
        importAttributes: options.importAttributes ?? DEFAULT_OPTION_VALUE,
        dynamicImports: options.dynamicImports ?? DEFAULT_OPTION_VALUE,
        enums: options.enums ?? DEFAULT_OPTION_VALUE,
        generics: options.generics ?? DEFAULT_OPTION_VALUE,
        tuples: options.tuples ?? DEFAULT_OPTION_VALUE,
      }
    }

    const ecmaVersion = context.languageOptions?.ecmaVersion ?? context.parserOptions?.ecmaVersion as EcmaVersion | undefined
    const normalizedOptions = normalizeOptions(options, ecmaVersion)

    const isTSX = (context.languageOptions?.parserOptions?.ecmaFeatures?.jsx ?? context.parserOptions?.ecmaFeatures?.jsx)
      && context.filename?.endsWith('.tsx')

    const sourceCode = context.sourceCode
    const sourceText = sourceCode.text
    const tokenIndex = getTokenIndex(sourceCode)
    const allTokens = tokenIndex.tokens

    function last<T>(nodes: T[] | undefined): T | null {
      if (!nodes || nodes.length === 0)
        return null
      return nodes[nodes.length - 1] ?? null
    }

    /**
     * Gets the index in `allTokens` of the trailing comma token (or insertion point token), or -1.
     */
    function getTrailingTokenIndex(node: TargetASTNode, lastItem: ItemASTNode): number {
      const t = node.type
      if (
        t === 'ObjectExpression'
        || t === 'ArrayExpression'
        || t === 'CallExpression'
        || t === 'NewExpression'
        || t === 'ImportExpression'
      ) {
        let idx = lowerBoundToken(allTokens, node.range[1]) - 1
        while (idx >= 0 && allTokens[idx].range[1] > node.range[1])
          idx--
        idx -= 1
        return idx >= 0 && allTokens[idx].range[0] >= node.range[0]
          ? idx
          : -1
      }

      const nextIdx = lowerBoundToken(allTokens, lastItem.range[1])
      if (nextIdx < allTokens.length && isCommaToken(allTokens[nextIdx]))
        return nextIdx

      let lastIdx = nextIdx - 1
      while (lastIdx >= 0 && allTokens[lastIdx].range[1] > lastItem.range[1])
        lastIdx--
      return lastIdx >= 0 && allTokens[lastIdx].range[0] >= lastItem.range[0]
        ? lastIdx
        : -1
    }

    function reportUnexpected(lastItem: ItemASTNode, trailingToken: Token, trailingIdx: number): void {
      context.report({
        node: lastItem,
        loc: trailingToken.loc,
        messageId: 'unexpected',
        * fix(fixer) {
          yield fixer.remove(trailingToken)
          yield fixer.insertTextBefore(allTokens[trailingIdx - 1], '')
          yield fixer.insertTextAfter(allTokens[trailingIdx + 1], '')
        },
      })
    }

    function reportMissing(lastItem: ItemASTNode, trailingToken: Token, nextToken: Token): void {
      context.report({
        node: lastItem,
        loc: {
          start: trailingToken.loc.end,
          end: getNextLocation(sourceCode, trailingToken.loc.end)!,
        },
        messageId: 'missing',
        * fix(fixer) {
          yield fixer.insertTextAfter(trailingToken, ',')
          yield fixer.insertTextBefore(trailingToken, '')
          yield fixer.insertTextAfter(nextToken, '')
        },
      })
    }

    function forbidTrailingComma(node: TargetASTNode, lastItem: ItemASTNode | null): void {
      if (!lastItem)
        return

      if (isTSX && node.type === AST_NODE_TYPES.TSTypeParameterDeclaration && node.params.length === 1)
        return

      // Fast path: scan only the trailing slice `[lastItem.range[1], node.range[1])`
      // so files with many comma-less calls never scan past the current node.
      let hasComma = false
      const nodeEnd = node.range[1]
      for (let i = lastItem.range[1]; i < nodeEnd; i++) {
        if (sourceText.charCodeAt(i) === 44) {
          hasComma = true
          break
        }
      }
      if (!hasComma)
        return

      const trailingIdx = getTrailingTokenIndex(node, lastItem)
      if (trailingIdx >= 0 && isCommaToken(allTokens[trailingIdx]))
        reportUnexpected(lastItem, allTokens[trailingIdx], trailingIdx)
    }

    function forceTrailingComma(node: TargetASTNode, lastItem: ItemASTNode | null): void {
      if (!lastItem)
        return

      if (lastItem.type === 'RestElement') {
        forbidTrailingComma(node, lastItem)
        return
      }

      const trailingIdx = getTrailingTokenIndex(node, lastItem)
      if (trailingIdx < 0)
        return

      const trailingToken = allTokens[trailingIdx]
      if (trailingToken.value === ',')
        return

      const nextToken = allTokens[trailingIdx + 1]
      if (!nextToken || !CLOSE_BRACES.has(nextToken.value))
        return

      reportMissing(lastItem, trailingToken, nextToken)
    }

    function allowTrailingCommaIfMultiline(node: TargetASTNode, lastItem: ItemASTNode | null): void {
      if (!lastItem)
        return

      // Single-line node is never multiline -> forbid trailing comma
      if (node.loc.start.line === node.loc.end.line) {
        forbidTrailingComma(node, lastItem)
        return
      }

      const trailingIdx = getTrailingTokenIndex(node, lastItem)
      if (trailingIdx < 0)
        return

      const trailingToken = allTokens[trailingIdx]
      const nextToken = allTokens[trailingIdx + 1]
      if (nextToken && nextToken.loc.end.line !== trailingToken.loc.end.line)
        return

      if (isTSX && node.type === AST_NODE_TYPES.TSTypeParameterDeclaration && node.params.length === 1)
        return

      if (isCommaToken(trailingToken))
        reportUnexpected(lastItem, trailingToken, trailingIdx)
    }

    function forceTrailingCommaIfMultiline(node: TargetASTNode, lastItem: ItemASTNode | null): void {
      if (!lastItem)
        return

      // Fast path: single-line node is never multiline -> forbid trailing comma
      if (node.loc.start.line === node.loc.end.line) {
        forbidTrailingComma(node, lastItem)
        return
      }

      const trailingIdx = getTrailingTokenIndex(node, lastItem)
      if (trailingIdx < 0)
        return

      const trailingToken = allTokens[trailingIdx]
      const nextToken = allTokens[trailingIdx + 1]
      const multiline = !!nextToken && nextToken.loc.end.line !== trailingToken.loc.end.line

      if (multiline) {
        if (lastItem.type === 'RestElement') {
          if (isCommaToken(trailingToken))
            reportUnexpected(lastItem, trailingToken, trailingIdx)
          return
        }
        if (trailingToken.value !== ',' && nextToken && CLOSE_BRACES.has(nextToken.value))
          reportMissing(lastItem, trailingToken, nextToken)
      }
      else {
        if (isTSX && node.type === AST_NODE_TYPES.TSTypeParameterDeclaration && node.params.length === 1)
          return
        if (isCommaToken(trailingToken))
          reportUnexpected(lastItem, trailingToken, trailingIdx)
      }
    }

    const predicate: Record<ValueWithIgnore, (node: TargetASTNode, lastItem: ItemASTNode | null) => void> = {
      'always': forceTrailingComma,
      'always-multiline': forceTrailingCommaIfMultiline,
      'only-multiline': allowTrailingCommaIfMultiline,
      'never': forbidTrailingComma,
      'ignore': () => {},
    }

    const checkObjects = predicate[normalizedOptions.objects]
    const checkArrays = predicate[normalizedOptions.arrays]
    const checkImports = predicate[normalizedOptions.imports]
    const checkExports = predicate[normalizedOptions.exports]
    const checkFunctions = predicate[normalizedOptions.functions]
    const checkImportAttributes = predicate[normalizedOptions.importAttributes]
    const checkDynamicImports = predicate[normalizedOptions.dynamicImports]
    const checkEnums = predicate[normalizedOptions.enums]
    const checkGenerics = predicate[normalizedOptions.generics]
    const checkTuples = predicate[normalizedOptions.tuples]

    return {
      ObjectExpression: node => checkObjects(node, last(node.properties)),
      ObjectPattern: node => checkObjects(node, last(node.properties)),
      ArrayExpression: node => checkArrays(node, last(node.elements)),
      ArrayPattern: node => checkArrays(node, last(node.elements)),
      ImportDeclaration: (node) => {
        const lastSpecifier = last(node.specifiers)
        if (lastSpecifier?.type === 'ImportSpecifier')
          checkImports(node, lastSpecifier)
        if (node.attributes?.length)
          checkImportAttributes(node, last(node.attributes))
      },
      ExportNamedDeclaration: (node) => {
        if (node.specifiers.length)
          checkExports(node, last(node.specifiers))
        if (node.attributes?.length)
          checkImportAttributes(node, last(node.attributes))
      },
      ExportAllDeclaration: (node) => {
        if (node.attributes?.length)
          checkImportAttributes(node, last(node.attributes))
      },
      FunctionDeclaration: node => checkFunctions(node, last(node.params)),
      FunctionExpression: node => checkFunctions(node, last(node.params)),
      ArrowFunctionExpression: node => checkFunctions(node, last(node.params)),
      CallExpression: node => checkFunctions(node, last(node.arguments)),
      NewExpression: node => checkFunctions(node, last(node.arguments)),
      ImportExpression: node => checkDynamicImports(node, node.options ?? node.source),
      TSEnumDeclaration: node => checkEnums(node, last(node.body?.members ?? node.members)),
      TSTypeParameterDeclaration: node => checkGenerics(node, last(node.params)),
      TSTypeParameterInstantiation: node => forbidTrailingComma(node, last(node.params)),
      TSTupleType: node => checkTuples(node, last(node.elementTypes)),
      TSDeclareFunction: node => checkFunctions(node, last(node.params)),
      TSFunctionType: node => checkFunctions(node, last(node.params)),
    }
  },
})
