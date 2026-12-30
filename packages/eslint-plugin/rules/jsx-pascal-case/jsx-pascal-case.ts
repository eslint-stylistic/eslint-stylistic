import type picomatchType from 'picomatch'
import type { MessageIds, RuleOptions } from './types'
import { createRequire } from 'node:module'
import { getElementType, isDOMComponent } from '#utils/ast/jsx'
import { createRule } from '#utils/create-rule'

let _picomatch: typeof picomatchType | undefined
function getPicomatch(): typeof picomatchType {
  if (!_picomatch) {
    const req = createRequire(import.meta.url)
    _picomatch = req('picomatch') as typeof picomatchType
  }
  return _picomatch
}

function testDigit(char: string) {
  const charCode = char.charCodeAt(0)
  return charCode >= 48 && charCode <= 57
}

function testUpperCase(char: string) {
  const upperCase = char.toUpperCase()
  return char === upperCase && upperCase !== char.toLowerCase()
}

function testLowerCase(char: string) {
  const lowerCase = char.toLowerCase()
  return char === lowerCase && lowerCase !== char.toUpperCase()
}

function testPascalCase(name: string) {
  if (!testUpperCase(name.charAt(0)))
    return false

  const anyNonAlphaNumeric = Array.prototype.some.call(
    name.slice(1),
    char => char.toLowerCase() === char.toUpperCase() && !testDigit(char),
  )
  if (anyNonAlphaNumeric)
    return false

  return Array.prototype.some.call(
    name.slice(1),
    char => testLowerCase(char) || testDigit(char),
  )
}

function testAllCaps(name: string) {
  const firstChar = name.charAt(0)
  if (!(testUpperCase(firstChar) || testDigit(firstChar)))
    return false

  for (let i = 1; i < name.length - 1; i += 1) {
    const char = name.charAt(i)
    if (!(testUpperCase(char) || testDigit(char) || char === '_'))
      return false
  }
  const lastChar = name.charAt(name.length - 1)
  if (!(testUpperCase(lastChar) || testDigit(lastChar)))
    return false

  return true
}

export default createRule<RuleOptions, MessageIds>({
  name: 'jsx-pascal-case',
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Enforce PascalCase for user-defined JSX components',
    },
    languages: ['js/js'],
    schema: [
      {
        type: 'object',
        properties: {
          allowAllCaps: {
            type: 'boolean',
          },
          allowLeadingUnderscore: {
            type: 'boolean',
          },
          allowNamespace: {
            type: 'boolean',
          },
          ignore: {
            items: {
              type: 'string',
            },
            type: 'array',
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      { allowAllCaps: false, allowLeadingUnderscore: false, allowNamespace: false },
    ],
    messages: {
      usePascalCase: 'Imported JSX component {{name}} must be in PascalCase',
      usePascalOrSnakeCase: 'Imported JSX component {{name}} must be in PascalCase or SCREAMING_SNAKE_CASE',
    },
  },
  create(context, [configuration]) {
    const {
      allowAllCaps,
      allowLeadingUnderscore,
      allowNamespace,
      ignore = [],
    } = configuration!

    // pre-compile ignore glob patterns, avoid re-compiling on each JSXOpeningElement
    const isMatchIgnore = ignore.length > 0
      ? getPicomatch()(ignore, { noglobstar: true })
      : null

    function ignoreCheck(name: string) {
      return isMatchIgnore !== null && (isMatchIgnore(name) || ignore.includes(name))
    }

    return {
      JSXOpeningElement(node) {
        const isCompatTag = isDOMComponent(node)
        if (isCompatTag)
          return

        const name = getElementType(node)
        let checkNames = [name]
        let index = 0

        if (name.includes(':'))
          checkNames = name.split(':')
        else if (name.includes('.'))
          checkNames = name.split('.')

        do {
          const splitName = checkNames[index]
          if (splitName.length === 1)
            return

          const isIgnored = ignoreCheck(splitName)

          const checkName = allowLeadingUnderscore && splitName.startsWith('_')
            ? splitName.slice(1)
            : splitName
          const isPascalCase = testPascalCase(checkName)
          const isAllowedAllCaps = allowAllCaps && testAllCaps(checkName)

          if (!isPascalCase && !isAllowedAllCaps && !isIgnored) {
            const messageId = allowAllCaps ? 'usePascalOrSnakeCase' : 'usePascalCase'
            context.report({
              messageId,
              node,
              data: {
                name: splitName,
              },
            })
            break
          }
          index += 1

          /**
           * When allowNamespace is true, <Styled.HELLO /> should be valid since we will be checking the first part of the name
           * only. So we will run the loop once and then break out of it.
           * The do-while loop plus is the simplest way to do this.
           */
          // eslint-disable-next-line no-unmodified-loop-condition
        } while (index < checkNames.length && !allowNamespace)
      },
    }
  },
})
