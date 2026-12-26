import type { ASTNode, Token, Tree } from '#types'
import type { BaseConfig, MessageIds, OverrideConfig, RuleOptions } from './types'
import {
  AST_NODE_TYPES,
  isClosingBraceToken,
  isClosingBracketToken,
  isClosingParenToken,
  isNotCommaToken,
  isOpeningBraceToken,
  isOpeningBracketToken,
  isOpeningParenToken,
  isSingleLine,
  isTokenOnSameLine,
} from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { safeReplaceTextBetween } from '#utils/fix'
import { getTokenIndex, lowerBoundToken } from '#utils/token-index'

export default createRule<RuleOptions, MessageIds>({
  name: 'list-style',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce consistent spacing and line break styles inside brackets.',
    },
    fixable: 'whitespace',
    schema: [
      {
        $defs: {
          singleLineConfig: {
            type: 'object',
            additionalProperties: false,
            properties: {
              spacing: {
                type: 'string',
                enum: ['always', 'never'],
              },
              maxItems: {
                type: 'integer',
                minimum: 0,
              },
            },
          },
          multiLineConfig: {
            type: 'object',
            additionalProperties: false,
            properties: {
              minItems: {
                type: 'integer',
                minimum: 0,
              },
            },
          },
          baseConfig: {
            type: 'object',
            additionalProperties: false,
            properties: {
              empty: {
                type: 'string',
                enum: ['ignore', 'always', 'never'],
              },
              singleLine: { $ref: '#/items/0/$defs/singleLineConfig' },
              multiLine: { $ref: '#/items/0/$defs/multiLineConfig' },
            },
          },
          overrideConfig: {
            oneOf: [
              { $ref: '#/items/0/$defs/baseConfig' },
              {
                type: 'string',
                enum: ['off'],
              },
            ],
          },
        },
        type: 'object',
        additionalProperties: false,
        properties: {
          empty: {
            type: 'string',
            enum: ['ignore', 'always', 'never'],
          },
          singleLine: { $ref: '#/items/0/$defs/singleLineConfig' },
          multiLine: { $ref: '#/items/0/$defs/multiLineConfig' },
          overrides: {
            type: 'object',
            additionalProperties: false,
            /// keep-sorted
            properties: {
              '()': { $ref: '#/items/0/$defs/overrideConfig' },
              '[]': { $ref: '#/items/0/$defs/overrideConfig' },
              '{}': { $ref: '#/items/0/$defs/overrideConfig' },
              '<>': { $ref: '#/items/0/$defs/overrideConfig' },

              'ArrayExpression': { $ref: '#/items/0/$defs/overrideConfig' },
              'ArrayPattern': { $ref: '#/items/0/$defs/overrideConfig' },
              'ArrowFunctionExpression': { $ref: '#/items/0/$defs/overrideConfig' },
              'CallExpression': { $ref: '#/items/0/$defs/overrideConfig' },
              'ExportNamedDeclaration': { $ref: '#/items/0/$defs/overrideConfig' },
              'FunctionDeclaration': { $ref: '#/items/0/$defs/overrideConfig' },
              'FunctionExpression': { $ref: '#/items/0/$defs/overrideConfig' },
              'IfStatement': { $ref: '#/items/0/$defs/overrideConfig' },
              'ImportAttributes': { $ref: '#/items/0/$defs/overrideConfig' },
              'ImportDeclaration': { $ref: '#/items/0/$defs/overrideConfig' },
              'ImportExpression': { $ref: '#/items/0/$defs/overrideConfig' },
              'JSONArrayExpression': { $ref: '#/items/0/$defs/overrideConfig' },
              'JSONObjectExpression': { $ref: '#/items/0/$defs/overrideConfig' },
              'NewExpression': { $ref: '#/items/0/$defs/overrideConfig' },
              'ObjectExpression': { $ref: '#/items/0/$defs/overrideConfig' },
              'ObjectPattern': { $ref: '#/items/0/$defs/overrideConfig' },
              'TSDeclareFunction': { $ref: '#/items/0/$defs/overrideConfig' },
              'TSEnumBody': { $ref: '#/items/0/$defs/overrideConfig' },
              'TSFunctionType': { $ref: '#/items/0/$defs/overrideConfig' },
              'TSInterfaceBody': { $ref: '#/items/0/$defs/overrideConfig' },
              'TSTupleType': { $ref: '#/items/0/$defs/overrideConfig' },
              'TSTypeLiteral': { $ref: '#/items/0/$defs/overrideConfig' },
              'TSTypeParameterDeclaration': { $ref: '#/items/0/$defs/overrideConfig' },
              'TSTypeParameterInstantiation': { $ref: '#/items/0/$defs/overrideConfig' },
            },
          },
        },
      },
    ],
    // #region defaultOptions
    defaultOptions: [
      {
        empty: 'ignore',
        singleLine: {
        // `spacing` defaults to "always" for `{}` and "never" for other brackets
          maxItems: Number.POSITIVE_INFINITY,
        },
        multiLine: {
          minItems: 0,
        },
      },
    ],
    // #endregion defaultOptions
    messages: {
      shouldSpacing: `Should have space between '{{prev}}' and '{{next}}'`,
      shouldNotSpacing: `Should not have space(s) between '{{prev}}' and '{{next}}'`,
      shouldWrap: `Should have line break between '{{prev}}' and '{{next}}'`,
      shouldNotWrap: `Should not have line break(s) between '{{prev}}' and '{{next}}'`,
    },
  },
  create: (context, [options]) => {
    const { sourceCode } = context
    const tokenIndex = getTokenIndex(sourceCode)
    const {
      empty = 'ignore',
      singleLine,
      multiLine,
      overrides,
    } = options!

    type OverrideKey = keyof NonNullable<typeof overrides>

    const _resolvedOptions = new Map<OverrideKey, Required<OverrideConfig>>()

    function resolveOption(parenType: ParenType, nodeType: OverrideKey): Required<OverrideConfig> {
      if (_resolvedOptions.has(nodeType))
        return _resolvedOptions.get(nodeType)!

      let overridesByParen = overrides?.[parenType]
      let overridesByNode = overrides?.[nodeType]

      let resolved: Required<OverrideConfig>
      if (overridesByNode === 'off' || (overridesByNode === undefined && overridesByParen === 'off')) {
        resolved = 'off'
      }
      else {
        overridesByParen = typeof overridesByParen === 'object'
          ? overridesByParen
          : {}
        overridesByNode ??= {}

        resolved = {
          empty: overridesByNode.empty ?? overridesByParen.empty ?? empty,
          singleLine: {
            ...singleLine,
            ...overridesByParen.singleLine,
            ...overridesByNode.singleLine,
            spacing: overridesByNode.singleLine?.spacing
              ?? overridesByParen.singleLine?.spacing
              ?? singleLine?.spacing
              ?? (parenType === '{}'
                ? 'always'
                : 'never'),
          },
          multiLine: {
            ...multiLine,
            ...overridesByParen.multiLine,
            ...overridesByNode.multiLine,
          },
        }
      }

      _resolvedOptions.set(nodeType, resolved)
      return resolved
    }

    function getDelimiter(root: ASTNode, current: Token): string | undefined {
      if (root.type !== 'TSInterfaceBody' && root.type !== 'TSTypeLiteral')
        return

      return /(?:,|;)$/.test(current.value)
        ? undefined
        : ','
    }

    function checkSpacing(node: ASTNode, left: Token, right: Token, shouldSpace: boolean) {
      const all = tokenIndex.tokensAndComments
      const leftIdx = lowerBoundToken(all, left.range[0])
      const firstToken = all[leftIdx + 1]

      const firstSpaced = left.range[1] !== firstToken.range[0]
      if (firstSpaced !== shouldSpace) {
        context.report({
          node,
          messageId: shouldSpace ? 'shouldSpacing' : 'shouldNotSpacing',
          loc: {
            start: left.loc.end,
            end: firstToken.loc.start,
          },
          data: {
            prev: left.value,
            next: firstToken.value,
          },
          fix(fixer) {
            return shouldSpace
              ? fixer.insertTextAfter(left, ' ')
              : fixer.removeRange([left.range[1], firstToken.range[0]])
          },
        })
      }

      if (firstToken !== right) {
        const rightIdx = lowerBoundToken(all, right.range[0])
        const lastToken = all[rightIdx - 1]
        const lastSpaced = lastToken.range[1] !== right.range[0]
        if (lastSpaced !== shouldSpace) {
          context.report({
            node,
            messageId: shouldSpace ? 'shouldSpacing' : 'shouldNotSpacing',
            loc: {
              start: lastToken.loc.end,
              end: right.loc.start,
            },
            data: {
              prev: lastToken.value,
              next: right.value,
            },
            fix(fixer) {
              return shouldSpace
                ? fixer.insertTextAfter(lastToken, ' ')
                : fixer.removeRange([lastToken.range[1], right.range[0]])
            },
          })
        }
      }
    }

    function checkEmptyWrap(node: ASTNode, left: Token, right: Token, config: BaseConfig) {
      const firstToken = tokenIndex.getTokenAfterWithComments(left)!
      const lastToken = tokenIndex.getTokenBeforeWithComments(right)!

      if (firstToken !== right) {
        for (const [prev, next] of [
          [left, firstToken],
          [lastToken, right],
        ] as const) {
          if (isTokenOnSameLine(prev, next)) {
            context.report({
              node,
              messageId: 'shouldWrap',
              loc: { start: prev.loc.end, end: next.loc.start },
              data: { prev: prev.value, next: next.value },
              fix: safeReplaceTextBetween(sourceCode, prev, next, () => '\n'),
            })
          }
        }
        return
      }

      if (config.multiLine!.minItems === 0)
        return

      context.report({
        node,
        messageId: 'shouldNotWrap',
        loc: { start: left.loc.end, end: right.loc.start },
        data: { prev: left.value, next: right.value },
        fix: safeReplaceTextBetween(
          sourceCode,
          left,
          right,
          () => config.empty === 'always'
            ? ' '
            : '',
        ),
      })
    }

    function getLineIndent(token: Token) {
      return /^[ \t]*/.exec(sourceCode.lines[token.loc.start.line - 1])![0]
    }

    function checkWrap(node: ASTNode, items: (ASTNode | null)[], left: Token, right: Token, config: BaseConfig) {
      const len = items.length
      const tokenAfterLeft = tokenIndex.getTokenAfter(left)!

      const needWrap = (
        isSingleLine(node)
          ? len > config.singleLine!.maxItems!
          : len >= config.multiLine!.minItems! && !isTokenOnSameLine(left, items[0] ?? tokenAfterLeft)
      )

      function doCheck(prev: Token, next: Token) {
        if (isTokenOnSameLine(prev, next)) {
          if (!needWrap)
            return

          context.report({
            node,
            messageId: 'shouldWrap',
            loc: {
              start: prev.loc.end,
              end: next.loc.start,
            },
            data: {
              prev: prev.value,
              next: next.value,
            },
            fix: safeReplaceTextBetween(sourceCode, prev, next, () => {
              const indent = next === right
                ? getLineIndent(left)
                : isTokenOnSameLine(left, tokenAfterLeft)
                  ? ''
                  : getLineIndent(tokenAfterLeft)
              return `\n${indent}`
            }),
          })
        }
        else {
          if (needWrap)
            return

          context.report({
            node,
            messageId: 'shouldNotWrap',
            loc: {
              start: prev.loc.end,
              end: next.loc.start,
            },
            data: {
              prev: prev.value,
              next: next.value,
            },
            // No delimiter right after the opening brace: `{,a: 1}` does not parse.
            fix: safeReplaceTextBetween(sourceCode, prev, next, () => items.length === 1 || prev === left
              ? ''
              : getDelimiter(node, prev) ?? ''),
          })
        }
      }

      // Wrap outside import hints so a partial fix doesn't undo itself on the next pass.
      const wrapImport = node.type === AST_NODE_TYPES.ImportExpression && isSingleLine(node)
      doCheck(left, wrapImport
        ? tokenIndex.getTokenAfterWithComments(left)!
        : tokenAfterLeft)

      const tokens = tokenIndex.tokens
      for (let i = 0; i < len; i++) {
        const currentItem = items[i]
        if (!currentItem)
          continue

        let itemStartIdx = lowerBoundToken(tokens, currentItem.range[0])
        // The AST item's range does not include parentheses around it.
        while (itemStartIdx > 0 && tokens[itemStartIdx - 1] !== left && isOpeningParenToken(tokens[itemStartIdx - 1]))
          itemStartIdx--
        const currentFirstToken = tokens[itemStartIdx]

        if (i === 0 && tokenAfterLeft === currentFirstToken)
          continue

        doCheck(tokens[itemStartIdx - 1], currentFirstToken)
      }

      doCheck(
        wrapImport
          ? tokenIndex.getTokenBeforeWithComments(right)!
          : tokenIndex.getTokenBefore(right)!,
        right,
      )
    }

    type ParenType = '[]' | '{}' | '()' | '<>'

    const parenMatchers: Record<ParenType, { left: (token: Token) => boolean, right: (token: Token) => boolean }> = {
      '[]': {
        left: isOpeningBracketToken,
        right: isClosingBracketToken,
      },
      '{}': {
        left: isOpeningBraceToken,
        right: isClosingBraceToken,
      },
      '()': {
        left: isOpeningParenToken,
        right: isClosingParenToken,
      },
      '<>': {
        left: token => token.value === '<',
        right: token => token.value === '>',
      },
    }

    function getLeftParen(node: ASTNode, items: (ASTNode | null)[], type: ParenType, nodeType: OverrideKey) {
      switch (node.type) {
        // fun?.()
        // fun<T>()
        // new Foo<T>()
        case AST_NODE_TYPES.CallExpression:
        case AST_NODE_TYPES.NewExpression:
          return tokenIndex.getTokenAfterMatching(node.typeArguments ?? node.callee, isOpeningParenToken)

        // import((source), options) or import.defer((source))
        case AST_NODE_TYPES.ImportExpression:
          return tokenIndex.getFirstTokenMatching(node, isOpeningParenToken)

        // const foo = [, a]
        // const [, a] = foo
        case AST_NODE_TYPES.ArrayExpression:
        case AST_NODE_TYPES.ArrayPattern:
          return tokenIndex.getFirstToken(node)

        default: {
          if (items.length === 0) {
            if (nodeType === 'ImportAttributes') {
              return 'source' in node && node.source
                ? tokenIndex.getTokenAfterMatching(node.source, isOpeningBraceToken)
                : null
            }

            const tokens = tokenIndex.tokens
            const { left, right } = parenMatchers[type]
            const nodeEnd = node.range[1]
            let i = lowerBoundToken(tokens, node.range[0])
            const tLen = tokens.length
            for (; i < tLen && tokens[i].range[1] <= nodeEnd; i++) {
              const current = tokens[i]
              const next = tokens[i + 1]
              if (next && next.range[1] <= nodeEnd && left(current) && right(next))
                return current
            }
            return null
          }

          const maybeLeft = tokenIndex.getTokenBefore(items[0]!)
          // foo => bar
          const { left: matcher } = parenMatchers[type]
          return maybeLeft && matcher(maybeLeft)
            ? maybeLeft
            : null
        }
      }
    }

    function getRightParen(node: ASTNode, items: (ASTNode | null)[], type: ParenType, left: Token) {
      if (items.length === 0) {
        const maybeRight = tokenIndex.getTokenAfter(left)
        return maybeRight && parenMatchers[type].right(maybeRight)
          ? maybeRight
          : null
      }

      switch (node.type) {
        // fun(a, (b))
        // fun(/** @type {T} */ (b))
        case AST_NODE_TYPES.CallExpression:
        case AST_NODE_TYPES.ImportExpression:
        case AST_NODE_TYPES.NewExpression: {
          const maybeRight = tokenIndex.getLastToken(node)
          return maybeRight && isClosingParenToken(maybeRight)
            ? maybeRight
            : null
        }

        // const foo = [a, ]
        case AST_NODE_TYPES.ArrayExpression:
          return tokenIndex.getLastToken(node)

        case AST_NODE_TYPES.ArrayPattern:
          return node.typeAnnotation
            // const [a, b]: string[] = foo
            ? tokenIndex.getTokenBefore(node.typeAnnotation)!
            // const [a, ] = foo
            : tokenIndex.getLastToken(node)!

        default: {
          const maybeRight = tokenIndex.getTokenAfterMatching(items[items.length - 1]!, isNotCommaToken)
          // foo => bar
          const { right: matcher } = parenMatchers[type]
          return maybeRight && matcher(maybeRight)
            ? maybeRight
            : null
        }
      }
    }

    function getParens(node: ASTNode, items: (ASTNode | null)[], type: ParenType, nodeType: OverrideKey) {
      const left = getLeftParen(node, items, type, nodeType)
      const right = left && getRightParen(node, items, type, left)

      if (
        !left || !right
        || left.range[0] < node.range[0]
        || right.range[1] > node.range[1]
      ) {
        return null
      }

      return { left, right }
    }

    function check(parenType: ParenType, node: ASTNode, items: (ASTNode | null)[], overrideKey?: OverrideKey) {
      const nodeType = overrideKey ?? node.type as OverrideKey

      const config = resolveOption(parenType, nodeType)

      if (config === 'off')
        return

      const parens = getParens(node, items, parenType, nodeType)
      if (!parens)
        return

      const { left, right } = parens

      const isEmpty = items.length === 0
      if (isEmpty && config.empty === 'ignore')
        return

      if (isTokenOnSameLine(left, right) && items.length <= config.singleLine.maxItems!) {
        checkSpacing(
          node,
          left,
          right,
          isEmpty
            ? config.empty === 'always'
            : config.singleLine.spacing === 'always',
        )
      }
      else if (items.length === 0) {
        checkEmptyWrap(node, left, right, config)
      }
      else {
        checkWrap(node, items, left, right, config)
      }
    }

    /// keep-sorted
    return {
      ArrayExpression(node) {
        check('[]', node, node.elements)
      },
      ArrayPattern(node) {
        check('[]', node, node.elements)
      },
      ArrowFunctionExpression(node) {
        check('()', node, node.params)
      },
      CallExpression(node) {
        check('()', node, node.arguments)
      },
      ExportAllDeclaration(node) {
        if (node.attributes)
          check('{}', node, node.attributes, 'ImportAttributes')
      },
      ExportNamedDeclaration(node) {
        if (!node.declaration)
          check('{}', node, node.specifiers)

        if (node.attributes)
          check('{}', node, node.attributes, 'ImportAttributes')
      },
      FunctionDeclaration(node) {
        check('()', node, node.params)
      },
      FunctionExpression(node) {
        check('()', node, node.params)
      },
      IfStatement: (node) => {
        check('()', node, [node.test])
      },
      ImportDeclaration(node) {
        const specifiers = node.specifiers.filter(specifier => specifier.type === 'ImportSpecifier')
        if (
          specifiers.length
          || sourceCode.getTokens(node).some(token => isOpeningBraceToken(token) && token.range[0] < node.source.range[0])
        ) {
          check('{}', node, specifiers)
        }

        if (node.attributes)
          check('{}', node, node.attributes, 'ImportAttributes')
      },
      ImportExpression(node) {
        check('()', node, node.options
          ? [node.source, node.options]
          : [node.source])
      },
      JSONArrayExpression(node: Tree.ArrayExpression) {
        check('[]', node, node.elements)
      },
      JSONObjectExpression(node: Tree.ObjectExpression) {
        check('{}', node, node.properties)
      },
      NewExpression(node) {
        check('()', node, node.arguments)
      },
      ObjectExpression(node) {
        check('{}', node, node.properties)
      },
      ObjectPattern(node) {
        check('{}', node, node.properties)
      },
      TSDeclareFunction(node) {
        check('()', node, node.params)
      },
      TSEnumBody(node) {
        check('{}', node, node.members)
      },
      TSFunctionType(node) {
        check('()', node, node.params)
      },
      TSInterfaceBody(node) {
        check('{}', node, node.body)
      },
      // TSMappedType(node) {
      //   check('[]', node, )
      // },
      TSTupleType(node) {
        check('[]', node, node.elementTypes)
      },
      TSTypeLiteral(node) {
        check('{}', node, node.members)
      },
      TSTypeParameterDeclaration(node) {
        check('<>', node, node.params)
      },
      TSTypeParameterInstantiation(node) {
        check('<>', node, node.params)
      },
    }
  },
})
