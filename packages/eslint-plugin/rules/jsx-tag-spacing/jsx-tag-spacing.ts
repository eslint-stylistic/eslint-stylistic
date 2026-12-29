import type { RuleContext, Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { isSingleLine, isTokenOnSameLine } from '#utils/ast'
import { createRule } from '#utils/create-rule'

type Option = Exclude<RuleOptions[0], undefined>
type Context = RuleContext<MessageIds, RuleOptions>

function validateClosingSlash(
  context: Context,
  node: Tree.JSXOpeningElement | Tree.JSXClosingElement,
  option: Option['closingSlash'],
) {
  const sourceCode = context.sourceCode

  let adjacent

  if ('selfClosing' in node && node.selfClosing) {
    const lastTokens = sourceCode.getLastTokens(node, 2)

    adjacent = !sourceCode.isSpaceBetween(lastTokens[0], lastTokens[1])

    if (option === 'never') {
      if (!adjacent) {
        context.report({
          node,
          messageId: 'selfCloseSlashNoSpace',
          loc: {
            start: lastTokens[0].loc.start,
            end: lastTokens[1].loc.end,
          },
          fix(fixer) {
            if (sourceCode.commentsExistBetween(lastTokens[0], lastTokens[1]))
              return null
            return fixer.removeRange([lastTokens[0].range[1], lastTokens[1].range[0]])
          },
        })
      }
    }
    else if (option === 'always' && adjacent) {
      context.report({
        node,
        messageId: 'selfCloseSlashNeedSpace',
        loc: {
          start: lastTokens[0].loc.start,
          end: lastTokens[1].loc.end,
        },
        fix(fixer) {
          return fixer.insertTextBefore(lastTokens[1], ' ')
        },
      })
    }
  }
  else {
    const firstTokens = sourceCode.getFirstTokens(node, 2)

    adjacent = !sourceCode.isSpaceBetween(firstTokens[0], firstTokens[1])

    if (option === 'never') {
      if (!adjacent) {
        context.report({
          node,
          messageId: 'closeSlashNoSpace',
          loc: {
            start: firstTokens[0].loc.start,
            end: firstTokens[1].loc.end,
          },
          fix(fixer) {
            if (sourceCode.commentsExistBetween(firstTokens[0], firstTokens[1]))
              return null
            return fixer.removeRange([firstTokens[0].range[1], firstTokens[1].range[0]])
          },
        })
      }
    }
    else if (option === 'always' && adjacent) {
      context.report({
        node,
        messageId: 'closeSlashNeedSpace',
        loc: {
          start: firstTokens[0].loc.start,
          end: firstTokens[1].loc.end,
        },
        fix(fixer) {
          return fixer.insertTextBefore(firstTokens[1], ' ')
        },
      })
    }
  }
}

function validateBeforeSelfClosing(
  context: Context,
  node: Tree.JSXOpeningElement | Tree.JSXClosingElement,
  option: Option['beforeSelfClosing'],
) {
  const sourceCode = context.sourceCode
  const [leftToken, closingSlash] = sourceCode.getLastTokens(node, 3)

  if (!isSingleLine(node) && option === 'proportional-always') {
    if (isTokenOnSameLine(leftToken, closingSlash)) {
      context.report({
        node,
        messageId: 'beforeSelfCloseNeedNewline',
        loc: leftToken.loc.end,
        fix(fixer) {
          return fixer.insertTextBefore(closingSlash, '\n')
        },
      })
      return
    }
  }

  if (!isTokenOnSameLine(leftToken, closingSlash))
    return

  const leftTokenOrComment = sourceCode.getTokenBefore(closingSlash, { includeComments: true })!

  if ((option === 'always' || option === 'proportional-always') && !sourceCode.isSpaceBetween(leftToken, closingSlash)) {
    context.report({
      node,
      messageId: 'beforeSelfCloseNeedSpace',
      loc: closingSlash.loc.start,
      fix(fixer) {
        return fixer.insertTextBefore(closingSlash, ' ')
      },
    })
  }
  else if (option === 'never' && sourceCode.isSpaceBetween(leftTokenOrComment, closingSlash)) {
    context.report({
      node,
      messageId: 'beforeSelfCloseNoSpace',
      loc: closingSlash.loc.start,
      fix(fixer) {
        return fixer.removeRange([leftTokenOrComment.range[1], closingSlash.range[0]])
      },
    })
  }
}

function validateAfterOpening(
  context: Context,
  node: Tree.JSXOpeningElement | Tree.JSXClosingElement,
  option: Option['afterOpening'],
) {
  const sourceCode = context.sourceCode
  const openingToken = sourceCode.getTokenBefore(node.name)!

  if (option === 'allow-multiline') {
    if (openingToken.loc.start.line !== node.name.loc.start.line)
      return
  }

  const adjacent = !sourceCode.isSpaceBetween(openingToken, node.name as unknown as Token)

  if (option === 'never' || option === 'allow-multiline') {
    if (!adjacent) {
      context.report({
        node,
        messageId: 'afterOpenNoSpace',
        loc: {
          start: openingToken.loc.start,
          end: node.name.loc.start,
        },
        fix(fixer) {
          if (sourceCode.commentsExistBetween(openingToken, node.name))
            return null
          return fixer.removeRange([openingToken.range[1], node.name.range[0]])
        },
      })
    }
  }
  else if (option === 'always' && adjacent) {
    context.report({
      node,
      messageId: 'afterOpenNeedSpace',
      loc: {
        start: openingToken.loc.start,
        end: node.name.loc.start,
      },
      fix(fixer) {
        return fixer.insertTextBefore(node.name, ' ')
      },
    })
  }
}

function validateBeforeClosing(
  context: RuleContext<MessageIds, RuleOptions>,
  node: Tree.JSXOpeningElement | Tree.JSXClosingElement,
  option: Option['beforeClosing'],
) {
  // Don't enforce this rule for self closing tags
  if (!('selfClosing' in node && node.selfClosing)) {
    const sourceCode = context.sourceCode
    const [leftToken, closingToken] = sourceCode.getLastTokens(node, 2)

    if (!isSingleLine(node) && option === 'proportional-always') {
      if (isTokenOnSameLine(leftToken, closingToken)) {
        context.report({
          node,
          messageId: 'beforeCloseNeedNewline',
          loc: leftToken.loc.end,
          fix(fixer) {
            return fixer.insertTextBefore(closingToken, '\n')
          },
        })
        return
      }
    }

    if (leftToken.loc.start.line !== closingToken.loc.start.line)
      return

    const leftTokenOrComment = sourceCode.getTokenBefore(closingToken, { includeComments: true })!
    // An opening tag on a single line can't have a space with 'proportional-always'
    const isSpaceForbidden = option === 'never' || (option === 'proportional-always' && node.type === 'JSXOpeningElement')

    if (isSpaceForbidden && sourceCode.isSpaceBetween(leftTokenOrComment, closingToken)) {
      context.report({
        node,
        messageId: 'beforeCloseNoSpace',
        loc: {
          start: leftToken.loc.end,
          end: closingToken.loc.start,
        },
        fix(fixer) {
          return fixer.removeRange([leftTokenOrComment.range[1], closingToken.range[0]])
        },
      })
    }
    else if (option === 'always' && !sourceCode.isSpaceBetween(leftToken, closingToken)) {
      context.report({
        node,
        loc: {
          start: leftToken.loc.end,
          end: closingToken.loc.start,
        },
        messageId: 'beforeCloseNeedSpace',
        fix(fixer) {
          return fixer.insertTextBefore(closingToken, ' ')
        },
      })
    }
  }
}

export default createRule<RuleOptions, MessageIds>({
  name: 'jsx-tag-spacing',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce whitespace in and around the JSX opening and closing brackets',
    },
    fixable: 'whitespace',
    schema: [
      {
        type: 'object',
        properties: {
          closingSlash: {
            type: 'string',
            enum: ['always', 'never', 'allow'],
          },
          beforeSelfClosing: {
            type: 'string',
            enum: [
              'always',
              'proportional-always',
              'never',
              'allow',
            ],
          },
          afterOpening: {
            type: 'string',
            enum: [
              'always',
              'allow-multiline',
              'never',
              'allow',
            ],
          },
          beforeClosing: {
            type: 'string',
            enum: [
              'always',
              'proportional-always',
              'never',
              'allow',
            ],
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      {
        closingSlash: 'never',
        beforeSelfClosing: 'always',
        afterOpening: 'never',
        beforeClosing: 'allow',
      },
    ],
    messages: {
      selfCloseSlashNoSpace: 'Whitespace is forbidden between `/` and `>`; write `/>`',
      selfCloseSlashNeedSpace: 'Whitespace is required between `/` and `>`; write `/ >`',
      closeSlashNoSpace: 'Whitespace is forbidden between `<` and `/`; write `</`',
      closeSlashNeedSpace: 'Whitespace is required between `<` and `/`; write `< /`',
      beforeSelfCloseNoSpace: 'A space is forbidden before closing bracket',
      beforeSelfCloseNeedSpace: 'A space is required before closing bracket',
      beforeSelfCloseNeedNewline: 'A newline is required before closing bracket',
      afterOpenNoSpace: 'A space is forbidden after opening bracket',
      afterOpenNeedSpace: 'A space is required after opening bracket',
      beforeCloseNoSpace: 'A space is forbidden before closing bracket',
      beforeCloseNeedSpace: 'Whitespace is required before closing bracket',
      beforeCloseNeedNewline: 'A newline is required before closing bracket',
    },
  },
  create(context, [options]) {
    const {
      closingSlash,
      beforeSelfClosing,
      afterOpening,
      beforeClosing,
    } = options!
    return {
      JSXOpeningElement(node) {
        if (closingSlash !== 'allow' && node.selfClosing)
          validateClosingSlash(context, node, closingSlash)

        if (afterOpening !== 'allow')
          validateAfterOpening(context, node, afterOpening)

        if (beforeSelfClosing !== 'allow' && node.selfClosing)
          validateBeforeSelfClosing(context, node, beforeSelfClosing)

        if (beforeClosing !== 'allow')
          validateBeforeClosing(context, node, beforeClosing)
      },
      JSXClosingElement(node) {
        if (afterOpening !== 'allow')
          validateAfterOpening(context, node, afterOpening)

        if (closingSlash !== 'allow')
          validateClosingSlash(context, node, closingSlash)

        if (beforeClosing !== 'allow')
          validateBeforeClosing(context, node, beforeClosing)
      },
    }
  },
})
