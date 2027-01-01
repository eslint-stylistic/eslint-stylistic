import type { ReportDescriptor, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { isSingleLine, isTokenOnSameLine } from '#utils/ast'
import { getPropName } from '#utils/ast/jsx'
import { createRule } from '#utils/create-rule'

export default createRule<RuleOptions, MessageIds>({
  name: 'jsx-max-props-per-line',
  meta: {
    type: 'layout',
    docs: {
      description: 'Enforce maximum of props on a single line in JSX',
    },
    languages: ['js/js'],
    fixable: 'code',
    schema: [
      {
        anyOf: [
          {
            type: 'object',
            properties: {
              maximum: {
                type: 'object',
                properties: {
                  single: {
                    type: 'integer',
                    minimum: 1,
                  },
                  multi: {
                    type: 'integer',
                    minimum: 1,
                  },
                },
                additionalProperties: false,
              },
            },
            additionalProperties: false,
          },
          {
            type: 'object',
            properties: {
              maximum: {
                type: 'number',
                minimum: 1,
              },
              when: {
                type: 'string',
                enum: ['always', 'multiline'],
              },
            },
            additionalProperties: false,
          },
        ],
      },
    ],
    defaultOptions: [
      { maximum: 1 },
    ],
    messages: {
      newLine: 'Prop `{{prop}}` must be placed on a new line',
    },
  },
  create(context, [configuration]) {
    const sourceCode = context.sourceCode
    const {
      maximum,
    } = configuration!

    type InferSchemaByKey<K extends string> = Extract<RuleOptions[0], Record<K, any> | Partial<Record<K, any>>>

    const {
      single = Infinity,
      multi = Infinity,
    } = typeof maximum === 'number'
      ? {
          single: (configuration as InferSchemaByKey<'when'>).when === 'multiline'
            ? Infinity
            : maximum,
          multi: maximum,
        }
      : maximum!

    function generateFixFunction(line: (Tree.JSXAttribute | Tree.JSXSpreadAttribute)[], max: number): ReportDescriptor<MessageIds>['fix'] {
      const front = line[0].range[0]
      const back = line[line.length - 1].range[1]
      let code = sourceCode.getText(line[0])

      for (let i = 1; i < line.length; i++) {
        // Comments between two props stay after the first one
        const between = sourceCode.text.slice(line[i - 1].range[1], line[i].range[0]).trimEnd()
        const separator = i % max
          ? ' '
          : '\n'
        code += between + separator + sourceCode.getText(line[i])
      }

      return function fix(fixer) {
        return fixer.replaceTextRange([front, back], code)
      }
    }

    return {
      JSXOpeningElement(node) {
        if (!node.attributes.length)
          return

        const isSingleLineTag = isSingleLine(node)

        if ((isSingleLineTag ? single : multi) === Infinity)
          return

        const firstProp = node.attributes[0]
        const linePartitionedProps = [
          [firstProp],
        ]

        node.attributes.reduce((last, decl) => {
          if (isTokenOnSameLine(last, decl))
            linePartitionedProps[linePartitionedProps.length - 1].push(decl)
          else
            linePartitionedProps.push([decl])

          return decl
        })

        linePartitionedProps.forEach((propsInLine) => {
          const maxPropsCountPerLine = isSingleLineTag && propsInLine[0].loc.start.line === node.loc.start.line
            ? single
            : multi

          if (propsInLine.length > maxPropsCountPerLine) {
            const name = getPropName(sourceCode, propsInLine[maxPropsCountPerLine])

            context.report({
              messageId: 'newLine',
              node: propsInLine[maxPropsCountPerLine],
              data: {
                prop: name,
              },
              fix: generateFixFunction(propsInLine, maxPropsCountPerLine),
            })
          }
        })
      },
    }
  },
})
