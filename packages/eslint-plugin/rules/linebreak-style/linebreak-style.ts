/**
 * @fileoverview Rule to enforce a single linebreak style.
 * @author Erik Mueller
 */

import type * as core from '@eslint/core'
import type { MessageIds, RuleOptions } from './types'
import { createRule } from '#utils/create-rule'
import { hasLinesAndGetLocFromIndex, isTextSourceCode } from '#utils/eslint-core'

export default createRule<RuleOptions, MessageIds>({
  name: 'linebreak-style',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce consistent linebreak style',
    },
    fixable: 'whitespace',
    schema: [
      {
        type: 'string',
        enum: ['unix', 'windows'],
      },
    ],
    defaultOptions: ['unix'],
    messages: {
      expectedLF: 'Expected linebreaks to be \'LF\' but found \'CRLF\'.',
      expectedCRLF: 'Expected linebreaks to be \'CRLF\' but found \'LF\'.',
    },
  },
  create(context, [linebreakStyle]) {
    // Language-agnostic SourceCode access
    const sourceCode = context.sourceCode as unknown as core.SourceCode

    if (!isTextSourceCode(sourceCode) || !hasLinesAndGetLocFromIndex(sourceCode))
      return {}

    const source = sourceCode.text
    const lines = sourceCode.lines
    const lineCount = lines.length - 1
    if (lineCount <= 0)
      return {}

    const expectedLF = linebreakStyle === 'unix'
    // Ultra-fast path for Unix LF files (most files in POSIX/CI environments)
    if (expectedLF && !source.includes('\r') && !source.includes('\u2028') && !source.includes('\u2029'))
      return {}

    const expectedLFChars = expectedLF ? '\n' : '\r\n'
    const sourceLen = source.length
    let currentIndex = 0

    for (let i = 0; i < lineCount; i++) {
      const startIndex = currentIndex + lines[i].length
      const ch = source.charCodeAt(startIndex)

      // Fast path when linebreak matches expected style without calling getLocFromIndex
      if (expectedLF) {
        if (ch === 10) {
          currentIndex = startIndex + 1
          continue
        }
      }
      else {
        if (ch === 13 && source.charCodeAt(startIndex + 1) === 10) {
          currentIndex = startIndex + 2
          continue
        }
      }

      const startLoc = sourceCode.getLocFromIndex(startIndex)
      let endIndex = startIndex + 1
      let endLoc = sourceCode.getLocFromIndex(endIndex)
      while (endLoc.line === startLoc.line && endIndex < sourceLen) {
        endIndex++
        endLoc = sourceCode.getLocFromIndex(endIndex)
      }

      const linebreakChars = source.slice(startIndex, endIndex)
      if (linebreakChars !== expectedLFChars) {
        context.report({
          loc: {
            start: startLoc,
            end: endLoc,
          },
          messageId: expectedLF ? 'expectedLF' : 'expectedCRLF',
          fix: fixer => fixer.replaceTextRange([startIndex, endIndex], expectedLFChars),
        })
      }

      currentIndex = endIndex
    }

    return {}
  },
})
