/**
 * @fileoverview Disallow mixed spaces and tabs for indentation
 * @author Jary Niebur
 */

import type { MessageIds, RuleOptions } from './types'
import { createRule } from '#utils/create-rule'

const DEFAULT_RE = /^(?=( +|\t+))\1(?:\t| )/u
// eslint-disable-next-line regexp/no-empty-lookarounds-assertion
const SMART_TABS_RE = /^(?=(\t*))\1(?=( +))\2\t/u

export default createRule<RuleOptions, MessageIds>({
  name: 'no-mixed-spaces-and-tabs',
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallow mixed spaces and tabs for indentation',
    },
    schema: [
      {
        oneOf: [
          {
            type: 'string',
            enum: ['smart-tabs'],
          },
        ],
      },
    ],
    // eslint-disable-next-line eslint-plugin/require-meta-default-options
    defaultOptions: [],
    messages: {
      mixedSpacesAndTabs: 'Mixed spaces and tabs.',
    },
  },
  create(context, [style]) {
    const sourceCode = context.sourceCode
    // Fast path: if the file contains no tab characters, mixed spaces and tabs cannot exist
    if (!sourceCode.text.includes('\t'))
      return {}

    const regex = style === 'smart-tabs'
      ? SMART_TABS_RE
      : DEFAULT_RE

    return {
      'Program:exit': function (node) {
        const lines = sourceCode.lines
        let ignoredCommentLines: Set<number> | null = null

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i]
          if (line.length < 2)
            continue
          const firstCh = line.charCodeAt(0)
          if (firstCh !== 32 && firstCh !== 9)
            continue

          const match = regex.exec(line)
          if (match) {
            if (ignoredCommentLines === null) {
              ignoredCommentLines = new Set<number>()
              const comments = sourceCode.getAllComments()
              for (let c = 0; c < comments.length; c++) {
                const comment = comments[c]
                for (let ln = comment.loc.start.line + 1; ln <= comment.loc.end.line; ln++)
                  ignoredCommentLines.add(ln)
              }
            }

            const lineNumber = i + 1
            if (!ignoredCommentLines.has(lineNumber)) {
              const loc = {
                start: {
                  line: lineNumber,
                  column: match[0].length - 2,
                },
                end: {
                  line: lineNumber,
                  column: match[0].length,
                },
              }
              const containingNode = sourceCode.getNodeByRangeIndex(sourceCode.getIndexFromLoc(loc.start))

              if (!(containingNode && (containingNode.type === 'Literal' || containingNode.type === 'TemplateElement'))) {
                context.report({
                  node,
                  loc,
                  messageId: 'mixedSpacesAndTabs',
                })
              }
            }
          }
        }
      },
    }
  },
})
