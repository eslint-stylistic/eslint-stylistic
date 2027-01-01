import type { ASTNode, Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { getSwitchCaseColonToken, isArrowToken, isColonToken, isFunction, isKeywordToken, isTokenOnSameLine } from '#utils/ast'
import { createRule } from '#utils/create-rule'

export default createRule<RuleOptions, MessageIds>({
  name: 'space-before-blocks',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce consistent spacing before blocks',
    },
    languages: ['js/js'],
    fixable: 'whitespace',
    schema: [
      {
        oneOf: [
          {
            type: 'string',
            enum: ['always', 'never'],
          },
          {
            type: 'object',
            properties: {
              keywords: {
                type: 'string',
                enum: ['always', 'never', 'off'],
              },
              functions: {
                type: 'string',
                enum: ['always', 'never', 'off'],
              },
              classes: {
                type: 'string',
                enum: ['always', 'never', 'off'],
              },
              modules: {
                type: 'string',
                enum: ['always', 'never', 'off'],
              },
            },
            additionalProperties: false,
          },
        ],
      },
    ],
    defaultOptions: ['always'],
    messages: {
      unexpectedSpace: 'Unexpected space before opening brace.',
      missingSpace: 'Missing space before opening brace.',
    },
  },
  create(context, [config]) {
    const sourceCode = context.sourceCode

    const categoryConfig = typeof config === 'string'
      ? {
          functions: config,
          keywords: config,
          classes: config,
          modules: config,
        }
      : {
          functions: 'always',
          keywords: 'always',
          classes: 'always',
          modules: 'always',
          ...config,
        }

    /**
     * Checks whether the given node represents the body of a function.
     * @param node the node to check.
     * @returns `true` if the node is function body.
     */
    function isFunctionBody(node: ASTNode | Token): node is Tree.BlockStatement {
      if (!('parent' in node))
        return false

      const parent = node.parent

      return (
        node.type === 'BlockStatement'
        && isFunction(parent)
        && parent.body === node
      )
    }

    /**
     * Checks whether the spacing before the given block is already controlled by another rule:
     * - `arrow-spacing` checks spaces after `=>`.
     * - `keyword-spacing` checks spaces after keywords in certain contexts.
     * - `switch-colon-spacing` checks spaces after `:` of switch cases.
     * @param precedingToken first token before the block.
     * @param node `BlockStatement` node or `{` token of a `SwitchStatement` node.
     * @returns `true` if requiring or disallowing spaces before the given block could produce conflicts with other rules.
     */
    function isConflicted(precedingToken: Token, node: ASTNode | Token) {
      return (
        isArrowToken(precedingToken)
        || (
          isKeywordToken(precedingToken)
          && !isFunctionBody(node)
          && node.type !== 'ClassBody'
        )
        || (
          isColonToken(precedingToken)
          && 'parent' in node
          && node.parent
          && node.parent.type === 'SwitchCase'
          && precedingToken === getSwitchCaseColonToken(node.parent, sourceCode)
        )
      )
    }

    function checkPrecedingSpace(node: ASTNode | Token): void {
      const config = isFunctionBody(node)
        ? categoryConfig.functions
        : node.type === 'ClassBody' || node.type === 'TSEnumBody' || node.type === 'TSInterfaceBody'
          ? categoryConfig.classes
          : node.type === 'TSModuleBlock'
            ? categoryConfig.modules
            : categoryConfig.keywords

      if (config === 'off')
        return

      const precedingToken = sourceCode.getTokenBefore(node)
      if (precedingToken && !isConflicted(precedingToken, node) && isTokenOnSameLine(precedingToken, node)) {
        const precedingTokenOrComment = sourceCode.getTokenBefore(node, { includeComments: true })!

        if (config === 'always' && !sourceCode.isSpaceBetween(precedingToken, node)) {
          context.report({
            node,
            messageId: 'missingSpace',
            fix(fixer) {
              return fixer.insertTextBefore(node, ' ')
            },
          })
        }
        else if (config === 'never' && sourceCode.isSpaceBetween(precedingTokenOrComment, node)) {
          context.report({
            node,
            messageId: 'unexpectedSpace',
            fix(fixer) {
              return fixer.removeRange([
                precedingTokenOrComment.range[1],
                node.range[0],
              ])
            },
          })
        }
      }
    }

    return {
      BlockStatement: checkPrecedingSpace,
      ClassBody: checkPrecedingSpace,
      SwitchStatement(node) {
        const openingBrace = node.cases.length > 0
          ? sourceCode.getTokenBefore(node.cases[0])!
          : sourceCode.getLastToken(node, 1)!

        checkPrecedingSpace(openingBrace)
      },
      TSEnumBody: checkPrecedingSpace,
      TSInterfaceBody: checkPrecedingSpace,
      TSModuleBlock: checkPrecedingSpace,
    }
  },
})
