import type { ASTNode, RuleListener, Tree } from '#types'
import type { MessageIds, RuleOptions } from './types'
import { ES3_KEYWORDS_SET, getEspree, isNumericLiteral, isStringLiteral } from '#utils/ast'
import { createRule } from '#utils/create-rule'

const SIMPLE_ASCII_IDENT_RE = /^[a-z_$][\w$]*$/i
const SIMPLE_UINT_RE = /^(?:0|[1-9]\d*)$/
// None of these characters can appear in a redundant Identifier, Keyword, Null, Boolean, or canonical Numeric key.
// `+` and `-` are excluded so canonical exponent keys such as `1e-7` and `1e+21` reach the tokenizer.
const NON_REDUNDANT_CHAR_RE = /[\s/:@!?,;*()[\]{}#%^&=<>|~`'"]/

// Result codes:
// 0 = not redundant, not keyword
// 1 = redundant identifier/keyword/null/boolean, not ES3 keyword
// 2 = redundant identifier/keyword, IS ES3 keyword
// 3 = redundant canonical numeric literal (redundant only if !skipNumberLiterals)
const keyClassificationCache = new Map<string, number>()

function classifyKey(rawKey: string): number {
  if (rawKey.length === 0)
    return 0

  if (SIMPLE_ASCII_IDENT_RE.test(rawKey)) {
    return ES3_KEYWORDS_SET.has(rawKey)
      ? 2
      : 1
  }

  if (SIMPLE_UINT_RE.test(rawKey)) {
    return String(+rawKey) === rawKey
      ? 3
      : 0
  }

  if (NON_REDUNDANT_CHAR_RE.test(rawKey))
    return 0

  const cached = keyClassificationCache.get(rawKey)
  if (cached !== undefined)
    return cached

  let code = 0
  try {
    const tokens = getEspree().tokenize(rawKey)
    if (tokens.length === 1 && tokens[0].start === 0 && tokens[0].end === rawKey.length) {
      const t = tokens[0]
      if (t.type === 'Identifier' || t.type === 'Keyword' || t.type === 'Null' || t.type === 'Boolean') {
        code = ES3_KEYWORDS_SET.has(t.value)
          ? 2
          : 1
      }
      else if (t.type === 'Numeric' && String(+t.value) === t.value) {
        code = 3
      }
    }
  }
  catch {
    code = 0
  }

  keyClassificationCache.set(rawKey, code)
  return code
}

export default createRule<RuleOptions, MessageIds>({
  name: 'quote-props',
  meta: {
    type: 'layout',
    docs: {
      description: 'Require quotes around object literal, type literal, interfaces and enums property names',
    },
    languages: ['js/js'],
    fixable: 'code',
    schema: {
      anyOf: [
        {
          type: 'array',
          items: [
            {
              type: 'string',
              enum: [
                'always',
                'as-needed',
                'consistent',
                'consistent-as-needed',
              ],
            },
          ],
          minItems: 0,
          maxItems: 1,
        },
        {
          type: 'array',
          items: [
            {
              type: 'string',
              enum: [
                'always',
                'as-needed',
                'consistent',
                'consistent-as-needed',
              ],
            },
            {
              type: 'object',
              properties: {
                keywords: {
                  type: 'boolean',
                },
                unnecessary: {
                  type: 'boolean',
                },
                numbers: {
                  type: 'boolean',
                },
              },
              additionalProperties: false,
            },
          ],
          minItems: 0,
          maxItems: 2,
        },
      ],
    },
    defaultOptions: ['always'],
    messages: {
      requireQuotesDueToReservedWord: 'Properties should be quoted as \'{{property}}\' is a reserved word.',
      inconsistentlyQuotedProperty: 'Inconsistently quoted property \'{{key}}\' found.',
      unnecessarilyQuotedProperty: 'Unnecessarily quoted property \'{{property}}\' found.',
      unquotedReservedProperty: 'Unquoted reserved word \'{{property}}\' used as key.',
      unquotedNumericProperty: 'Unquoted number literal \'{{property}}\' used as key.',
      unquotedPropertyFound: 'Unquoted property \'{{property}}\' found.',
      redundantQuoting: 'Properties shouldn\'t be quoted as all quotes are redundant.',
    },
  },
  create(context, [MODE, options = {}]) {
    const {
      keywords: KEYWORDS = false,
      unnecessary: CHECK_UNNECESSARY = true,
      numbers: NUMBERS = false,
    } = options

    const sourceCode = context.sourceCode

    function getUnquotedKey(key: Tree.StringLiteral | Tree.Identifier): string {
      return key.type === 'Identifier'
        ? key.name
        : key.value
    }

    function getQuotedKey(key: Tree.Literal | Tree.Identifier): string {
      if (isStringLiteral(key))
        return sourceCode.getText(key)

      return `"${key.type === 'Identifier'
        ? key.name
        : key.value}"`
    }

    /**
     * The options object of an import type (`import("foo", { with: { ... } })`) only
     * accepts the `with` keyword as its key, so quoting it is a syntax error.
     */
    function isImportTypeOptions(node: ASTNode | undefined): boolean {
      return node?.type === 'ObjectExpression'
        && node.parent?.type === 'TSImportType'
        && node.parent.options === node
    }

    function checkUnnecessaryQuotes(node: Tree.Property | Tree.ImportAttribute | Tree.TSPropertySignature | Tree.TSEnumMember): void {
      if (node.type === 'Property' && (node.method || node.computed || node.shorthand || isImportTypeOptions(node.parent)))
        return
      if (node.type !== 'ImportAttribute' && node.computed)
        return

      const key = node.type === 'TSEnumMember'
        ? node.id
        : node.key
      if (key.type === 'Literal' && typeof key.value === 'string') {
        if (!CHECK_UNNECESSARY)
          return

        const code = classifyKey(key.value)
        if (code === 0)
          return
        if (code === 2 && KEYWORDS)
          return
        if (code === 3 && NUMBERS)
          return

        context.report({
          node,
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: key.value },
          fix: fixer => fixer.replaceText(key, getUnquotedKey(key as Tree.StringLiteral)),
        })
      }
      else if (KEYWORDS && key.type === 'Identifier' && ES3_KEYWORDS_SET.has(key.name)) {
        context.report({
          node,
          messageId: 'unquotedReservedProperty',
          data: { property: key.name },
          fix: fixer => fixer.replaceText(key, getQuotedKey(key)),
        })
      }
      else if (NUMBERS && isNumericLiteral(key)) {
        context.report({
          node,
          messageId: 'unquotedNumericProperty',
          data: { property: key.value },
          fix: fixer => fixer.replaceText(key, getQuotedKey(key)),
        })
      }
    }

    function checkOmittedQuotes(node: Tree.Property | Tree.ImportAttribute | Tree.TSPropertySignature | Tree.TSEnumMember): void {
      if (node.type === 'Property' && (node.method || node.computed || node.shorthand || isImportTypeOptions(node.parent)))
        return
      if (node.type !== 'ImportAttribute' && node.computed)
        return

      const key = node.type === 'TSEnumMember'
        ? node.id
        : node.key
      if (key.type === 'Literal' && typeof key.value === 'string')
        return

      context.report({
        node,
        messageId: 'unquotedPropertyFound',
        data: { property: (key as Tree.Identifier).name || (key as Tree.Literal).value },
        fix: fixer => fixer.replaceText(key, getQuotedKey(key)),
      })
    }

    function checkConsistency<P extends Tree.PropertyNonComputedName | Tree.ImportAttribute>(
      properties: P[],
      checkQuotesRedundancy: boolean,
      filterObjectElements: boolean,
    ): void {
      const len = properties.length
      if (len === 0)
        return

      const quotedProps: P[] = []
      const unquotedProps: P[] = []
      let keywordKeyName: string | null = null
      let necessaryQuotes = false

      for (let i = 0; i < len; i++) {
        const property = properties[i] as any
        if (
          filterObjectElements
          && (property.type === 'SpreadElement' || !property.key || property.method || property.computed || property.shorthand)
        ) {
          continue
        }

        const key = property.key
        if (key.type === 'Literal' && typeof key.value === 'string') {
          quotedProps.push(property)

          if (checkQuotesRedundancy && !necessaryQuotes) {
            const code = classifyKey(key.value)
            if (code === 0 || (KEYWORDS && code === 2))
              necessaryQuotes = true
          }
        }
        else if (KEYWORDS && checkQuotesRedundancy && key.type === 'Identifier' && ES3_KEYWORDS_SET.has(key.name)) {
          unquotedProps.push(property)
          necessaryQuotes = true
          keywordKeyName = key.name
        }
        else {
          unquotedProps.push(property)
        }
      }

      if (checkQuotesRedundancy && quotedProps.length && !necessaryQuotes) {
        for (let i = 0; i < quotedProps.length; i++) {
          const property = quotedProps[i]
          const key = property.key as Tree.StringLiteral | Tree.Identifier
          context.report({
            node: property,
            messageId: 'redundantQuoting',
            fix: fixer => fixer.replaceText(key, getUnquotedKey(key)),
          })
        }
      }
      else if (unquotedProps.length && keywordKeyName) {
        for (let i = 0; i < unquotedProps.length; i++) {
          const property = unquotedProps[i]
          context.report({
            node: property,
            messageId: 'requireQuotesDueToReservedWord',
            data: { property: keywordKeyName },
            fix: fixer => fixer.replaceText(property.key, getQuotedKey(property.key)),
          })
        }
      }
      else if (quotedProps.length && unquotedProps.length) {
        for (let i = 0; i < unquotedProps.length; i++) {
          const property = unquotedProps[i]
          context.report({
            node: property,
            messageId: 'inconsistentlyQuotedProperty',
            data: { key: (property.key as Tree.Identifier).name || (property.key as Tree.Literal).value },
            fix: fixer => fixer.replaceText(property.key, getQuotedKey(property.key)),
          })
        }
      }
    }

    if (MODE === 'consistent' || MODE === 'consistent-as-needed') {
      const checkQuotesRedundancy = MODE === 'consistent-as-needed'
      const checkImportAttributes = (node: Tree.ImportDeclaration | Tree.ExportAllDeclaration | Tree.ExportNamedDeclaration) => {
        if (node.attributes)
          checkConsistency(node.attributes, checkQuotesRedundancy, false)
      }

      return {
        ObjectExpression(node) {
          if (isImportTypeOptions(node))
            return
          checkConsistency(node.properties as any, checkQuotesRedundancy, true)
        },
        ImportDeclaration: checkImportAttributes,
        ExportAllDeclaration: checkImportAttributes,
        ExportNamedDeclaration: checkImportAttributes,
        TSTypeLiteral(node) {
          checkConsistency(node.members as any, checkQuotesRedundancy, true)
        },
        TSInterfaceBody(node) {
          checkConsistency(node.body as any, checkQuotesRedundancy, true)
        },
        TSEnumDeclaration(node) {
          const rawMembers = node.body?.members || node.members
          if (!rawMembers.length)
            return
          const members = rawMembers.map(member => ({ ...member, key: member.id })) as any
          checkConsistency(members, checkQuotesRedundancy, true)
        },
      } satisfies RuleListener
    }

    const checkNode = MODE === 'as-needed'
      ? checkUnnecessaryQuotes
      : checkOmittedQuotes
    return {
      Property: checkNode,
      ImportAttribute: checkNode,
      TSPropertySignature: checkNode,
      TSEnumMember: checkNode,
    } satisfies RuleListener
  },
})
