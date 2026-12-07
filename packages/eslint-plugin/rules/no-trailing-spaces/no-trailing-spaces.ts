/**
 * @fileoverview Disallow trailing spaces at the end of lines.
 * @author Nodeca Team <https://github.com/nodeca>
 */
import type { ASTNode, SourceCode, TextSourceCodeBase, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { createGlobalLinebreakMatcher } from '#utils/ast'
import { createRule } from '#utils/create-rule'

const SKIP_BLANK_RE = /^[ \t\u00A0\u2000-\u200B\u3000]*$/u

const NONBLANK_RE = /[ \t\u00A0\u2000-\u200B\u3000]+$/u

export default createRule<RuleOptions, MessageIds>({
  name: 'no-trailing-spaces',
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallow trailing whitespace at the end of lines',
    },
    fixable: 'whitespace',
    schema: [
      {
        type: 'object',
        properties: {
          skipBlankLines: {
            type: 'boolean',
          },
          ignoreComments: {
            type: 'boolean',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      { skipBlankLines: false, ignoreComments: false },
    ],
    messages: {
      trailingSpace: 'Trailing spaces not allowed.',
    },
  },
  create(context, [options]) {
    const sourceCode = context.sourceCode as TextSourceCodeBase | SourceCode

    const {
      skipBlankLines,
      ignoreComments,
    } = options!

    function report(node: ASTNode, location: Tree.Position | Tree.SourceLocation, fixRange: Readonly<Tree.Range>) {
      context.report({
        node,
        loc: location,
        messageId: 'trailingSpace',
        fix(fixer) {
          return fixer.removeRange(fixRange)
        },
      })
    }

    function getCommentLineNumbers(comments: Tree.Comment[]) {
      const lines = new Set<number>()

      for (let c = 0; c < comments.length; c++) {
        const comment = comments[c]
        const endLine = comment.type === 'Block'
          ? comment.loc.end.line - 1
          : comment.loc.end.line

        for (let i = comment.loc.start.line; i <= endLine; i++)
          lines.add(i)
      }

      return lines
    }

    return {
      [context.sourceCode.ast.type || 'Program']: function checkTrailingSpaces(node) {
        const lines = sourceCode.lines
        const ii = lines.length

        // Fast pass: scan lines by last charCode first; only compute linebreaks/comments if a line actually has trailing whitespace
        let firstMatchLine = -1
        for (let i = 0; i < ii; i++) {
          const line = lines[i]
          const len = line.length
          if (len === 0)
            continue
          const lastCh = line.charCodeAt(len - 1)
          if (lastCh === 32 || lastCh === 9 || lastCh === 0xA0 || (lastCh >= 0x2000 && lastCh <= 0x200B) || lastCh === 0x3000) {
            firstMatchLine = i
            break
          }
        }

        if (firstMatchLine === -1)
          return

        const linebreaks = sourceCode.getText().match(createGlobalLinebreakMatcher())
        const commentLineNumbers = ignoreComments && 'getAllComments' in sourceCode
          ? getCommentLineNumbers(sourceCode.getAllComments())
          : null

        let totalLength = 0
        for (let i = 0; i < firstMatchLine; i++) {
          const linebreakLength = linebreaks && linebreaks[i]
            ? linebreaks[i].length
            : 1
          totalLength += lines[i].length + linebreakLength
        }

        for (let i = firstMatchLine; i < ii; i++) {
          const line = lines[i]
          const len = line.length
          const linebreakLength = linebreaks && linebreaks[i]
            ? linebreaks[i].length
            : 1
          const lineLength = len + linebreakLength

          if (len > 0) {
            const lastCh = line.charCodeAt(len - 1)
            if (lastCh === 32 || lastCh === 9 || lastCh === 0xA0 || (lastCh >= 0x2000 && lastCh <= 0x200B) || lastCh === 0x3000) {
              const matches = NONBLANK_RE.exec(line)
              if (matches) {
                const lineNumber = i + 1
                const location = {
                  start: {
                    line: lineNumber,
                    column: matches.index,
                  },
                  end: {
                    line: lineNumber,
                    column: len,
                  },
                }

                const rangeStart = totalLength + location.start.column
                const rangeEnd = totalLength + location.end.column
                const containingNode = 'getNodeByRangeIndex' in sourceCode
                  ? sourceCode.getNodeByRangeIndex(rangeStart)
                  : null

                if (
                  !(containingNode && containingNode.type === 'TemplateElement'
                    && rangeStart > containingNode.parent.range[0]
                    && rangeEnd < containingNode.parent.range[1])
                  && !(skipBlankLines && SKIP_BLANK_RE.test(line))
                  && (!commentLineNumbers || !commentLineNumbers.has(lineNumber))
                ) {
                  report(node, location, [rangeStart, rangeEnd])
                }
              }
            }
          }

          totalLength += lineLength
        }
      },
    }
  },
})
