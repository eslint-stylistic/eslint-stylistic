/**
 * @fileoverview Rule to check for max length on a line.
 * @author Matt DuVall <http://www.mattduvall.com>
 */

import type { ASTNode, JSONSchema, Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { isOpeningBraceToken, isSingleLine } from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { lowerBoundToken } from '#utils/token-index'

const OPTIONS_SCHEMA: JSONSchema.JSONSchema4 = {
  type: 'object',
  properties: {
    code: {
      type: 'integer',
      minimum: 0,
    },
    comments: {
      type: 'integer',
      minimum: 0,
    },
    tabWidth: {
      type: 'integer',
      minimum: 0,
    },
    ignorePattern: {
      type: 'string',
    },
    ignoreComments: {
      type: 'boolean',
    },
    ignoreStrings: {
      type: 'boolean',
    },
    ignoreUrls: {
      type: 'boolean',
    },
    ignoreTemplateLiterals: {
      type: 'boolean',
    },
    ignoreRegExpLiterals: {
      type: 'boolean',
    },
    ignoreTrailingComments: {
      type: 'boolean',
    },
  },
  additionalProperties: false,
}

const OPTIONS_OR_INTEGER_SCHEMA: JSONSchema.JSONSchema4 = {
  anyOf: [
    OPTIONS_SCHEMA,
    {
      type: 'integer',
      minimum: 0,
    },
  ],
}

export default createRule<RuleOptions, MessageIds>({
  name: 'max-len',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce a maximum line length',
    },
    schema: [
      OPTIONS_OR_INTEGER_SCHEMA,
      OPTIONS_OR_INTEGER_SCHEMA,
      OPTIONS_SCHEMA,
    ],
    defaultOptions: [
      {
        code: 80,
        tabWidth: 4,
      },
    ],
    messages: {
      max: 'This line has a length of {{lineLength}}. Maximum allowed is {{maxLength}}.',
      maxComment: 'This line has a comment length of {{lineLength}}. Maximum allowed is {{maxCommentLength}}.',
    },
  },
  create(context) {
    /**
     * Inspired by http://tools.ietf.org/html/rfc3986#appendix-B, however:
     * - They're matching an entire string that we know is a URI
     * - We're matching part of a string where we think there *might* be a URL
     * - We're only concerned about URLs, as picking out any URI would cause
     *   too many false positives
     * - A scheme starts with a letter. Allow leading punctuation (`...https://`),
     *   but don't match a suffix of `9my-app://` or `9+my-app://`.
     * - Leave `://` available as a boundary if a rejected list marker is
     *   immediately followed by another URL (`9.docs://https://example.com`).
     */
    const URL_REGEXP = /(?:(?:^|[^a-zA-Z0-9+.-])[+.-]*|(?:^|[^a-zA-Z0-9+."'`-])(\d+\.))[a-zA-Z][a-zA-Z0-9+.-]*(?=:\/\/[^?#])/gu

    const sourceCode = context.sourceCode

    function hasUrl(line: string, lineNumber: number): boolean {
      if (!line.includes('://'))
        return false

      for (const match of line.matchAll(URL_REGEXP)) {
        // Only allow a list marker without a space (//1.https://…) inside a comment.
        if (!match[1])
          return true

        const start = sourceCode.getIndexFromLoc({ line: lineNumber, column: match.index })
        const comments = sourceCode.getAllComments()
        const comment = comments[lowerBoundToken(comments, start + 1) - 1]
        if (comment && comment.range[1] >= start + match[0].length)
          return true
      }
      return false
    }

    /**
     * Computes the length of a line that may contain tabs. The width of each
     * tab will be the number of spaces to the next tab stop.
     * @param line The line.
     * @param tabWidth The width of each tab stop in spaces.
     * @returns The computed line length.
     * @private
     */
    function computeLineLength(line: string, tabWidth: number): number {
      let extraCharacterCount = 0

      line.replace(/\t/gu, (_, offset) => {
        const totalOffset = offset + extraCharacterCount
        const previousTabStopOffset = tabWidth
          ? totalOffset % tabWidth
          : 0
        const spaceCount = tabWidth - previousTabStopOffset

        extraCharacterCount += spaceCount - 1 // -1 for the replaced tab
        return '' // pass type check
      })
      return Array.from(line).length + extraCharacterCount
    }

    // The options object must be the last option specified…

    const options = Object.assign({}, context.options[context.options.length - 1]) as NonNullable<Exclude<RuleOptions[0], number>>

    // …but max code length…
    if (typeof context.options[0] === 'number')
      options.code = context.options[0]

    // …and tabWidth can be optionally specified directly as integers.
    if (typeof context.options[1] === 'number')
      options.tabWidth = context.options[1]

    const maxLength = typeof options.code === 'number'
      ? options.code
      : 80
    const tabWidth = typeof options.tabWidth === 'number'
      ? options.tabWidth
      : 4
    const ignoreComments = !!options.ignoreComments
    const ignoreStrings = !!options.ignoreStrings
    const ignoreTemplateLiterals = !!options.ignoreTemplateLiterals
    const ignoreRegExpLiterals = !!options.ignoreRegExpLiterals
    const ignoreTrailingComments = !!options.ignoreTrailingComments || !!options.ignoreComments
    const ignoreUrls = !!options.ignoreUrls
    const maxCommentLength = options.comments
    let ignorePattern: RegExp | null = null

    if (options.ignorePattern)
      ignorePattern = new RegExp(options.ignorePattern, 'u')

    /**
     * Tells if a given comment is trailing: it starts on the current line and
     * extends to or past the end of the current line.
     * @param line The source line we want to check for a trailing comment on
     * @param lineNumber The one-indexed line number for line
     * @param comment The comment to inspect
     * @returns If the comment is trailing on the given line
     */
    function isTrailingComment(line: string, lineNumber: number, comment: ASTNode): boolean {
      return comment
        && (comment.loc.start.line === lineNumber && lineNumber <= comment.loc.end.line)
        && (comment.loc.end.line > lineNumber || comment.loc.end.column === line.length)
    }

    /**
     * Tells if a comment encompasses the entire line.
     * @param line The source line with a trailing comment
     * @param lineNumber The one-indexed line number this is on
     * @param comment The comment to remove
     * @returns If the comment covers the entire line
     */
    function isFullLineComment(line: string, lineNumber: number, comment: ASTNode | Tree.Comment): boolean {
      const start = comment.loc.start
      const end = comment.loc.end
      const isFirstTokenOnLine = !line.slice(0, comment.loc.start.column).trim()

      return comment
        && (start.line < lineNumber || (start.line === lineNumber && isFirstTokenOnLine))
        && (end.line > lineNumber || (end.line === lineNumber && end.column === line.length))
    }

    /**
     * Check if a node is a JSXEmptyExpression contained in a single line JSXExpressionContainer.
     * @param node A node to check.
     * @returns True if the node is a JSXEmptyExpression contained in a single line JSXExpressionContainer.
     */
    function isJSXEmptyExpressionInSingleLineContainer(node: ASTNode): boolean {
      if (!node || !node.parent || node.type !== 'JSXEmptyExpression' || node.parent.type !== 'JSXExpressionContainer')
        return false

      const parent = node.parent

      return isSingleLine(parent)
    }

    /**
     * Gets the line after the comment and any remaining trailing whitespace is
     * stripped.
     * @param line The source line with a trailing comment
     * @param comment The comment to remove
     * @returns Line without comment and trailing whitespace
     */
    function stripTrailingComment(line: string, comment: ASTNode): string {
      // loc.column is zero-indexed
      return line.slice(0, comment.loc.start.column).replace(/\s+$/u, '')
    }

    // whether each JSX text already checked is the value of an attribute
    const jsxTextsInAttribute = new Map<Token, boolean>()

    /**
     * Tells if a token is a literal ignored by the options.
     * @param token The token to check
     * @returns If the token is an ignored literal
     */
    function isIgnoredLiteral(token: Token): boolean {
      switch (token.type) {
        case 'String':
          return ignoreStrings
        case 'JSXText': {
          if (!ignoreStrings)
            return false

          // a multiline JSX text may be checked for several lines, `getNodeByRangeIndex()` walks the AST
          let isInAttribute = jsxTextsInAttribute.get(token)

          if (isInAttribute === undefined) {
            isInAttribute = sourceCode.getNodeByRangeIndex(token.range[0] - 1)!.type === 'JSXAttribute'
            jsxTextsInAttribute.set(token, isInAttribute)
          }
          return isInAttribute
        }
        case 'Template':
          return ignoreTemplateLiterals
        case 'RegularExpression':
          return ignoreRegExpLiterals
        default:
          return false
      }
    }

    /**
     * Tells if a line contains, even partially, a literal ignored by the options.
     * Works with the offsets only, the tokens are sorted and don't overlap.
     * @param lineNumber The one-indexed line number
     * @returns If the line contains an ignored literal
     */
    function hasIgnoredLiteral(lineNumber: number): boolean {
      const tokens = sourceCode.ast.tokens
      const lineStart = sourceCode.getIndexFromLoc({ line: lineNumber, column: 0 })
      const nextLineStart = lineNumber < sourceCode.lines.length
        ? sourceCode.getIndexFromLoc({ line: lineNumber + 1, column: 0 })
        : Infinity
      let index = lowerBoundToken(tokens, lineStart)

      // the previous token may span this line (e.g. a multiline template literal)
      if (index > 0 && tokens[index - 1].range[1] >= lineStart)
        index--

      for (; index < tokens.length && tokens[index].range[0] < nextLineStart; index++) {
        if (isIgnoredLiteral(tokens[index]))
          return true
      }
      return false
    }

    /**
     * Returns an array of all comments in the source code.
     * If the element in the array is a JSXEmptyExpression contained with a single line JSXExpressionContainer,
     * the element is changed with JSXExpressionContainer node.
     * @returns An array of comment nodes
     */
    function getAllComments(): ASTNode[] {
      const comments: ASTNode[] = []

      sourceCode.getAllComments()
        .forEach((commentNode) => {
          // a JSX empty expression starts with a brace, checked first as `getNodeByRangeIndex()` walks the AST
          const containingNode = isOpeningBraceToken(sourceCode.getTokenBefore(commentNode))
            ? sourceCode.getNodeByRangeIndex(commentNode.range[0])!
            : null

          if (containingNode && isJSXEmptyExpressionInSingleLineContainer(containingNode)) {
            // push a unique node only
            if (comments[comments.length - 1] !== containingNode.parent)
              comments.push(containingNode.parent!)
          }
          else {
            comments.push(commentNode as unknown as ASTNode)
          }
        })

      return comments
    }

    /**
     * Check the program for max length
     * @param node Node to examine
     * @private
     */
    function checkProgramForMaxLength(node: ASTNode): void {
      // split (honors line-ending)
      const lines = sourceCode.lines

      /**
       * Quick path: an upper bound of the length (a tab is at most `tabWidth` wide, a code point at least one UTF-16
       * unit) keeps only the lines which may be too long, before any work on the comments and the tokens
       */
      const quickMaxLength = Math.min(maxCommentLength || maxLength, maxLength)
      const longLineNumbers: number[] = []

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        let lineLength = line.length

        if (lineLength * Math.max(tabWidth, 1) <= quickMaxLength)
          continue

        let tabIndex = -1

        do {
          if (lineLength > quickMaxLength) {
            longLineNumbers.push(i + 1)
            break
          }
          tabIndex = line.indexOf('\t', tabIndex + 1)
          if (tabIndex !== -1)
            lineLength += tabWidth - 1
        } while (tabIndex !== -1)
      }

      if (longLineNumbers.length === 0)
        return

      // list of comments to ignore
      const comments = ignoreComments || maxCommentLength || ignoreTrailingComments
        ? getAllComments()
        : []

      // we iterate over comments in parallel with the lines
      let commentsIndex = 0

      for (const lineNumber of longLineNumbers) {
        const line = lines[lineNumber - 1]

        /**
         * if we're checking comment length; we need to know whether this
         * line is a comment
         */
        let lineIsComment = false
        let textToMeasure

        /**
         * We can short-circuit the comment checks if we're already out of
         * comments to check.
         */
        if (commentsIndex < comments.length) {
          let comment = null

          // iterate over comments until we find one past the current line
          do
            comment = comments[++commentsIndex]
          while (comment && comment.loc.start.line <= lineNumber)

          // and step back by one
          comment = comments[--commentsIndex]

          if (isFullLineComment(line, lineNumber, comment)) {
            if (ignoreComments)
              continue

            lineIsComment = true
            textToMeasure = line
          }
          else if (ignoreTrailingComments && isTrailingComment(line, lineNumber, comment)) {
            textToMeasure = stripTrailingComment(line, comment)

            // ignore multiple trailing comments in the same line
            let lastIndex = commentsIndex

            while (isTrailingComment(textToMeasure, lineNumber, comments[--lastIndex]))
              textToMeasure = stripTrailingComment(textToMeasure, comments[lastIndex])
          }
          else {
            textToMeasure = line
          }
        }
        else {
          textToMeasure = line
        }
        if (ignorePattern && ignorePattern.test(textToMeasure)
          || ignoreUrls && hasUrl(textToMeasure, lineNumber)
          || (ignoreStrings || ignoreTemplateLiterals || ignoreRegExpLiterals) && hasIgnoredLiteral(lineNumber)) {
          // ignore this line
          continue
        }

        const lineLength = computeLineLength(textToMeasure, tabWidth)
        const commentLengthApplies = lineIsComment && maxCommentLength

        const loc = {
          start: {
            line: lineNumber,
            column: 0,
          },
          end: {
            line: lineNumber,
            column: textToMeasure.length,
          },
        }

        if (commentLengthApplies) {
          if (lineLength > maxCommentLength) {
            context.report({
              node,
              loc,
              messageId: 'maxComment',
              data: {
                lineLength,
                maxCommentLength,
              },
            })
          }
        }
        else if (lineLength > maxLength) {
          context.report({
            node,
            loc,
            messageId: 'max',
            data: {
              lineLength,
              maxLength,
            },
          })
        }
      }
    }

    return {
      Program: checkProgramForMaxLength,
    }
  },
})
