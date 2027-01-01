/**
 * @fileoverview Tests for new-parens rule.
 * @author Ilya Volodin
 */

import type { TestCaseError } from '#test'
import type { MessageIds, RuleOptions } from './types'
import tsParser from '@typescript-eslint/parser'
import { run } from '#test'
import rule from './new-parens'

const error: TestCaseError<MessageIds> = { messageId: 'missing' }
const neverError: TestCaseError<MessageIds> = { messageId: 'unnecessary' }

run<RuleOptions, MessageIds>({
  name: 'new-parens',
  rule,
  lang: 'js',
  valid: [

    // Default (Always)
    'var a = new Date();',
    'var a = new Date(function() {});',
    'var a = new (Date)();',
    'var a = new ((Date))();',
    'var a = (new Date());',
    'var a = new foo.Bar();',
    'var a = (new Foo()).bar;',
    {
      code: 'new Storage<RootState>(\'state\');',
      parser: tsParser,
    },

    // Explicit Always
    {
      code: 'var a = new Date();',
      options: ['always'],
    },
    {
      code: 'var a = new foo.Bar();',
      options: ['always'],
    },
    {
      code: 'var a = (new Foo()).bar;',
      options: ['always'],
    },

    // Never
    {
      code: 'var a = new Date;',
      options: ['never'],
    },
    {
      code: 'var a = new Date(function() {});',
      options: ['never'],
    },
    {
      code: 'var a = new (Date);',
      options: ['never'],
    },
    {
      code: 'var a = new ((Date));',
      options: ['never'],
    },
    {
      code: 'var a = (new Date);',
      options: ['never'],
    },
    {
      code: 'var a = new foo.Bar;',
      options: ['never'],
    },
    {
      code: 'var a = (new Foo).bar;',
      options: ['never'],
    },
    {
      code: 'var a = new Person(\'Name\')',
      options: ['never'],
    },
    {
      code: 'var a = new Person(\'Name\', 12)',
      options: ['never'],
    },
    {
      code: 'var a = new ((Person))(\'Name\');',
      options: ['never'],
    },
    // anonymous classes
    {
      code: 'var a = new class extends Base {}();',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
    },
    {
      code: 'var a = new class extends Base {}();',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
    },
    {
      code: 'var a = new class extends Base {}();',
    },
    {
      code: 'var a = new class {}();',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
    },
    {
      code: 'var a = new class {}();',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
    },
    {
      code: 'var a = new class {}();',
    },
    {
      code: 'var a = new class Derived extends Base {}();',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
    },
    {
      code: 'var a = new class Derived extends Base {}();',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
    },
    {
      code: 'var a = new class Derived extends Base {}();',
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {}() as OtherType;',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
      parser: tsParser,
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {}() as OtherType;',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
      parser: tsParser,
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {}() as OtherType;',
      parser: tsParser,
    },
    {
      code: 'var a = new class extends Base {};',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
    },
    {
      code: 'var a = new class extends Base {};',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
    },
    {
      code: 'var a = new class extends Base {};',
      options: ['never'],
    },
    {
      code: 'var a = new class {};',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
    },
    {
      code: 'var a = new class {};',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
    },
    {
      code: 'var a = new class {};',
      options: ['never'],
    },
    {
      code: 'var a = new class Derived extends Base {};',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
    },
    {
      code: 'var a = new class Derived extends Base {};',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
    },
    {
      code: 'var a = new class Derived extends Base {};',
      options: ['never'],
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {} as OtherType;',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
      parser: tsParser,
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {} as OtherType;',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
      parser: tsParser,
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {} as OtherType;',
      options: ['never'],
      parser: tsParser,
    },
  ],
  invalid: [

    // Default (Always)
    {
      code: 'var a = new Date;',
      output: 'var a = new Date();',
      errors: [error],
    },
    {
      code: 'var a = new Date',
      output: 'var a = new Date()',
      errors: [error],
    },
    {
      code: 'var a = new (Date);',
      output: 'var a = new (Date)();',
      errors: [error],
    },
    {
      code: 'var a = new (Date)',
      output: 'var a = new (Date)()',
      errors: [error],
    },
    {
      code: 'var a = (new Date)',
      output: 'var a = (new Date())',
      errors: [error],
    },
    {

      // This `()` is `CallExpression`'s. This is a call of the result of `new Date`.
      code: 'var a = (new Date)()',
      output: 'var a = (new Date())()',
      errors: [error],
    },
    {
      code: 'var a = new foo.Bar;',
      output: 'var a = new foo.Bar();',
      errors: [error],
    },
    {
      code: 'var a = (new Foo).bar;',
      output: 'var a = (new Foo()).bar;',
      errors: [error],
    },

    // Explicit always
    {
      code: 'var a = new Date;',
      output: 'var a = new Date();',
      options: ['always'],
      errors: [error],
    },
    {
      code: 'var a = new foo.Bar;',
      output: 'var a = new foo.Bar();',
      options: ['always'],
      errors: [error],
    },
    {
      code: 'var a = (new Foo).bar;',
      output: 'var a = (new Foo()).bar;',
      options: ['always'],
      errors: [error],
    },
    {
      code: 'var a = new new Foo()',
      output: 'var a = new new Foo()()',
      options: ['always'],
      errors: [error],
    },

    // Never
    {
      code: 'var a = new Date();',
      output: 'var a = (new Date);',
      options: ['never'],
      errors: [neverError],
    },
    {
      code: 'var a = new Date()',
      output: 'var a = (new Date)',
      options: ['never'],
      errors: [neverError],
    },
    {
      code: 'var a = new (Date)();',
      output: 'var a = (new (Date));',
      options: ['never'],
      errors: [neverError],
    },
    {
      code: 'var a = new (Date)()',
      output: 'var a = (new (Date))',
      options: ['never'],
      errors: [neverError],
    },
    {
      code: 'var a = (new Date())',
      output: 'var a = ((new Date))',
      options: ['never'],
      errors: [neverError],
    },
    {
      code: 'var a = (new Date())()',
      output: 'var a = ((new Date))()',
      options: ['never'],
      errors: [neverError],
    },
    {
      code: 'var a = new foo.Bar();',
      output: 'var a = (new foo.Bar);',
      options: ['never'],
      errors: [neverError],
    },
    {
      code: 'var a = (new Foo()).bar;',
      output: 'var a = ((new Foo)).bar;',
      options: ['never'],
      errors: [neverError],
    },
    {
      code: 'var a = new new Foo()',
      output: 'var a = new (new Foo)',
      options: ['never'],
      errors: [neverError],
    },

    // anonymous classes
    {
      code: 'var a = new class extends Base {}();',
      output: 'var a = (new class extends Base {});',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
      errors: [neverError],
    },
    {
      code: 'var a = new class extends Base {}();',
      output: 'var a = (new class extends Base {});',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
      errors: [neverError],
    },
    {
      code: 'var a = new class extends Base {}();',
      output: 'var a = (new class extends Base {});',
      options: ['never'],
      errors: [neverError],
    },
    {
      code: 'var a = new class {}();',
      output: 'var a = (new class {});',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
      errors: [neverError],
    },
    {
      code: 'var a = new class {}();',
      output: 'var a = (new class {});',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
      errors: [neverError],
    },
    {
      code: 'var a = new class {}();',
      output: 'var a = (new class {});',
      options: ['never'],
      errors: [neverError],
    },
    {
      code: 'var a = new class Derived extends Base {}();',
      output: 'var a = (new class Derived extends Base {});',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
      errors: [neverError],
    },
    {
      code: 'var a = new class Derived extends Base {}();',
      output: 'var a = (new class Derived extends Base {});',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
      errors: [neverError],
    },
    {
      code: 'var a = new class Derived extends Base {}();',
      output: 'var a = (new class Derived extends Base {});',
      options: ['never'],
      errors: [neverError],
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {}() as OtherType;',
      output: 'var a = (new class Derived extends Base implements IFoo {}) as OtherType;',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
      parser: tsParser,
      errors: [neverError],
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {}() as OtherType;',
      output: 'var a = (new class Derived extends Base implements IFoo {}) as OtherType;',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'never' },
        },
      ],
      parser: tsParser,
      errors: [neverError],
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {}() as OtherType;',
      output: 'var a = (new class Derived extends Base implements IFoo {}) as OtherType;',
      options: ['never'],
      parser: tsParser,
      errors: [neverError],
    },
    {
      code: 'var a = new class extends Base {};',
      output: 'var a = new class extends Base {}();',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
      errors: [error],
    },
    {
      code: 'var a = new class extends Base {};',
      output: 'var a = new class extends Base {}();',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
      errors: [error],
    },
    {
      code: 'var a = new class extends Base {};',
      output: 'var a = new class extends Base {}();',
      errors: [error],
    },
    {
      code: 'var a = new class {};',
      output: 'var a = new class {}();',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
      errors: [error],
    },
    {
      code: 'var a = new class {};',
      output: 'var a = new class {}();',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
      errors: [error],
    },
    {
      code: 'var a = new class {};',
      output: 'var a = new class {}();',
      errors: [error],
    },
    {
      code: 'var a = new class Derived extends Base {};',
      output: 'var a = new class Derived extends Base {}();',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
      errors: [error],
    },
    {
      code: 'var a = new class Derived extends Base {};',
      output: 'var a = new class Derived extends Base {}();',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
      errors: [error],
    },
    {
      code: 'var a = new class Derived extends Base {};',
      output: 'var a = new class Derived extends Base {}();',
      errors: [error],
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {} as OtherType;',
      output: 'var a = new class Derived extends Base implements IFoo {}() as OtherType;',
      options: [
        'always',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
      parser: tsParser,
      errors: [error],
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {} as OtherType;',
      output: 'var a = new class Derived extends Base implements IFoo {}() as OtherType;',
      options: [
        'never',
        {
          overrides: { anonymousClasses: 'always' },
        },
      ],
      parser: tsParser,
      errors: [error],
    },
    {
      code: 'var a = new class Derived extends Base implements IFoo {} as OtherType;',
      output: 'var a = new class Derived extends Base implements IFoo {}() as OtherType;',
      parser: tsParser,
      errors: [error],
    },
  ],
})
