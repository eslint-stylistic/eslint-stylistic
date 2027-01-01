/**
 * @fileoverview Disallows multiple blank lines.
 * implementation adapted from the no-trailing-spaces rule.
 * @author Greg Cochard
 */

import type { ASTNode, RuleListener, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { createRule } from '#utils/create-rule'

function isRequire(node: ASTNode | null): boolean {
  while (node) {
    switch (node.type) {
      case 'CallExpression':
        if (node.callee.type === 'Identifier')
          return node.callee.name === 'require'
        node = node.callee
        break
      case 'MemberExpression':
        node = node.object
        break
      case 'ChainExpression':
      case 'TSAsExpression':
      case 'TSTypeAssertion':
      case 'TSNonNullExpression':
      case 'TSSatisfiesExpression':
      case 'TSInstantiationExpression':
        node = node.expression
        break
      default:
        return false
    }
  }
  return false
}

function isImportStatement(node: Tree.Statement): boolean {
  if (
    node.type === 'ExportNamedDeclaration'
    && (node.declaration?.type === 'TSImportEqualsDeclaration' || node.declaration?.type === 'VariableDeclaration')
  ) {
    node = node.declaration
  }

  return node.type === 'ImportDeclaration'
    || (node.type === 'TSImportEqualsDeclaration' && node.moduleReference.type === 'TSExternalModuleReference')
    || (node.type === 'ExpressionStatement' && isRequire(node.expression))
    || (node.type === 'VariableDeclaration' && node.declarations.some(declaration => isRequire(declaration.init)))
}

function isLineNonEmpty(line: string): boolean {
  const len = line.length
  if (len === 0)
    return false
  // Fast path: check last char first (most code lines end with visible ASCII)
  const lastCh = line.charCodeAt(len - 1)
  if (lastCh > 32 && lastCh < 0xA0)
    return true
  return line.trim().length > 0
}

export default createRule<RuleOptions, MessageIds>({
  name: 'no-multiple-empty-lines',
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallow multiple empty lines',
    },
    fixable: 'whitespace',
    schema: [
      {
        type: 'object',
        properties: {
          max: {
            type: 'integer',
            minimum: 0,
          },
          maxEOF: {
            type: 'integer',
            minimum: 0,
          },
          maxBOF: {
            type: 'integer',
            minimum: 0,
          },
          maxAfterImports: {
            type: 'integer',
            minimum: 0,
          },
        },
        required: ['max'],
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      { max: 2 },
    ],
    messages: {
      blankBeginningOfFile: 'Too many blank lines at the beginning of file. Max of {{max}} allowed.',
      blankEndOfFile: 'Too many blank lines at the end of file. Max of {{max}} allowed.',
      consecutiveBlank: 'More than {{max}} blank {{pluralizedLines}} not allowed.',
    },
  },
  create(context, [options]) {
    const {
      max,
      maxEOF = max,
      maxBOF = max,
      maxAfterImports = max,
    } = options!

    const sourceCode = context.sourceCode
    const rawLines = sourceCode.lines
    // Swallow the final newline, as some editors add it automatically and we don't want it to cause an issue
    const lineCount = rawLines[rawLines.length - 1] === ''
      ? rawLines.length - 1
      : rawLines.length
    const hasBackticks = sourceCode.text.includes('`')
    const templateLiteralLines = hasBackticks
      ? new Set<number>()
      : null

    function reportRange(node: Tree.Program, lastLineNumber: number, lineNumber: number, maxAllowed: number, messageId: MessageIds) {
      context.report({
        node,
        loc: {
          start: { line: lastLineNumber + maxAllowed + 1, column: 0 },
          end: { line: lineNumber, column: 0 },
        },
        messageId,
        data: {
          max: maxAllowed,
          pluralizedLines: maxAllowed === 1
            ? 'line'
            : 'lines',
        },
        fix(fixer) {
          const rangeStart = sourceCode.getIndexFromLoc({ line: lastLineNumber + 1, column: 0 })
          const lineNumberAfterRemovedLines = lineNumber - maxAllowed
          const rangeEnd = lineNumberAfterRemovedLines <= lineCount
            ? sourceCode.getIndexFromLoc({ line: lineNumberAfterRemovedLines, column: 0 })
            : sourceCode.text.length

          return fixer.removeRange([rangeStart, rangeEnd])
        },
      })
    }

    const listeners: RuleListener = {
      'Program:exit': function (node) {
        const hasTemplateLines = templateLiteralLines !== null && templateLiteralLines.size > 0
        const lastImport = maxAfterImports === max
          ? undefined
          : node.body.findLast(isImportStatement)
        // A statement after the import on the same line ends the import section.
        const lastImportLine = lastImport && sourceCode.getTokenAfter(lastImport)?.loc.start.line !== lastImport.loc.end.line
          ? lastImport.loc.end.line
          : undefined
        let lastLineNumber = 0

        for (let i = 0; i < lineCount; i++) {
          const lineNumber = i + 1
          if (isLineNonEmpty(rawLines[i]) || (hasTemplateLines && templateLiteralLines!.has(lineNumber))) {
            const maxAllowed = lastLineNumber === 0
              ? maxBOF
              : lastLineNumber === lastImportLine
                ? maxAfterImports
                : max
            if (lineNumber - lastLineNumber - 1 > maxAllowed) {
              reportRange(node, lastLineNumber, lineNumber, maxAllowed, lastLineNumber === 0
                ? 'blankBeginningOfFile'
                : 'consecutiveBlank')
            }

            lastLineNumber = lineNumber
          }
        }

        // Check trailing empty lines at EOF
        const eofLineNumber = lineCount + 1
        const maxAllowed = lastLineNumber === 0
          ? maxBOF
          : maxEOF
        if (eofLineNumber - lastLineNumber - 1 > maxAllowed) {
          reportRange(node, lastLineNumber, eofLineNumber, maxAllowed, lastLineNumber === 0
            ? 'blankBeginningOfFile'
            : 'blankEndOfFile')
        }
      },
    }

    if (hasBackticks) {
      listeners.TemplateLiteral = (node) => {
        const quasis = node.quasis
        for (let q = 0; q < quasis.length; q++) {
          const literalPart = quasis[q]
          for (let ignoredLine = literalPart.loc.start.line; ignoredLine < literalPart.loc.end.line; ignoredLine++)
            templateLiteralLines!.add(ignoredLine)
        }
      }
    }

    return listeners
  },
})
