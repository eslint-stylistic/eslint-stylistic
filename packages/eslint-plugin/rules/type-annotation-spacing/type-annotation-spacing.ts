import type { RuleFixer, Token, Tree } from '#types'
import type { MessageIds, RuleOptions, TypeAnnotationSpacingSchema0 } from './types'
import {
  isClassOrTypeElement,
  isFunction,
  isFunctionOrFunctionType,
  isIdentifier,
  isNotOpeningParenToken,
  isVariableDeclarator,
} from '#utils/ast'
import { createRule } from '#utils/create-rule'

type OverrideOptions = Required<Required<TypeAnnotationSpacingSchema0>['overrides']>

function createRules(options: TypeAnnotationSpacingSchema0 | undefined): OverrideOptions {
  const globals = {
    ...(options?.before !== undefined
      ? { before: options.before }
      : {}),
    ...(options?.after !== undefined
      ? { after: options.after }
      : {}),
  }
  const override = options?.overrides ?? {}
  const colon = {
    ...{ before: false, after: true },
    ...globals,
    ...override?.colon,
  }
  // questionMark governs spacing around the `?` in optional type annotations:
  // `before` is space before `?`, `after` is space between `?` and `:`. Defaults preserve current behavior.
  const questionMark = override?.questionMark === 'ignore'
    ? 'ignore'
    : {
        before: colon.before,
        after: false,
        ...override.questionMark,
      }

  return {
    colon,
    variable: override?.variable === 'ignore'
      ? 'ignore'
      : {
          ...colon,
          ...override.variable,
        },
    property: override?.property === 'ignore'
      ? 'ignore'
      : {
          ...colon,
          ...override.property,
        },
    parameter: override?.parameter === 'ignore'
      ? 'ignore'
      : {
          ...colon,
          ...override.parameter,
        },
    returnType: override?.returnType === 'ignore'
      ? 'ignore'
      : {
          ...colon,
          ...override.returnType,
        },
    questionMark,
  }
}

function getIdentifierRules(
  rules: OverrideOptions,
  node: Tree.Identifier,
) {
  const scope = node?.parent

  if (isVariableDeclarator(scope))
    return rules.variable
  else if (isFunctionOrFunctionType(scope))
    return rules.parameter

  return rules.colon
}

function getRules(
  rules: OverrideOptions,
  node: Tree.TypeNode,
) {
  const scope = node?.parent?.parent

  if (isIdentifier(scope))
    return getIdentifierRules(rules, scope)
  else if (isClassOrTypeElement(scope))
    return rules.property
  else if (isFunction(scope))
    return rules.returnType

  return rules.colon
}

export default createRule<RuleOptions, MessageIds>({
  name: 'type-annotation-spacing',
  meta: {
    type: 'layout',
    docs: {
      description: 'Require consistent spacing around type annotations',
    },
    languages: ['js/js'],
    fixable: 'whitespace',
    schema: [
      {
        $defs: {
          spacingConfig: {
            type: 'object',
            properties: {
              before: { type: 'boolean' },
              after: { type: 'boolean' },
            },
            additionalProperties: false,
          },
          spacingConfigWithIgnore: {
            oneOf: [
              {
                type: 'string',
                enum: ['ignore'],
              },
              { $ref: '#/items/0/$defs/spacingConfig' },
            ],
          },
        },
        type: 'object',
        properties: {
          before: { type: 'boolean' },
          after: { type: 'boolean' },
          overrides: {
            type: 'object',
            properties: {
              colon: { $ref: '#/items/0/$defs/spacingConfig' },
              variable: { $ref: '#/items/0/$defs/spacingConfigWithIgnore' },
              parameter: { $ref: '#/items/0/$defs/spacingConfigWithIgnore' },
              property: { $ref: '#/items/0/$defs/spacingConfigWithIgnore' },
              returnType: { $ref: '#/items/0/$defs/spacingConfigWithIgnore' },
              questionMark: { $ref: '#/items/0/$defs/spacingConfigWithIgnore' },
            },
            additionalProperties: false,
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      // technically there is a default, but the overrides mean
      // that if we apply them here, it will break the no override case.
      {},
    ],
    messages: {
      expectedSpaceAfter: 'Expected a space after the \'{{type}}\'.',
      expectedSpaceBefore: 'Expected a space before the \'{{type}}\'.',
      unexpectedSpaceAfter: 'Unexpected space after the \'{{type}}\'.',
      unexpectedSpaceBefore: 'Unexpected space before the \'{{type}}\'.',
      expectedSpaceBetween:
        'Expected a space between the \'{{previousToken}}\' and the \'{{type}}\'.',
      unexpectedSpaceBetween:
        'Unexpected space between the \'{{previousToken}}\' and the \'{{type}}\'.',
    },
  },
  create(context, [options]) {
    const sourceCode = context.sourceCode

    const ruleSet = createRules(options)

    function removeSpaceBetween(fixer: RuleFixer, left: Token, right: Token) {
      // Removing the line break after a single line comment would comment out the type annotation
      if (left.type === 'Line')
        return null

      return fixer.removeRange([left.range[1], right.range[0]])
    }

    /**
     * Checks if there's proper spacing around type annotations (no space
     * before colon, one space after).
     */
    function checkTypeAnnotationSpacing(
      typeAnnotation: Tree.TypeNode,
    ): void {
      /** : */
      const punctuatorTokenEnd = sourceCode.getTokenBefore(typeAnnotation, isNotOpeningParenToken)!
      let type = punctuatorTokenEnd.value

      if (type !== ':')
        return

      /** :, ?() */
      let punctuatorTokenStart = punctuatorTokenEnd
      let previousToken = sourceCode.getTokenBefore(punctuatorTokenEnd)!

      const rule = getRules(ruleSet, typeAnnotation)
      if (rule === 'ignore') {
        /** ignore means do not report or fix the problem */
        return void 0
      }
      let { before, after } = rule

      if (previousToken.value === '?' && ruleSet.questionMark !== 'ignore') {
        const questionMark = ruleSet.questionMark
        const innerToken = sourceCode.getTokenBefore(punctuatorTokenEnd, { includeComments: true })!
        const hasInnerSpace = sourceCode.isSpaceBetween(innerToken, punctuatorTokenEnd)
        // space between ? and :
        if (questionMark.after && !hasInnerSpace) {
          context.report({
            node: punctuatorTokenStart,
            messageId: 'expectedSpaceBetween',
            data: {
              type,
              previousToken: previousToken.value,
            },
            fix(fixer) {
              return fixer.insertTextBefore(punctuatorTokenEnd, ' ')
            },
          })
        }
        else if (!questionMark.after && hasInnerSpace) {
          context.report({
            node: punctuatorTokenStart,
            messageId: 'unexpectedSpaceBetween',
            data: {
              type,
              previousToken: previousToken.value,
            },
            fix(fixer) {
              return removeSpaceBetween(fixer, innerToken, punctuatorTokenEnd)
            },
          })
        }

        // shift the start to the ?
        type = '?:'
        punctuatorTokenStart = previousToken
        previousToken = sourceCode.getTokenBefore(previousToken)!
        // outer space (before `?`) follows the questionMark override
        before = questionMark.before

        // handle the +/- modifiers for optional modification operators
        if (previousToken.value === '+' || previousToken.value === '-') {
          type = `${previousToken.value}?:`
          punctuatorTokenStart = previousToken
        }
      }

      // The type can be wrapped in parentheses or preceded by a comment, so compare against the
      // token right after the colon rather than the type node itself.
      const nextToken = sourceCode.getTokenAfter(punctuatorTokenEnd, { includeComments: true })!
      const hasNextSpace = sourceCode.isSpaceBetween(punctuatorTokenEnd, nextToken)

      if (after && !hasNextSpace) {
        context.report({
          node: punctuatorTokenEnd,
          messageId: 'expectedSpaceAfter',
          data: {
            type,
          },
          fix(fixer) {
            return fixer.insertTextAfter(punctuatorTokenEnd, ' ')
          },
        })
      }
      else if (!after && hasNextSpace) {
        context.report({
          node: punctuatorTokenEnd,
          messageId: 'unexpectedSpaceAfter',
          data: {
            type,
          },
          fix(fixer) {
            return fixer.removeRange([
              punctuatorTokenEnd.range[1],
              nextToken.range[0],
            ])
          },
        })
      }

      // The type annotation can be preceded by a comment, so compare against it rather than the name.
      const spaceStart = sourceCode.getTokenBefore(punctuatorTokenStart, { includeComments: true })!
      const hasPrevSpace = sourceCode.isSpaceBetween(spaceStart, punctuatorTokenStart)

      if (before && !hasPrevSpace) {
        context.report({
          node: punctuatorTokenStart,
          messageId: 'expectedSpaceBefore',
          data: {
            type,
          },
          fix(fixer) {
            return fixer.insertTextBefore(punctuatorTokenStart, ' ')
          },
        })
      }
      else if (!before && hasPrevSpace) {
        context.report({
          node: punctuatorTokenStart,
          messageId: 'unexpectedSpaceBefore',
          data: {
            type,
          },
          fix(fixer) {
            return removeSpaceBetween(fixer, spaceStart, punctuatorTokenStart)
          },
        })
      }
    }

    return {
      TSMappedType(node): void {
        if (node.typeAnnotation)
          checkTypeAnnotationSpacing(node.typeAnnotation)
      },
      TSTypeAnnotation(node): void {
        checkTypeAnnotationSpacing(node.typeAnnotation)
      },
    }
  },
})
