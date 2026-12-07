/**
 * @fileoverview Tests for quote-props rule.
 * @author Mathias Bynens <http://mathiasbynens.be/>
 */

import type { MessageIds, RuleOptions } from './types'
import { run } from '#test'
import rule from './quote-props'

run<RuleOptions, MessageIds>({
  name: 'quote-props',
  rule,
  lang: 'js',

  valid: [
    '({ \'0\': 0 })',
    '({ \'a\': 0 })',
    '({ "a": 0 })',
    '({ \'null\': 0 })',
    '({ \'true\': 0 })',
    '({ \'a-b\': 0 })',
    '({ \'if\': 0 })',
    '({ \'@\': 0 })',

    {
      code: '({ \'a\': 0, b(){} })',
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ [x]: 0 });',
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ x });',
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ a: 0, b(){} })',
      options: ['as-needed'],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ a: 0, [x]: 1 })',
      options: ['as-needed'],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ a: 0, x })',
      options: ['as-needed'],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ \'@\': 0, [x]: 1 })',
      options: ['as-needed'],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ \'@\': 0, x })',
      options: ['as-needed'],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ a: 0, b: 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ a: 0, 0: 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ a: 0, true: 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ a: 0, null: 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ a: 0, if: 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ a: 0, while: 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ a: 0, volatile: 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ a: 0, \'-b\': 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ a: 0, \'@\': 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ a: 0, \'0x0\': 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ \' 0\': 0, \'0x0\': 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ \'0 \': 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ \'hey//meh\': 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ \'hey/*meh\': 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ \'hey/*meh*/\': 0 })',
      options: ['as-needed'],
    },
    {
      code: '({ \'a\': 0, \'-b\': 0 })',
      options: ['consistent'],
    },
    {
      code: '({ \'true\': 0, \'b\': 0 })',
      options: ['consistent'],
    },
    {
      code: '({ null: 0, a: 0 })',
      options: ['consistent'],
    },
    {
      code: '({ a: 0, b: 0 })',
      options: ['consistent'],
    },
    {
      code: '({ \'a\': 1, [x]: 0 });',
      options: ['consistent'],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ \'a\': 1, x });',
      options: ['consistent'],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ a: 0, b: 0 })',
      options: ['consistent-as-needed'],
    },
    {
      code: '({ a: 0, null: 0 })',
      options: ['consistent-as-needed'],
    },
    {
      code: '({ \'a\': 0, \'-b\': 0 })',
      options: ['consistent-as-needed'],
    },
    {
      code: '({ \'@\': 0, \'B\': 0 })',
      options: ['consistent-as-needed'],
    },
    {
      code: '({ \'while\': 0, \'B\': 0 })',
      options: [
        'consistent-as-needed',
        { keywords: true },
      ],
    },
    {
      code: '({ \'@\': 0, \'B\': 0 })',
      options: [
        'consistent-as-needed',
        { keywords: true },
      ],
    },
    {
      code: '({ \'@\': 1, [x]: 0 });',
      options: ['consistent-as-needed'],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ \'@\': 1, x });',
      options: ['consistent-as-needed'],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ a: 1, [x]: 0 });',
      options: ['consistent-as-needed'],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ a: 1, x });',
      options: ['consistent-as-needed'],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: '({ a: 0, \'if\': 0 })',
      options: [
        'as-needed',
        { keywords: true },
      ],
    },
    {
      code: '({ a: 0, \'while\': 0 })',
      options: [
        'as-needed',
        { keywords: true },
      ],
    },
    {
      code: '({ a: 0, \'volatile\': 0 })',
      options: [
        'as-needed',
        { keywords: true },
      ],
    },
    {
      code: '({\'unnecessary\': 1, \'if\': 0})',
      options: [
        'as-needed',
        { keywords: true, unnecessary: false },
      ],
    },
    {
      code: '({\'1\': 1})',
      options: [
        'as-needed',
        { numbers: true },
      ],
    },
    {
      code: '({1: 1, x: 2})',
      options: [
        'consistent',
        { numbers: true },
      ],
    },
    {
      code: '({1: 1, x: 2})',
      options: [
        'consistent-as-needed',
        { numbers: true },
      ],
    },
    {
      code: '({ ...x })',
      options: ['as-needed'],
      parserOptions: { ecmaVersion: 2018 },
    },
    {
      code: '({ ...x })',
      options: ['consistent'],
      parserOptions: { ecmaVersion: 2018 },
    },
    {
      code: '({ ...x })',
      options: ['consistent-as-needed'],
      parserOptions: { ecmaVersion: 2018 },
    },
    {
      code: '({ 1n: 1 })',
      options: ['as-needed'],
      parserOptions: { ecmaVersion: 2020 },
    },
    {
      code: '({ 1n: 1 })',
      options: [
        'as-needed',
        { numbers: false },
      ],
      parserOptions: { ecmaVersion: 2020 },
    },
    {
      code: '({ 1n: 1 })',
      options: ['consistent'],
      parserOptions: { ecmaVersion: 2020 },
    },
    {
      code: '({ 1n: 1 })',
      options: ['consistent-as-needed'],
      parserOptions: { ecmaVersion: 2020 },
    },
    {
      code: '({ \'99999999999999999\': 1 })',
      options: ['as-needed'],
      parserOptions: { ecmaVersion: 2020 },
    },
    {
      code: '({ \'1n\': 1 })',
      options: ['as-needed'],
      parserOptions: { ecmaVersion: 2020 },
    },
    {
      code: '({ 1_0: 1 })',
      options: ['as-needed'],
      parserOptions: { ecmaVersion: 2021 },
    },
    {
      code: '({ 1_0: 1 })',
      options: [
        'as-needed',
        { numbers: false },
      ],
      parserOptions: { ecmaVersion: 2021 },
    },
    {
      code: '({ \'1_0\': 1 })',
      options: ['as-needed'],
      parserOptions: { ecmaVersion: 2021 },
    },
    {
      code: '({ \'1_0\': 1 })',
      options: [
        'as-needed',
        { numbers: false },
      ],
      parserOptions: { ecmaVersion: 2021 },
    },
    {
      code: '({ \'1_0\': 1 })',
      options: [
        'as-needed',
        { numbers: true },
      ],
      parserOptions: { ecmaVersion: 2021 },
    },
    {
      code: '({ 1_0: 1, 1: 1 })',
      options: ['consistent-as-needed'],
      parserOptions: { ecmaVersion: 2021 },
    },
    'import "./foo" with { "a": "foo" }',
    {
      code: 'import "./foo" with { "a": "foo" }',
      options: ['always'],
    },
    {
      code: 'import "./foo" with { a: "foo" }',
      options: ['as-needed'],
    },
    {
      code: 'import "./foo" with { "a": "foo" }',
      options: ['consistent'],
    },
    {
      code: 'import "./foo" with { a: "foo" }',
      options: ['consistent-as-needed'],
    },
    'import "./foo" with { ":": "foo" }',
    {
      code: 'import "./foo" with { ":": "foo" }',
      options: ['always'],
    },
    {
      code: 'import "./foo" with { ":": "foo" }',
      options: ['as-needed'],
    },
    {
      code: 'import "./foo" with { ":": "foo" }',
      options: ['consistent'],
    },
    {
      code: 'import "./foo" with { ":": "foo" }',
      options: ['consistent-as-needed'],
    },
    'import "./foo" with { "a": "foo", "b": "foo", "c": "foo" }',
    {
      code: 'import "./foo" with { "a": "foo", "b": "foo", "c": "foo" }',
      options: ['always'],
    },
    {
      code: 'import "./foo" with { a: "foo", b: "foo", c: "foo" }',
      options: ['as-needed'],
    },
    {
      code: 'import "./foo" with { "a": "foo", "b": "foo", "c": "foo" }',
      options: ['consistent'],
    },
    {
      code: 'import "./foo" with { a: "foo", b: "foo", c: "foo" }',
      options: ['consistent-as-needed'],
    },
    'import "./foo" with { "a": "foo", ":": "foo", "c": "foo" }',
    {
      code: 'import "./foo" with { "a": "foo", ":": "foo", "c": "foo" }',
      options: ['always'],
    },
    {
      code: 'import "./foo" with { a: "foo", ":": "foo", c: "foo" }',
      options: ['as-needed'],
    },
    {
      code: 'import "./foo" with { "a": "foo", ":": "foo", "c": "foo" }',
      options: ['consistent'],
    },
    {
      code: 'import "./foo" with { "a": "foo", ":": "foo", "c": "foo" }',
      options: ['consistent-as-needed'],
    },
    'export {foo} from "./foo" with { "a": "foo" }',
    'export * from "./foo" with { "a": "foo" }',
  ],
  invalid: [
    {
      code: '({ a: 0 })',
      output: '({ "a": 0 })',
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: 'a' },
        },
      ],
    },
    {
      code: '({ 0: \'0\' })',
      output: '({ "0": \'0\' })',
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: '0' },
        },
      ],
    },
    {
      code: '({ \'a\': 0 })',
      output: '({ a: 0 })',
      options: ['as-needed'],
      errors: [
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: 'a' },
        },
      ],
    },
    {
      code: '({ \'null\': 0 })',
      output: '({ null: 0 })',
      options: ['as-needed'],
      errors: [
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: 'null' },
        },
      ],
    },
    {
      code: '({ \'true\': 0 })',
      output: '({ true: 0 })',
      options: ['as-needed'],
      errors: [
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: 'true' },
        },
      ],
    },
    {
      code: '({ \'0\': 0 })',
      output: '({ 0: 0 })',
      options: ['as-needed'],
      errors: [
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: '0' },
        },
      ],
    },
    {
      code: '({ \'-a\': 0, b: 0 })',
      output: '({ \'-a\': 0, "b": 0 })',
      options: ['consistent'],
      errors: [
        {
          messageId: 'inconsistentlyQuotedProperty',
          data: { key: 'b' },
        },
      ],
    },
    {
      code: '({ a: 0, \'b\': 0 })',
      output: '({ "a": 0, \'b\': 0 })',
      options: ['consistent'],
      errors: [
        {
          messageId: 'inconsistentlyQuotedProperty',
          data: { key: 'a' },
        },
      ],
    },
    {
      code: '({ \'-a\': 0, b: 0 })',
      output: '({ \'-a\': 0, "b": 0 })',
      options: ['consistent-as-needed'],
      errors: [
        {
          messageId: 'inconsistentlyQuotedProperty',
          data: { key: 'b' },
        },
      ],
    },
    {
      code: '({ \'a\': 0, \'b\': 0 })',
      output: '({ a: 0, b: 0 })',
      options: ['consistent-as-needed'],
      errors: [
        { messageId: 'redundantQuoting' },
        { messageId: 'redundantQuoting' },
      ],
    },
    {
      code: '({ \'a\': 0, [x]: 0 })',
      output: '({ a: 0, [x]: 0 })',
      options: ['consistent-as-needed'],
      parserOptions: { ecmaVersion: 6 },
      errors: [
        { messageId: 'redundantQuoting' },
      ],
    },
    {
      code: '({ \'a\': 0, x })',
      output: '({ a: 0, x })',
      options: ['consistent-as-needed'],
      parserOptions: { ecmaVersion: 6 },
      errors: [
        {
          messageId: 'redundantQuoting',
        },
      ],
    },
    {
      code: '({ \'true\': 0, \'null\': 0 })',
      output: '({ true: 0, null: 0 })',
      options: ['consistent-as-needed'],
      errors: [
        { messageId: 'redundantQuoting' },
        { messageId: 'redundantQuoting' },
      ],
    },
    {
      code: '({ true: 0, \'null\': 0 })',
      output: '({ "true": 0, \'null\': 0 })',
      options: ['consistent'],
      errors: [
        {
          messageId: 'inconsistentlyQuotedProperty',
          data: { key: 'true' },
        },
      ],
    },
    {
      code: '({ \'a\': 0, \'b\': 0 })',
      output: '({ a: 0, b: 0 })',
      options: [
        'consistent-as-needed',
        { keywords: true },
      ],
      errors: [
        { messageId: 'redundantQuoting' },
        { messageId: 'redundantQuoting' },
      ],
    },
    {
      code: '({ while: 0, b: 0 })',
      output: '({ "while": 0, "b": 0 })',
      options: [
        'consistent-as-needed',
        { keywords: true },
      ],
      errors: [
        {
          messageId: 'requireQuotesDueToReservedWord',
          data: { property: 'while' },
        },
        {
          messageId: 'requireQuotesDueToReservedWord',
          data: { property: 'while' },
        },
      ],
    },
    {
      code: '({ while: 0, \'b\': 0 })',
      output: '({ "while": 0, \'b\': 0 })',
      options: [
        'consistent-as-needed',
        { keywords: true },
      ],
      errors: [
        {
          messageId: 'requireQuotesDueToReservedWord',
          data: { property: 'while' },

        },
      ],
    },
    {
      code: '({ foo: 0, \'bar\': 0 })',
      output: '({ foo: 0, bar: 0 })',
      options: [
        'consistent-as-needed',
        { keywords: true },
      ],
      errors: [
        { messageId: 'redundantQuoting' },
      ],
    },
    {
      code:
        '({\n'
        + '  /* a */ \'prop1\' /* b */ : /* c */ value1 /* d */ ,\n'
        + '  /* e */ prop2 /* f */ : /* g */ value2 /* h */,\n'
        + '  /* i */ "prop3" /* j */ : /* k */ value3 /* l */\n'
        + '})',
      output:
        '({\n'
        + '  /* a */ \'prop1\' /* b */ : /* c */ value1 /* d */ ,\n'
        + '  /* e */ "prop2" /* f */ : /* g */ value2 /* h */,\n'
        + '  /* i */ "prop3" /* j */ : /* k */ value3 /* l */\n'
        + '})',
      options: ['consistent'],
      errors: [
        {
          messageId: 'inconsistentlyQuotedProperty',
          data: { key: 'prop2' },
        },
      ],
    },
    {
      code:
        '({\n'
        + '  /* a */ "foo" /* b */ : /* c */ value1 /* d */ ,\n'
        + '  /* e */ "bar" /* f */ : /* g */ value2 /* h */,\n'
        + '  /* i */ "baz" /* j */ : /* k */ value3 /* l */\n'
        + '})',
      output:
        '({\n'
        + '  /* a */ foo /* b */ : /* c */ value1 /* d */ ,\n'
        + '  /* e */ bar /* f */ : /* g */ value2 /* h */,\n'
        + '  /* i */ baz /* j */ : /* k */ value3 /* l */\n'
        + '})',
      options: ['consistent-as-needed'],
      errors: [
        { messageId: 'redundantQuoting' },
        { messageId: 'redundantQuoting' },
        { messageId: 'redundantQuoting' },
      ],
    },
    {
      code: '({\'if\': 0})',
      output: '({if: 0})',
      options: ['as-needed'],
      errors: [
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: 'if' },
        },
      ],
    },
    {
      code: '({\'synchronized\': 0})',
      output: '({synchronized: 0})',
      options: ['as-needed'],
      errors: [
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: 'synchronized' },
        },
      ],
    },
    {
      code: '({while: 0})',
      output: '({"while": 0})',
      options: [
        'as-needed',
        { keywords: true },
      ],
      errors: [
        {
          messageId: 'unquotedReservedProperty',
          data: { property: 'while' },
        },
      ],
    },
    {
      code: '({\'unnecessary\': 1, if: 0})',
      output: '({\'unnecessary\': 1, "if": 0})',
      options: [
        'as-needed',
        { keywords: true, unnecessary: false },
      ],
      errors: [
        {
          messageId: 'unquotedReservedProperty',
          data: { property: 'if' },
        },
      ],
    },
    {
      code: '({1: 1})',
      output: '({"1": 1})',
      options: [
        'as-needed',
        { numbers: true },
      ],
      errors: [
        {
          messageId: 'unquotedNumericProperty',
          data: { property: '1' },
        },
      ],
    },
    {
      code: '({1: 1})',
      output: '({"1": 1})',
      options: [
        'always',
        { numbers: false },
      ],
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: '1' },
        },
      ],
    },
    {
      code: '({0x123: 1})',
      output: '({"291": 1})', // 0x123 === 291
      options: ['always'],
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: '291' },

        },
      ],
    },
    {
      code: '({1e2: 1})',
      output: '({"100": 1})',
      options: [
        'always',
        { numbers: false },
      ],
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: '100' },

        },
      ],
    },
    {
      code: '({5.: 1})',
      output: '({"5": 1})',
      options: [
        'always',
        { numbers: false },
      ],
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: '5' },

        },
      ],
    },
    {
      code: '({ 1n: 1 })',
      output: '({ "1": 1 })',
      options: ['always'],
      parserOptions: { ecmaVersion: 2020 },
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: '1' },
        },
      ],
    },
    {
      code: '({ 1n: 1 })',
      output: '({ "1": 1 })',
      options: [
        'as-needed',
        { numbers: true },
      ],
      parserOptions: { ecmaVersion: 2020 },
      errors: [
        {
          messageId: 'unquotedNumericProperty',
          data: { property: '1' },
        },
      ],
    },
    {
      code: '({ 1_0: 1 })',
      output: '({ "10": 1 })',
      options: [
        'as-needed',
        { numbers: true },
      ],
      parserOptions: { ecmaVersion: 2021 },
      errors: [
        {
          messageId: 'unquotedNumericProperty',
          data: { property: '10' },
        },
      ],
    },
    {
      code: '({ 1_2.3_4e0_2: 1 })',
      output: '({ "1234": 1 })',
      options: ['always'],
      parserOptions: { ecmaVersion: 2021 },
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: '1234' },
        },
      ],
    },
    {
      code: '({ 0b1_000: 1 })',
      output: '({ "8": 1 })',
      options: ['always'],
      parserOptions: { ecmaVersion: 2021 },
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: '8' },
        },
      ],
    },
    {
      code: '({ 1_000: a, \'1_000\': b })',
      output: '({ "1000": a, \'1_000\': b })',
      options: ['consistent-as-needed'],
      parserOptions: { ecmaVersion: 2021 },
      errors: [
        {
          messageId: 'inconsistentlyQuotedProperty',
          data: { key: '1000' },
        },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo" }',
      output: 'import "./foo" with { "a": "foo" }',
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: 'a' },
        },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo", "b": "foo", "c": "foo" }',
      output: 'import "./foo" with { "a": "foo", "b": "foo", "c": "foo" }',
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: 'a' },
        },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo", ":": "foo", "c": "foo" }',
      output: 'import "./foo" with { "a": "foo", ":": "foo", "c": "foo" }',
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: 'a' },
        },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo" }',
      output: 'import "./foo" with { "a": "foo" }',
      options: ['always'],
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: 'a' },
        },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo", "b": "foo", "c": "foo" }',
      output: 'import "./foo" with { "a": "foo", "b": "foo", "c": "foo" }',
      options: ['always'],
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: 'a' },
        },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo", ":": "foo", "c": "foo" }',
      output: 'import "./foo" with { "a": "foo", ":": "foo", "c": "foo" }',
      options: ['always'],
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: 'a' },
        },
      ],
    },
    {
      code: 'import "./foo" with { "a": "foo" }',
      output: 'import "./foo" with { a: "foo" }',
      options: ['as-needed'],
      errors: [
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: 'a' },
        },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo", "b": "foo", "c": "foo" }',
      output: 'import "./foo" with { a: "foo", b: "foo", c: "foo" }',
      options: ['as-needed'],
      errors: [
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: 'b' },
        },
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: 'c' },
        },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo", ":": "foo", "c": "foo" }',
      output: 'import "./foo" with { a: "foo", ":": "foo", c: "foo" }',
      options: ['as-needed'],
      errors: [
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: 'c' },
        },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo", "b": "foo", "c": "foo" }',
      output: 'import "./foo" with { "a": "foo", "b": "foo", "c": "foo" }',
      options: ['consistent'],
      errors: [
        {
          messageId: 'inconsistentlyQuotedProperty',
          data: { key: 'a' },
        },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo", ":": "foo", "c": "foo" }',
      output: 'import "./foo" with { "a": "foo", ":": "foo", "c": "foo" }',
      options: ['consistent'],
      errors: [
        {
          messageId: 'inconsistentlyQuotedProperty',
          data: { key: 'a' },
        },
      ],
    },
    {
      code: 'import "./foo" with { "a": "foo" }',
      output: 'import "./foo" with { a: "foo" }',
      options: ['consistent-as-needed'],
      errors: [
        { messageId: 'redundantQuoting' },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo", "b": "foo", "c": "foo" }',
      output: 'import "./foo" with { a: "foo", b: "foo", c: "foo" }',
      options: ['consistent-as-needed'],
      errors: [
        { messageId: 'redundantQuoting', column: 33 },
        { messageId: 'redundantQuoting', column: 45 },
      ],
    },
    {
      code: 'import "./foo" with { a: "foo", ":": "foo", c: "foo" }',
      output: 'import "./foo" with { "a": "foo", ":": "foo", "c": "foo" }',
      options: ['consistent-as-needed'],
      errors: [
        {
          messageId: 'inconsistentlyQuotedProperty',
          data: { key: 'a' },
        },
        {
          messageId: 'inconsistentlyQuotedProperty',
          data: { key: 'c' },
        },
      ],
    },
    {
      code: 'export {foo} from "./foo" with { a: "foo" }',
      output: 'export {foo} from "./foo" with { "a": "foo" }',
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: 'a' },
        },
      ],
    },
    {
      code: 'export * from "./foo" with { a: "foo" }',
      output: 'export * from "./foo" with { "a": "foo" }',
      errors: [
        {
          messageId: 'unquotedPropertyFound',
          data: { property: 'a' },
        },
      ],
    },
    {
      code: '({ "1e-7": 1, "1e+21": 2 })',
      output: '({ 1e-7: 1, 1e+21: 2 })',
      options: ['as-needed'],
      errors: [
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: '1e-7' },
        },
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: '1e+21' },
        },
      ],
    },
    {
      code: '({ "π": 1, "": 2 })',
      output: '({ π: 1, "": 2 })',
      options: ['as-needed'],
      errors: [
        {
          messageId: 'unnecessarilyQuotedProperty',
          data: { property: 'π' },
        },
      ],
    },
  ],

})
