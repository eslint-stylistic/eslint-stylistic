/**
 * @fileoverview This rule should require or disallow spaces before or after unary operations.
 * @author Marcin Kumorek
 */

import type { MessageIds, RuleOptions } from './types'
import { $, run } from '#test'
import rule from './space-unary-ops'

run<RuleOptions, MessageIds>({
  name: 'space-unary-ops',
  rule,

  valid: [
    {
      code: '++this.a',
      options: [
        { words: true },
      ],
    },
    {
      code: '--this.a',
      options: [
        { words: true },
      ],
    },
    {
      code: 'this.a++',
      options: [
        { words: true },
      ],
    },
    {
      code: 'this.a--',
      options: [
        { words: true },
      ],
    },
    'foo .bar++',
    {
      code: 'foo.bar --',
      options: [
        { nonwords: true },
      ],
    },

    {
      code: 'delete foo.bar',
      options: [
        { words: true },
      ],
    },
    {
      code: 'delete foo["bar"]',
      options: [
        { words: true },
      ],
    },
    {
      code: 'delete foo.bar',
      options: [
        { words: false },
      ],
    },
    {
      code: 'delete(foo.bar)',
      options: [
        { words: false },
      ],
    },

    {
      code: 'new Foo',
      options: [
        { words: true },
      ],
    },
    {
      code: 'new Foo()',
      options: [
        { words: true },
      ],
    },
    {
      code: 'new [foo][0]',
      options: [
        { words: true },
      ],
    },
    {
      code: 'new[foo][0]',
      options: [
        { words: false },
      ],
    },

    {
      code: 'typeof foo',
      options: [
        { words: true },
      ],
    },
    {
      code: 'typeof{foo:true}',
      options: [
        { words: false },
      ],
    },
    {
      code: 'typeof {foo:true}',
      options: [
        { words: true },
      ],
    },
    {
      code: 'typeof (foo)',
      options: [
        { words: true },
      ],
    },
    {
      code: 'typeof(foo)',
      options: [
        { words: false },
      ],
    },
    {
      code: 'typeof!foo',
      options: [
        { words: false },
      ],
    },

    {
      code: 'void 0',
      options: [
        { words: true },
      ],
    },
    {
      code: '(void 0)',
      options: [
        { words: true },
      ],
    },
    {
      code: '(void (0))',
      options: [
        { words: true },
      ],
    },
    {
      code: 'void foo',
      options: [
        { words: true },
      ],
    },
    {
      code: 'void foo',
      options: [
        { words: false },
      ],
    },
    {
      code: 'void(foo)',
      options: [
        { words: false },
      ],
    },

    {
      code: '-1',
      options: [
        { nonwords: false },
      ],
    },
    {
      code: '!foo',
      options: [
        { nonwords: false },
      ],
    },
    {
      code: '!!foo',
      options: [
        { nonwords: false },
      ],
    },
    {
      code: 'foo++',
      options: [
        { nonwords: false },
      ],
    },
    {
      code: 'foo ++',
      options: [
        { nonwords: true },
      ],
    },
    {
      code: '++foo',
      options: [
        { nonwords: false },
      ],
    },
    {
      code: '++ foo',
      options: [
        { nonwords: true },
      ],
    },
    {
      code: 'function *foo () { yield (0) }',
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: 'function *foo() { yield +1 }',
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: 'function *foo() { yield* 0 }',
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: 'function *foo() { yield * 0 }',
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: 'function *foo() { (yield)*0 }',
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: 'function *foo() { (yield) * 0 }',
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: 'function *foo() { yield*0 }',
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: 'function *foo() { yield *0 }',
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: 'async function foo() { await {foo: 1} }',
      parserOptions: { ecmaVersion: 8 },
    },
    {
      code: 'async function foo() { await {bar: 2} }',
      parserOptions: { ecmaVersion: 8 },
    },
    {
      code: 'async function foo() { await{baz: 3} }',
      options: [
        { words: false },
      ],
      parserOptions: { ecmaVersion: 8 },
    },
    {
      code: 'async function foo() { await {qux: 4} }',
      options: [
        {
          words: false,
          overrides: { await: true },
        },
      ],
      parserOptions: { ecmaVersion: 8 },
    },
    {
      code: 'async function foo() { await{foo: 5} }',
      options: [
        {
          words: true,
          overrides: { await: false },
        },
      ],
      parserOptions: { ecmaVersion: 8 },
    },
    {
      code: 'foo++',
      options: [
        {
          nonwords: true,
          overrides: { '++': false },
        },
      ],
    },
    {
      code: 'foo++',
      options: [
        {
          nonwords: false,
          overrides: { '++': false },
        },
      ],
    },
    {
      code: '++foo',
      options: [
        {
          nonwords: true,
          overrides: { '++': false },
        },
      ],
    },
    {
      code: '++foo',
      options: [
        {
          nonwords: false,
          overrides: { '++': false },
        },
      ],
    },
    {
      code: '!foo',
      options: [
        {
          nonwords: true,
          overrides: { '!': false },
        },
      ],
    },
    {
      code: '!foo',
      options: [
        {
          nonwords: false,
          overrides: { '!': false },
        },
      ],
    },
    {
      code: 'new foo',
      options: [
        {
          words: true,
          overrides: { new: false },
        },
      ],
    },
    {
      code: 'new foo',
      options: [
        {
          words: false,
          overrides: { new: false },
        },
      ],
    },
    {
      code: 'function *foo () { yield(0) }',
      options: [
        {
          words: true,
          overrides: { yield: false },
        },
      ],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: 'function *foo () { yield(0) }',
      options: [
        {
          words: false,
          overrides: { yield: false },
        },
      ],
      parserOptions: { ecmaVersion: 6 },
    },
    {
      code: 'class C { #x; *foo(bar) { yield#x in bar; } }',
      options: [
        { words: false },
      ],
      parserOptions: { ecmaVersion: 2022 },
    },
    {
      code: $`
        a!.b!.c
        !a.b.c
      `,
      options: [
        { nonwords: false },
      ],
    },
    {
      code: $`
        a !.b !.c
        ! a.b.c
      `,
      options: [
        { nonwords: true },
      ],
    },
    {
      code: $`
        a !.b !.c
        ! a.b.c
      `,
      options: [
        {
          nonwords: false,
          overrides: { '!': true },
        },
      ],
    },
    {
      code: $`
        a!.b!.c
        ! a.b.c
      `,
      options: [
        {
          nonwords: false,
          overrides: { 'ts-non-null': false, '!': true },
        },
      ],
    },
    {
      code: $`
        a !.b !.c
        !a.b.c
      `,
      options: [
        {
          nonwords: false,
          overrides: { 'ts-non-null': true },
        },
      ],
    },
    {
      code: $`
        a!.b!.c
        ! a.b.c
      `,
      options: [
        {
          nonwords: true,
          overrides: { 'ts-non-null': false },
        },
      ],
    },
    // Comments without surrounding whitespace are not spacing.
    'x = !/* c */a',
    'x = -/* c */1',
    'x = ++/* c */a',
    'x = a/* c */++',
    'x = !/* c */!a',
    'x = a/* c */!',
    {
      code: 'delete/* c */(foo.bar)',
      options: [
        { words: false },
      ],
    },
    {
      code: 'typeof/* c */(a)',
      options: [
        { words: false },
      ],
    },
  ],

  invalid: [
    {
      code: 'delete(foo.bar)',
      output: 'delete (foo.bar)',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'delete' },
        },
      ],
    },
    {
      code: 'delete(foo["bar"]);',
      output: 'delete (foo["bar"]);',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'delete' },
        },
      ],
    },
    {
      code: 'delete (foo.bar)',
      output: 'delete(foo.bar)',
      options: [
        { words: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'delete' },
        },
      ],
    },
    {
      code: 'new(Foo)',
      output: 'new (Foo)',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'new' },
        },
      ],
    },
    {
      code: 'new (Foo)',
      output: 'new(Foo)',
      options: [
        { words: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'new' },
        },
      ],
    },
    {
      code: 'new(Foo())',
      output: 'new (Foo())',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'new' },
        },
      ],
    },
    {
      code: 'new [foo][0]',
      output: 'new[foo][0]',
      options: [
        { words: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'new' },
        },
      ],
    },

    {
      code: 'typeof(foo)',
      output: 'typeof (foo)',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'typeof' },
        },
      ],
    },
    {
      code: 'typeof (foo)',
      output: 'typeof(foo)',
      options: [
        { words: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'typeof' },
        },
      ],
    },
    {
      code: 'typeof[foo]',
      output: 'typeof [foo]',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'typeof' },
        },
      ],
    },
    {
      code: 'typeof [foo]',
      output: 'typeof[foo]',
      options: [
        { words: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'typeof' },
        },
      ],
    },
    {
      code: 'typeof{foo:true}',
      output: 'typeof {foo:true}',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'typeof' },
        },
      ],
    },
    {
      code: 'typeof {foo:true}',
      output: 'typeof{foo:true}',
      options: [
        { words: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'typeof' },
        },
      ],
    },
    {
      code: 'typeof!foo',
      output: 'typeof !foo',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'typeof' },
        },
      ],
    },

    {
      code: 'void(0);',
      output: 'void (0);',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'void' },
        },
      ],
    },
    {
      code: 'void(foo);',
      output: 'void (foo);',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'void' },
        },
      ],
    },
    {
      code: 'void[foo];',
      output: 'void [foo];',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'void' },
        },
      ],
    },
    {
      code: 'void{a:0};',
      output: 'void {a:0};',
      options: [
        { words: true },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'void' },
        },
      ],
    },
    {
      code: 'void (foo)',
      output: 'void(foo)',
      options: [
        { words: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'void' },
        },
      ],
    },
    {
      code: 'void [foo]',
      output: 'void[foo]',
      options: [
        { words: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'void' },
        },
      ],
    },

    {
      code: '! foo',
      output: '!foo',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '!' },
        },
      ],
    },
    {
      code: '!foo',
      output: '! foo',
      options: [
        { nonwords: true },
      ],
      errors: [
        {
          messageId: 'requireAfter',
          data: { operator: '!' },
        },
      ],
    },

    {
      code: '!! foo',
      output: '!!foo',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '!' },
          line: 1,
          column: 2,
        },
      ],
    },
    {
      code: '!!foo',
      output: '!! foo',
      options: [
        { nonwords: true },
      ],
      errors: [
        {
          messageId: 'requireAfter',
          data: { operator: '!' },
          line: 1,
          column: 2,
        },
      ],
    },

    {
      code: '- 1',
      output: '-1',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '-' },
        },
      ],
    },
    {
      code: '-1',
      output: '- 1',
      options: [
        { nonwords: true },
      ],
      errors: [
        {
          messageId: 'requireAfter',
          data: { operator: '-' },
        },
      ],
    },

    {
      code: 'foo++',
      output: 'foo ++',
      options: [
        { nonwords: true },
      ],
      errors: [
        {
          messageId: 'requireBefore',
          data: { operator: '++' },
        },
      ],
    },
    {
      code: 'foo ++',
      output: 'foo++',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedBefore',
          data: { operator: '++' },
        },
      ],
    },
    {
      code: '++ foo',
      output: '++foo',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '++' },
        },
      ],
    },
    {
      code: '++foo',
      output: '++ foo',
      options: [
        { nonwords: true },
      ],
      errors: [
        {
          messageId: 'requireAfter',
          data: { operator: '++' },
        },
      ],
    },
    {
      code: 'foo .bar++',
      output: 'foo .bar ++',
      options: [
        { nonwords: true },
      ],
      errors: [
        {
          messageId: 'requireBefore',
          data: { operator: '++' },
        },
      ],
    },
    {
      code: 'foo.bar --',
      output: 'foo.bar--',
      errors: [
        {
          messageId: 'unexpectedBefore',
          data: { operator: '--' },
        },
      ],
    },
    {
      code: '+ +foo',
      output: null,
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '+' },
        },
      ],
    },
    {
      code: '+ ++foo',
      output: null,
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '+' },
        },
      ],
    },
    {
      code: '- -foo',
      output: null,
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '-' },
        },
      ],
    },
    {
      code: '- --foo',
      output: null,
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '-' },
        },
      ],
    },
    {
      code: '+ -foo',
      output: '+-foo',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '+' },
        },
      ],
    },
    {
      code: 'function *foo() { yield(0) }',
      output: 'function *foo() { yield (0) }',
      parserOptions: { ecmaVersion: 6 },
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'yield' },
          line: 1,
          column: 19,
        },
      ],
    },
    {
      code: 'function *foo() { yield (0) }',
      output: 'function *foo() { yield(0) }',
      options: [
        { words: false },
      ],
      parserOptions: { ecmaVersion: 6 },
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'yield' },
          line: 1,
          column: 19,
        },
      ],
    },
    {
      code: 'function *foo() { yield+0 }',
      output: 'function *foo() { yield +0 }',
      parserOptions: { ecmaVersion: 6 },
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'yield' },
          line: 1,
          column: 19,
        },
      ],
    },
    {
      code: 'foo++',
      output: 'foo ++',
      options: [
        {
          nonwords: true,
          overrides: { '++': true },
        },
      ],
      errors: [
        {
          messageId: 'requireBefore',
          data: { operator: '++' },
        },
      ],
    },
    {
      code: 'foo++',
      output: 'foo ++',
      options: [
        {
          nonwords: false,
          overrides: { '++': true },
        },
      ],
      errors: [
        {
          messageId: 'requireBefore',
          data: { operator: '++' },
        },
      ],
    },
    {
      code: '++foo',
      output: '++ foo',
      options: [
        {
          nonwords: true,
          overrides: { '++': true },
        },
      ],
      errors: [
        {
          messageId: 'requireAfter',
          data: { operator: '++' },
        },
      ],
    },
    {
      code: '++foo',
      output: '++ foo',
      options: [
        {
          nonwords: false,
          overrides: { '++': true },
        },
      ],
      errors: [
        {
          messageId: 'requireAfter',
          data: { operator: '++' },
        },
      ],
    },
    {
      code: '!foo',
      output: '! foo',
      options: [
        {
          nonwords: true,
          overrides: { '!': true },
        },
      ],
      errors: [
        {
          messageId: 'requireAfter',
          data: { operator: '!' },
        },
      ],
    },
    {
      code: '!foo',
      output: '! foo',
      options: [
        {
          nonwords: false,
          overrides: { '!': true },
        },
      ],
      errors: [
        {
          messageId: 'requireAfter',
          data: { operator: '!' },
        },
      ],
    },
    {
      code: 'new(Foo)',
      output: 'new (Foo)',
      options: [
        {
          words: true,
          overrides: { new: true },
        },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'new' },
        },
      ],
    },
    {
      code: 'new(Foo)',
      output: 'new (Foo)',
      options: [
        {
          words: false,
          overrides: { new: true },
        },
      ],
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'new' },
        },
      ],
    },
    {
      code: 'function *foo() { yield(0) }',
      output: 'function *foo() { yield (0) }',
      options: [
        {
          words: true,
          overrides: { yield: true },
        },
      ],
      parserOptions: { ecmaVersion: 6 },
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'yield' },
          line: 1,
          column: 19,
        },
      ],
    },
    {
      code: 'function *foo() { yield(0) }',
      output: 'function *foo() { yield (0) }',
      options: [
        {
          words: false,
          overrides: { yield: true },
        },
      ],
      parserOptions: { ecmaVersion: 6 },
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'yield' },
          line: 1,
          column: 19,
        },
      ],
    },
    {
      code: 'async function foo() { await{foo: \'bar\'} }',
      output: 'async function foo() { await {foo: \'bar\'} }',
      parserOptions: { ecmaVersion: 8 },
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'await' },
          line: 1,
          column: 24,
        },
      ],
    },
    {
      code: 'async function foo() { await{baz: \'qux\'} }',
      output: 'async function foo() { await {baz: \'qux\'} }',
      options: [
        {
          words: false,
          overrides: { await: true },
        },
      ],
      parserOptions: { ecmaVersion: 8 },
      errors: [
        {
          messageId: 'requireAfterWord',
          data: { word: 'await' },
          line: 1,
          column: 24,
        },
      ],
    },
    {
      code: 'async function foo() { await {foo: 1} }',
      output: 'async function foo() { await{foo: 1} }',
      options: [
        { words: false },
      ],
      parserOptions: { ecmaVersion: 8 },
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'await' },
          line: 1,
          column: 24,
        },
      ],
    },
    {
      code: 'async function foo() { await {bar: 2} }',
      output: 'async function foo() { await{bar: 2} }',
      options: [
        {
          words: true,
          overrides: { await: false },
        },
      ],
      parserOptions: { ecmaVersion: 8 },
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'await' },
          line: 1,
          column: 24,
        },
      ],
    },
    {
      code: 'class C { #x; *foo(bar) { yield #x in bar; } }',
      output: 'class C { #x; *foo(bar) { yield#x in bar; } }',
      options: [
        { words: false },
      ],
      parserOptions: { ecmaVersion: 2022 },
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'yield' },
          line: 1,
          column: 27,
        },
      ],
    },
    {
      code: 'const w = func()!',
      output: 'const w = func() !',
      options: [
        {
          nonwords: false,
          overrides: { '!': true },
        },
      ],
      errors: [
        {
          messageId: 'requireBefore',
          data: { operator: '!' },
        },
      ],
    },
    {
      code: 'a  !  .b  !  .c',
      output: 'a!  .b!  .c',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedBefore',
          data: { operator: '!' },
        },
        {
          messageId: 'unexpectedBefore',
          data: { operator: '!' },
        },
      ],
    },
    {
      code: 'a!',
      output: 'a !',
      options: [
        {
          nonwords: false,
          overrides: { 'ts-non-null': true },
        },
      ],
      errors: [
        {
          messageId: 'requireBefore',
          data: { operator: '!' },
        },
      ],
    },
    {
      code: 'a !',
      output: 'a!',
      options: [
        {
          nonwords: true,
          overrides: { 'ts-non-null': false },
        },
      ],
      errors: [
        {
          messageId: 'unexpectedBefore',
          data: { operator: '!' },
        },
      ],
    },
    // Comments between the operator and operand are kept.
    {
      code: 'x = - /* c */ a',
      output: 'x = -/* c */a',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '-' },
        },
      ],
    },
    {
      code: 'x = ! /* c */ a',
      output: 'x = !/* c */a',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '!' },
        },
      ],
    },
    {
      code: 'x = ++ /* c */ a',
      output: 'x = ++/* c */a',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '++' },
        },
      ],
    },
    {
      code: 'x = a /* c */ ++',
      output: 'x = a/* c */++',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedBefore',
          data: { operator: '++' },
        },
      ],
    },
    {
      code: 'x = - // c\n a',
      output: null,
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '-' },
        },
      ],
    },
    {
      code: 'x = - /* a */ /* b */ a',
      output: 'x = -/* a *//* b */a',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '-' },
        },
      ],
    },
    {
      code: 'x = - /* c */ -a',
      output: 'x = -/* c */-a',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfter',
          data: { operator: '-' },
        },
      ],
    },
    {
      code: 'x = a /* c */ !',
      output: 'x = a/* c */!',
      options: [
        { nonwords: false },
      ],
      errors: [
        {
          messageId: 'unexpectedBefore',
          data: { operator: '!' },
        },
      ],
    },
    {
      code: 'delete /* c */ (foo.bar)',
      output: 'delete/* c */(foo.bar)',
      options: [
        { words: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'delete' },
        },
      ],
    },
    {
      code: 'delete // c\n (foo.bar)',
      output: null,
      options: [
        { words: false },
      ],
      errors: [
        {
          messageId: 'unexpectedAfterWord',
          data: { word: 'delete' },
        },
      ],
    },
  ],
})
