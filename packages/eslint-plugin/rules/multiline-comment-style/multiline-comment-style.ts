/**
 * @fileoverview enforce a particular style for multiline comments
 * @author Teddy Katz
 */

import type { Token, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { isDirectiveComment, isHashbangComment, isSingleLine, isTokenOnSameLine, isWhiteSpaces, LINEBREAK_MATCHER, WHITE_SPACES_PATTERN } from '#utils/ast'
import { createRule } from '#utils/create-rule'
import { getTokenIndex } from '#utils/token-index'

export default createRule<RuleOptions, MessageIds>({
  name: 'multiline-comment-style',
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Enforce a particular style for multiline comments',
    },
    languages: ['js/js'],
    fixable: 'whitespace',
    schema: {
      anyOf: [
        {
          type: 'array',
          items: [
            {
              enum: ['starred-block', 'bare-block'],
              type: 'string',
            },
          ],
          additionalItems: false,
        },
        {
          type: 'array',
          items: [
            {
              enum: ['separate-lines'],
              type: 'string',
            },
            {
              type: 'object',
              properties: {
                checkJSDoc: {
                  type: 'boolean',
                },
                checkExclamation: {
                  type: 'boolean',
                },
              },
              additionalProperties: false,
            },
          ],
          additionalItems: false,
        },
      ],
    },
    defaultOptions: ['starred-block'],
    messages: {
      expectedBlock: 'Expected a block comment instead of consecutive line comments.',
      expectedBareBlock: 'Expected a block comment without padding stars.',
      startNewline: 'Expected a linebreak after \'/*\'.',
      endNewline: 'Expected a linebreak before \'*/\'.',
      missingStar: 'Expected a \'*\' at the start of this line.',
      alignment: 'Expected this line to be aligned with the start of the comment.',
      expectedLines: 'Expected multiple line comments instead of a block comment.',
    },
  },
  create(context, [style, options = {}]) {
    const {
      checkJSDoc,
      checkExclamation,
    } = options!

    const sourceCode = context.sourceCode
    const comments = sourceCode.getAllComments()
    if (comments.length === 0)
      return {}

    const tokenIndex = getTokenIndex(sourceCode)

    // ----------------------------------------------------------------------
    // Helpers
    // ----------------------------------------------------------------------

    /**
     * Checks if a comment line is starred.
     * @param line A string representing a comment line.
     * @returns Whether or not the comment line is starred.
     */
    function isStarredCommentLine(line: string): boolean {
      return /^\s*\*/u.test(line)
    }

    /**
     * Checks if a comment group is in starred-block form.
     * @param firstComment A group of comments, containing either multiple line comments or a single block comment.
     * @returns Whether or not the comment group is in starred block form.
     */
    function isStarredBlockComment([firstComment]: Token[]): boolean {
      if (firstComment.type !== 'Block')
        return false

      const lines = firstComment.value.split(LINEBREAK_MATCHER)

      // The first and last lines can only contain whitespace.
      return lines.length > 0 && lines.every((line, i) => i === 0 || i === lines.length - 1
        ? isWhiteSpaces(line)
        : isStarredCommentLine(line))
    }

    /**
     * Checks if a comment group is in JSDoc form.
     * @param firstComment A group of comments, containing either multiple line comments or a single block comment.
     * @returns Whether or not the comment group is in JSDoc form.
     */
    function isJSDocComment([firstComment]: Token[]): boolean {
      if (firstComment.type !== 'Block')
        return false

      const lines = firstComment.value.split(LINEBREAK_MATCHER)

      // JSDoc only needs the `/**` opener, the inner lines can be indented in any way
      return /^\*\s*$/u.test(lines[0])
        && isWhiteSpaces(lines.at(-1)!)
    }

    /**
     * Checks if a comment group is in exclamation form.
     * @param firstComment A group of comments, containing either multiple line comments or a single block comment.
     * @returns Whether or not the comment group is in exclamation form.
     */
    function isExclamationComment([firstComment]: Token[]): boolean {
      if (firstComment.type !== 'Block')
        return false

      const lines = firstComment.value.split(LINEBREAK_MATCHER)

      return /^!\s*$/u.test(lines[0])
        && lines.slice(1, -1).every(line => /^\s* /u.test(line))
        && isWhiteSpaces(lines.at(-1)!)
    }

    /**
     * Processes a comment group that is currently in separate-line form, calculating the offset for each line.
     * @param commentGroup A group of comments containing multiple line comments.
     * @returns An array of the processed lines.
     */
    function processSeparateLineComments(commentGroup: Token[]): string[] {
      const allLinesHaveLeadingSpace = commentGroup
        .every(({ value: line }) => line.trim().length === 0 || line.startsWith(' '))

      return commentGroup.map(({ value }) => (allLinesHaveLeadingSpace
        ? value.replace(/^ /u, '')
        : value))
    }

    /**
     * Processes a comment group that is currently in starred-block form, calculating the offset for each line.
     * @param comment A single block comment token in starred-block form.
     * @returns An array of the processed lines.
     */
    function processStarredBlockComment(comment: Token): string[] {
      const lines = comment.value
        .split(LINEBREAK_MATCHER)
        .slice(1, -1)
        .map(line => line.replace(WHITE_SPACES_PATTERN, ''))
      const allLinesHaveLeadingSpace = lines.every((line) => {
        // Remove the prefix space and one `*`. eg. ` * foo` will be transformed to ` foo`
        const lineWithoutPrefix = line.replace(/\s*\*/u, '')

        return lineWithoutPrefix.trim().length === 0 || lineWithoutPrefix.startsWith(' ')
      })

      return lines.map(line => line.replace(allLinesHaveLeadingSpace ? /\s*\* ?/u : /\s*\*/u, ''))
    }

    /**
     * Processes a comment group that is currently in bare-block form, calculating the offset for each line.
     * @param comment A single block comment token in bare-block form.
     * @returns An array of the processed lines.
     */
    function processBareBlockComment(comment: Token): string[] {
      const lines = comment.value.split(LINEBREAK_MATCHER)
      const leadingWhitespace = `${getInitialOffset(comment)}   `
      let offset = ''

      const linesInfo: { lineOffset: string, lineContents: string }[] = []

      /*
       * Calculate the offset of the least indented line and use that as the basis for offsetting all the lines.
       * The first line should not be checked because it is inline with the opening block comment delimiter.
       */
      for (let [i, line] of lines.entries()) {
        if (isWhiteSpaces(line))
          line = ''

        const [, lineOffset, lineContents] = line.match(/^(\s*\*?\s*)(.*)/u)!

        linesInfo.push({ lineOffset, lineContents })

        if (!line.trim().length || i === 0)
          continue

        const offsetLen = leadingWhitespace.length - lineOffset.length

        if (offsetLen > 0 && offsetLen > offset.length)
          offset = leadingWhitespace.slice(-offsetLen)
      }

      const processed = linesInfo.map(({ lineOffset, lineContents }) => {
        if (lineOffset.length > leadingWhitespace.length)
          return `${lineOffset.slice(leadingWhitespace.length - (offset.length + lineOffset.length))}${lineContents}`

        if (lineOffset.length < leadingWhitespace.length)
          return `${lineOffset.slice(leadingWhitespace.length)}${lineContents}`

        return lineContents
      })

      // The space before a closing `*/` that follows text is padding, not content. A last line that holds only whitespace carries the closing delimiter's indentation and is kept.
      return processed.map((line, index) => (index === processed.length - 1 && line.trim().length > 0
        ? line.trimEnd()
        : line))
    }

    /**
     * Gets a list of comment lines in a group, formatting leading whitespace as necessary.
     * @param commentGroup A group of comments containing either multiple line comments or a single block comment.
     * @returns A list of comment lines.
     */
    function getCommentLines(commentGroup: Token[]): string[] {
      const [firstComment] = commentGroup

      if (firstComment.type === 'Line')
        return processSeparateLineComments(commentGroup)

      if (isStarredBlockComment(commentGroup))
        return processStarredBlockComment(firstComment)

      return processBareBlockComment(firstComment)
    }

    /**
     * Gets the initial offset (whitespace) from the beginning of a line to a given comment token.
     * @param comment The token to check.
     * @returns The offset from the beginning of a line to the token.
     */
    function getInitialOffset(comment: Token): string {
      return sourceCode.text.slice(comment.range[0] - comment.loc.start.column, comment.range[0])
    }

    /**
     * Converts a comment into starred-block form
     * @param firstComment The first comment of the group being converted
     * @param commentLinesList A list of lines to appear in the new starred-block comment
     * @returns A representation of the comment value in starred-block form, excluding start and end markers
     */
    function convertToStarredBlock(firstComment: Token, commentLinesList: string[]): string {
      const initialOffset = getInitialOffset(firstComment)

      return `/*\n${commentLinesList.map(line => `${initialOffset} *${line.trim().length > 0
        ? ` ${line}`
        : ''}`).join('\n')}\n${initialOffset} */`
    }

    /**
     * Converts a comment into separate-line form
     * @param firstComment The first comment of the group being converted
     * @param commentLinesList A list of lines to appear in the new starred-block comment
     * @returns A representation of the comment value in separate-line form
     */
    function convertToSeparateLines(firstComment: Token, commentLinesList: string[]): string {
      return commentLinesList.map(line => `//${line.trim().length > 0
        ? ` ${line}`
        : ''}`).join(`\n${getInitialOffset(firstComment)}`)
    }

    /**
     * Converts a comment into bare-block form
     * @param firstComment The first comment of the group being converted
     * @param commentLinesList A list of lines to appear in the new starred-block comment
     * @returns A representation of the comment value in bare-block form
     */
    function convertToBlock(firstComment: Token, commentLinesList: string[]): string {
      const continuationOffset = `${getInitialOffset(firstComment)}   `
      const lastIndex = commentLinesList.length - 1
      const [firstLine = '', ...restLines] = commentLinesList

      // A blank line carries no padding. The last line keeps its indentation even when blank, because the closing `*/` follows it on the same line.
      const body = [
        firstLine.trim().length > 0
          ? ` ${firstLine}`
          : '',
        ...restLines.map((line, index) => {
          if (line.trim().length > 0)
            return `${continuationOffset}${line}`

          return index + 1 === lastIndex
            ? continuationOffset
            : ''
        }),
      ].join('\n')

      return `/*${body} */`
    }

    /**
     * Each method checks a group of comments to see if it's valid according to the given option.
     * @param commentGroup A list of comments that appear together. This will either contain a single
     * block comment or multiple line comments.
     */
    const commentGroupCheckers = {
      'starred-block': function (commentGroup: Token[]) {
        const [firstComment] = commentGroup
        const commentLines = getCommentLines(commentGroup)

        if (commentLines.some(value => value.includes('*/')))
          return

        // convert separated lines comment to starred block comment
        if (commentGroup.length > 1) {
          context.report({
            loc: {
              start: firstComment.loc.start,
              end: commentGroup.at(-1)!.loc.end,
            },
            messageId: 'expectedBlock',
            fix(fixer) {
              const range: [number, number] = [firstComment.range[0], commentGroup.at(-1)!.range[1]]

              return commentLines.some(value => value.startsWith('/'))
                ? null
                : fixer.replaceTextRange(range, convertToStarredBlock(firstComment, commentLines))
            },
          })
        }
        else {
          const lines = firstComment.value.split(LINEBREAK_MATCHER)
          const expectedLeadingWhitespace = getInitialOffset(firstComment)
          const expectedLinePrefix = `${expectedLeadingWhitespace} *`

          if (!/^[*!]?\s*$/u.test(lines[0])) {
            const start = /^[*!]/.test(firstComment.value)
              ? firstComment.range[0] + 1
              : firstComment.range[0]
            const [, offset = ''] = lines[0].match(/^[*!]?(\s*)/u) || []

            context.report({
              loc: {
                start: firstComment.loc.start,
                end: { line: firstComment.loc.start.line, column: firstComment.loc.start.column + 2 },
              },
              messageId: 'startNewline',
              fix: fixer => fixer.insertTextAfterRange([start, start + 2], `\n${expectedLinePrefix}${offset.length === 0
                ? ' '
                : ''}`),
            })
          }

          if (!isWhiteSpaces(lines.at(-1)!)) {
            context.report({
              loc: {
                start: { line: firstComment.loc.end.line, column: firstComment.loc.end.column - 2 },
                end: firstComment.loc.end,
              },
              messageId: 'endNewline',
              fix(fixer) {
                // The space between the last text and `*/` is padding that would otherwise trail the new last line.
                const paddingStart = sourceCode.text.slice(0, firstComment.range[1] - 2).trimEnd().length

                return fixer.replaceTextRange([paddingStart, firstComment.range[1]], `\n${expectedLinePrefix}/`)
              },
            })
          }

          for (let lineNumber = firstComment.loc.start.line + 1; lineNumber <= firstComment.loc.end.line; lineNumber++) {
            const lineText = sourceCode.lines[lineNumber - 1]

            if (!lineText.startsWith(expectedLinePrefix)) {
              const errorType = isStarredCommentLine(lineText)
                ? 'alignment'
                : 'missingStar'

              context.report({
                loc: {
                  start: { line: lineNumber, column: 0 },
                  end: { line: lineNumber, column: lineText.length },
                },
                messageId: errorType,
                fix(fixer) {
                  const lineStartIndex = sourceCode.getIndexFromLoc({ line: lineNumber, column: 0 })

                  if (errorType === 'alignment') {
                    const [, commentTextPrefix = ''] = lineText.match(/^(\s*\*)/u) || []
                    const commentTextStartIndex = lineStartIndex + commentTextPrefix.length

                    return fixer.replaceTextRange([lineStartIndex, commentTextStartIndex], expectedLinePrefix)
                  }
                  else {
                    const [, commentTextPrefix = ''] = lineText.match(/^(\s*)/u) || []
                    const commentTextStartIndex = lineStartIndex + commentTextPrefix.length
                    let offset

                    for (const [idx, line] of lines.entries()) {
                      if (isWhiteSpaces(line))
                        continue

                      const lineTextToAlignWith = sourceCode.lines[firstComment.loc.start.line - 1 + idx]
                      const [, prefix = '', initialOffset = ''] = lineTextToAlignWith.match(/^(\s*(?:\/?\*)?(\s*))/u) || []

                      offset = `${commentTextPrefix.slice(prefix.length)}${initialOffset}`

                      if (!isWhiteSpaces(lineText) && !/^\s*\/?\*\s/u.test(lineTextToAlignWith))
                        offset = ` ${offset}`

                      break
                    }

                    return fixer.replaceTextRange([lineStartIndex, commentTextStartIndex], isWhiteSpaces(lineText)
                      ? expectedLinePrefix
                      : `${expectedLinePrefix}${offset}`)
                  }
                },
              })
            }
          }
        }
      },
      'separate-lines': function (commentGroup: Token[]) {
        const [firstComment] = commentGroup

        const isJSDoc = isJSDocComment(commentGroup)
        const isExclamation = isExclamationComment(commentGroup)

        if (firstComment.type !== 'Block' || (!checkJSDoc && isJSDoc) || (!checkExclamation && isExclamation))
          return

        let commentLines = getCommentLines(commentGroup)

        if (isJSDoc || isExclamation)
          commentLines = commentLines.slice(1, commentLines.length - 1)

        const tokenAfter = sourceCode.getTokenAfter(firstComment, { includeComments: true })

        if (tokenAfter && isTokenOnSameLine(firstComment, tokenAfter))
          return

        context.report({
          loc: {
            start: firstComment.loc.start,
            end: { line: firstComment.loc.start.line, column: firstComment.loc.start.column + 2 },
          },
          messageId: 'expectedLines',
          fix(fixer) {
            return fixer.replaceText(firstComment, convertToSeparateLines(firstComment, commentLines))
          },
        })
      },
      'bare-block': function (commentGroup: Token[]) {
        if (isJSDocComment(commentGroup) || isExclamationComment(commentGroup))
          return

        const [firstComment] = commentGroup
        const commentLines = getCommentLines(commentGroup)

        // Disallows consecutive line comments in favor of using a block comment.
        if (firstComment.type === 'Line' && commentLines.length > 1
          && !commentLines.some(value => value.includes('*/'))) {
          context.report({
            loc: {
              start: firstComment.loc.start,
              end: commentGroup.at(-1)!.loc.end,
            },
            messageId: 'expectedBlock',
            fix(fixer) {
              return fixer.replaceTextRange(
                [firstComment.range[0], commentGroup.at(-1)!.range[1]],
                convertToBlock(firstComment, commentLines),
              )
            },
          })
        }

        // Prohibits block comments from having a * at the beginning of each line.
        if (isStarredBlockComment(commentGroup)) {
          context.report({
            loc: {
              start: firstComment.loc.start,
              end: { line: firstComment.loc.start.line, column: firstComment.loc.start.column + 2 },
            },
            messageId: 'expectedBareBlock',
            fix(fixer) {
              return fixer.replaceText(firstComment, convertToBlock(firstComment, commentLines))
            },
          })
        }
      },
    }

    // ----------------------------------------------------------------------
    // Public
    // ----------------------------------------------------------------------

    return {
      Program() {
        const commentGroups: Tree.Comment[][] = []
        let prevStandalone: Tree.Comment | null = null

        for (let i = 0; i < comments.length; i++) {
          const comment = comments[i]
          if (isHashbangComment(comment) || isDirectiveComment(comment))
            continue

          const tokenBefore = tokenIndex.getTokenBeforeWithComments(comment)
          if (tokenBefore && tokenBefore.loc.end.line >= comment.loc.start.line)
            continue

          if (
            comment.type === 'Line'
            && prevStandalone !== null
            && prevStandalone.type === 'Line'
            && tokenBefore === prevStandalone
            && tokenBefore.loc.end.line === comment.loc.start.line - 1
          ) {
            commentGroups[commentGroups.length - 1].push(comment)
          }
          else {
            commentGroups.push([comment])
          }
          prevStandalone = comment
        }

        const check = commentGroupCheckers[style!]
        for (let i = 0; i < commentGroups.length; i++) {
          const commentGroup = commentGroups[i]
          if (commentGroup.length === 1 && isSingleLine(commentGroup[0]))
            continue

          check(commentGroup)
        }
      },
    }
  },
})
