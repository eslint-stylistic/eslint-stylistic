import type { Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { isDOMComponent } from '#utils/ast/jsx'
import { createRule } from '#utils/create-rule'

// https://html.spec.whatwg.org/multipage/syntax.html#void-elements
const voidElements = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
])

export default createRule<RuleOptions, MessageIds>({
  name: 'jsx-self-closing-comp',
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallow extra closing tags for components without children',
    },
    fixable: 'code',
    schema: [
      {
        type: 'object',
        properties: {
          component: {
            type: 'boolean',
          },
          html: {
            anyOf: [
              { type: 'boolean' },
              {
                type: 'string',
                enum: ['voidElements'],
              },
            ],
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      { component: true, html: true },
    ],
    messages: {
      notSelfClosing: 'Empty components are self-closing',
      missingClosingTag: 'Non-void elements must have a closing tag',
    },
  },
  create(context, [configuration]) {
    const {
      component,
      html,
    } = configuration!
    const { sourceCode } = context
    const isVoidElementsMode = html === 'voidElements'

    function isDOM(node: Tree.JSXOpeningElement) {
      // Only simple tag names can be HTML elements. JSX `this` refers to the current receiver.
      if (isVoidElementsMode)
        return node.name.type === 'JSXIdentifier' && node.name.name !== 'this' && isDOMComponent(node)

      return isDOMComponent(node)
    }

    function isComponent(node: Tree.JSXOpeningElement) {
      return (
        node.name
        && (node.name.type === 'JSXIdentifier' || node.name.type === 'JSXMemberExpression')
        && !isDOM(node)
      )
    }

    function childrenIsEmpty(node: Tree.JSXOpeningElement) {
      return (<Tree.JSXElement>node.parent).children.length === 0
    }

    function childrenIsMultilineSpaces(node: Tree.JSXOpeningElement) {
      const childrens = (<Tree.JSXElement>node.parent).children

      return (
        childrens.length === 1
        && childrens[0].type === 'JSXText'
        && childrens[0].value.includes('\n')
        && (isVoidElementsMode
          ? /^[\t\n\r ]*$/.test(sourceCode.getText(childrens[0]))
          : childrens[0].value.replace(/(?!\xA0)\s/g, '') === '')
      )
    }

    function isShouldBeSelfClosed(node: Tree.JSXOpeningElement): node is Tree.JSXOpeningElement {
      return ((!!component && isComponent(node)) || (!!html && isDOM(node)))
        && !node.selfClosing
        && (childrenIsEmpty(node) || childrenIsMultilineSpaces(node))
    }

    return {
      JSXOpeningElement(node) {
        if (isVoidElementsMode && node.name.type === 'JSXIdentifier' && isDOM(node) && !voidElements.has(node.name.name)) {
          if (!node.selfClosing)
            return

          const tag = node.name.name
          context.report({
            messageId: 'missingClosingTag',
            node,
            fix(fixer) {
              const [slash, bracket] = sourceCode.getLastTokens(node, 2)
              const before = sourceCode.getTokenBefore(slash, { includeComments: true })!
              const after = sourceCode.getTokenAfter(slash, { includeComments: true })!
              const { line, column } = slash.loc.start
              let start = before.loc.end.line === line
                ? before.range[1]
                : slash.range[0]
              let end = after.range[0] === bracket.range[0]
                ? bracket.range[0]
                : slash.range[1]

              // Remove leftover indentation only when the slash ends its line.
              if (after.loc.start.line !== line) {
                const lineStart = slash.range[0] - column
                if (before.loc.end.line !== line)
                  start = lineStart
                end = lineStart + sourceCode.lines[line - 1].length
              }
              return [
                fixer.removeRange([start, end]),
                fixer.insertTextAfter(node, `</${tag}>`),
              ]
            },
          })
          return
        }

        if (!isShouldBeSelfClosed(node))
          return

        context.report({
          messageId: 'notSelfClosing',
          node,
          fix(fixer) {
            const closing = (<Tree.JSXElement>node.parent).closingElement!
            if (isVoidElementsMode && sourceCode.getCommentsInside(closing).length > 0)
              return null

            // Represents the last character of the JSXOpeningElement, the '>' character
            const openingElementEnding = node.range[1] - 1
            // Represents the last character of the JSXClosingElement, the '>' character
            const closingElementEnding = closing.range[1]

            // Replace />.*<\/.*>/ with '/>'
            const range: [number, number] = [openingElementEnding, closingElementEnding]
            return fixer.replaceTextRange(range, ' />')
          },
        })
      },
    }
  },
})
