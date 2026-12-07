/**
 * @fileoverview Rule to check for tabs inside a file
 * @author Gyandeep Singh
 */

import type { MessageIds, RuleOptions } from './types'
import { createRule } from '#utils/create-rule'

const tabRegex = /\t+/gu
const anyNonWhitespaceRegex = /\S/u

export default createRule<RuleOptions, MessageIds>({
  name: 'no-tabs',
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallow all tabs',
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowIndentationTabs: {
            type: 'boolean',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      { allowIndentationTabs: false },
    ],
    messages: {
      unexpectedTab: 'Unexpected tab character.',
    },
  },
  create(context, [options]) {
    const sourceCode = context.sourceCode
    if (!sourceCode.text.includes('\t'))
      return {}

    const {
      allowIndentationTabs,
    } = options!

    return {
      Program(node) {
        const lines = sourceCode.getLines()
        for (let index = 0; index < lines.length; index++) {
          const line = lines[index]
          if (!line.includes('\t'))
            continue

          tabRegex.lastIndex = 0
          let match

          while ((match = tabRegex.exec(line)) !== null) {
            if (allowIndentationTabs && !anyNonWhitespaceRegex.test(line.slice(0, match.index)))
              continue

            context.report({
              node,
              loc: {
                start: {
                  line: index + 1,
                  column: match.index,
                },
                end: {
                  line: index + 1,
                  column: match.index + match[0].length,
                },
              },
              messageId: 'unexpectedTab',
            })
          }
        }
      },
    }
  },
})
