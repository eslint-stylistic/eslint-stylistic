import type { MessageIds, RuleOptions } from './types'
import { $, run } from '#test'
import rule from './key-spacing'

run<RuleOptions, MessageIds>({
  name: 'key-spacing',
  rule,
  valid: [
    // non-applicable
    {
      code: $`
        interface X {
          x:
            | number
            | string;
        }
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          x:
            | number
            | string;
        }
      `,
      options: [{}],
    },
    {
      code: $`
        interface X {
          abcdef: string;
          x:
            | number
            | string;
          defgh: string;
        }
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          x:
            | number; abcd: string;
        }
      `,
      options: [
        { align: 'value' },
      ],
    },
    // align: value
    {
      code: $`
        interface X {
          a:   number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          "a:b": number;
          abcde: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        let x: {
          a:   number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        let x: {
          a:   number;
          "𐌘": string;
          [𐌘]: Date;
          "🌷": "bar", // 2 code points
          "🎁": "baz", // 2 code points
          "🇮🇳": "qux", // 4 code points
          "🏳️‍🌈": "xyz", // 6 code points
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          a: number;
          abc: string; c: number;
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          a: number;
          abc: string; c: number; de: boolean;
          abcef: number;
        };
      `,
      options: [
        { align: 'colon' },
      ],
    },
    {
      code: $`
        interface X {
          a    : number;
          abc;
          abcef: number;
        };
      `,
      options: [
        { align: 'colon' },
      ],
    },
    {
      code: $`
        interface X {
          a?:  number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          a:   number;
          // Some comment
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          a:   number;
          // Some comment
          // on multiple lines
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          a:   number;
          /**
           * Some comment
           * on multiple lines
           */
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          a:   number;
          /**
           * Doc comment
          */
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          a: number;
        
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        class X {
          a:   number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        class X {
          a?:  number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        class X {
          x:     number;
          z = 1;
          xbcef: number;
          }
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        class X {
          a: number;
        
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        type X = {
          a:   number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        type X = {
          a: number;
        
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        type X = {
          a :  number;
          abc: string
        };
      `,
      options: [
        { align: 'value', mode: 'minimum' },
      ],
    },
    {
      code: $`
        type X = {
          a :  number;
          abc: string
        };
      `,
      options: [
        {
          align: {
            on: 'value',
            mode: 'minimum',
            beforeColon: false,
            afterColon: true,
          },
        },
      ],
    },
    {
      code: $`
        interface X {
          a:    number;
          prop: {
            abc: number;
            a:   number;
          };
          abc: string
        }
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        class X {
          a:    number;
          prop: {
            abc: number;
            a:   number;
          };
          abc: string
          x = 1;
          d:   number;
          z:   number = 1;
          ef:  string;
        }
      `,
      options: [
        { align: 'value' },
      ],
    },
    // comment before the colon
    {
      code: $`
        interface X {
          a /* comment */: string;
          b? /* comment */: string;
          [key: string] /* comment */: string;
        }
      `,
    },
    {
      code: $`
        class X {
          a /* comment */: string;
          b! /* comment */: string;
        }
      `,
    },
    // colon on the line after the key
    {
      code: $`
        interface X {
          a // comment
            : string;
          b
            : string;
        }
      `,
    },
    {
      code: $`
        interface X {
          a // comment
            : string;
          abc: number;
        }
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          a // comment
            : string;
          abc: number;
        }
      `,
      options: [
        { align: 'colon' },
      ],
    },
    {
      code: $`
        interface X {
          a // very long comment
            : string; method(): void;
          b:      number;
          abcdef: boolean;
        }
      `,
      options: [
        { align: 'value' },
      ],
    },
    {
      code: $`
        interface X {
          a // very long comment
            : string; method(): void;
          b     : number;
          abcdef: boolean;
        }
      `,
      options: [
        { align: 'colon' },
      ],
    },
    // align: colon
    {
      code: $`
        interface X {
          a  : number;
          abc: string
        };
      `,
      options: [
        { align: 'colon' },
      ],
    },
    {
      code: $`
        interface X {
          a  :number;
          abc:string
        };
      `,
      options: [
        { align: 'colon', afterColon: false },
      ],
    },
    {
      code: $`
        interface X {
          a  :   number;
          abc: string
        };
      `,
      options: [
        { align: 'colon', mode: 'minimum' },
      ],
    },
    // no align
    {
      code: $`
        interface X {
          a: number;
          abc: string
        };
      `,
      options: [{}],
    },
    {
      code: $`
        interface X {
          a : number;
          abc : string
        };
      `,
      options: [
        { beforeColon: true },
      ],
    },
    // singleLine / multiLine
    {
      code: $`
        interface X {
          a : number;
          abc : string
        };
      `,
      options: [
        {
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: { beforeColon: true, afterColon: true },
        },
      ],
    },
    {
      code: $`
        interface X {
          a :   number;
          abc : string
        };
      `,
      options: [
        {
          align: { on: 'value', beforeColon: true, afterColon: true },
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: { beforeColon: false, afterColon: false },
        },
      ],
    },
    {
      code: $`
        interface X {
          a   : number;
          abc : string
        };
      `,
      options: [
        {
          align: { beforeColon: true, afterColon: true }, // defaults to 'colon'
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: { beforeColon: false, afterColon: false },
        },
      ],
    },
    {
      code: $`
        interface X {
          a :   number;
          abc : string
        };
      `,
      options: [
        {
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: { beforeColon: true, afterColon: true, align: 'value' },
        },
      ],
    },
    {
      code: $`
        interface X {
          a   : number;
          abc : string
        };
      `,
      options: [
        {
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: {
            beforeColon: true,
            afterColon: true,
            align: {
              on: 'colon',
              mode: 'strict',
              afterColon: true,
              beforeColon: true,
            },
          },
        },
      ],
    },
    {
      code: $`
        interface X {
          a   : number;
          abc : string
        };
      `,
      options: [
        {
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: {
            beforeColon: true,
            afterColon: true,
            align: {
              mode: 'strict',
              afterColon: true,
              beforeColon: true,
            },
          },
        },
      ],
    },
    {
      code: $`
        interface X {
          a   : number;
          abc : string
        };
      `,
      options: [
        {
          beforeColon: true,
          afterColon: true,
          align: {
            on: 'colon',
            mode: 'strict',
            afterColon: true,
            beforeColon: true,
          },
        },
      ],
    },
    {
      code: $`
        interface X {
          a   : number;
          abc : string
        };
      `,
      options: [
        {
          beforeColon: true,
          afterColon: true,
          align: {
            mode: 'strict',
            afterColon: true,
            beforeColon: true,
          },
        },
      ],
    },
    {
      code: $`
        interface X {
          a  : number;
          abc: string
        
          xadzd : number;
        };
      `,
      options: [
        {
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: {
            beforeColon: true,
            afterColon: true,
            align: {
              on: 'colon',
              mode: 'strict',
              afterColon: true,
              beforeColon: false,
            },
          },
        },
      ],
    },
    {
      code: $`
        interface X {
          a  : number;
          abc: string
        
          xadzd : number;
        };
      `,
      options: [
        {
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: {
            beforeColon: true,
            afterColon: true,
            mode: 'strict',
            align: {
              on: 'colon',
              afterColon: true,
              beforeColon: false,
            },
          },
        },
      ],
    },
    {
      code: $`
        interface X {
          a  :    number;
          abc: string
        
          xadzd :    number;
        };
      `,
      options: [
        {
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: {
            beforeColon: true,
            afterColon: true,
            mode: 'minimum',
            align: {
              on: 'colon',
              afterColon: true,
              beforeColon: false,
            },
          },
        },
      ],
    },
    {
      code: $`
        interface X { a:number; abc:string; };
      `,
      options: [
        {
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: { beforeColon: true, afterColon: true },
        },
      ],
    },
    {
      code: $`
        class Foo {
          a: (b)
        }
      `,
    },
    {
      code: $`
        interface Foo {
          a: (b)
        }
      `,
    },
    {
      code: $`
        class Foo {
          a: /** comment */ b
        }
      `,
    },
    {
      code: $`
        class Foo {
          a: (     b)
        }
      `,
    },
    {
      code: $`
        class Foo { a: (b) }
      `,
    },
    {
      code: $`
        class Foo {
          a?: (string | number)
        }
      `,
    },
    {
      code: $`
        type X = {
          a :number;
          b: string;
          c :string;
        };
      `,
      options: [
        {
          ignoredNodes: ['TSTypeLiteral'],
        },
      ],
    },
    {
      code: $`
        interface X {
          a :number;
          b: string;
          c :string;
        };
      `,
      options: [
        {
          ignoredNodes: ['TSInterfaceBody'],
        },
      ],
    },
    {
      code: $`
        class X {
          a :number;
          b: string;
          c :string;
        };
      `,
      options: [
        {
          ignoredNodes: ['ClassBody'],
        },
      ],
    },
    {
      code: $`
        type X = {
          a: number;
          abc: string
        };
      `,
      options: [
        {
          align: 'value',
          ignoredNodes: ['TSTypeLiteral'],
        },
      ],
    },
    {
      code: $`
        interface X {
          a: number;
          abc: string
        };
      `,
      options: [
        {
          align: 'value',
          ignoredNodes: ['TSInterfaceBody'],
        },
      ],
    },
    {
      code: $`
        class X {
          a: number;
          abc: string
        };
      `,
      options: [
        {
          align: 'value',
          ignoredNodes: ['ClassBody'],
        },
      ],
    },
  ],
  invalid: [
    // align: value
    {
      code: $`
        interface X {
          a: number;
          abc: string
        };
      `,
      output: $`
        interface X {
          a:   number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        interface X {
          a: number;
          "a:c": string
        };
      `,
      output: $`
        interface X {
          a:     number;
          "a:c": string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        let x: {
          a: number;
          abc: string
        };
      `,
      output: $`
        let x: {
          a:   number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        let x: {
          a: number;
          abc: string
        };
      `,
      output: $`
        let x: {
          a:   number;
          abc: string
        };
      `,
      options: [
        {
          align: { on: 'value' },
        },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        let x: {
          a: number;
          "🌷": "bar", // 2 code points
          "🎁": "baz", // 2 code points
          "🇮🇳": "qux", // 4 code points
          "🏳️‍🌈": "xyz", // 6 code points
          [𐌘]: string
          "𐌘": string
        };
      `,
      output: $`
        let x: {
          a:   number;
          "🌷": "bar", // 2 code points
          "🎁": "baz", // 2 code points
          "🇮🇳": "qux", // 4 code points
          "🏳️‍🌈": "xyz", // 6 code points
          [𐌘]: string
          "𐌘": string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        class X {
          a: number;
          abc: string
        };
      `,
      output: $`
        class X {
          a:   number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        class X {
          a: number;
          abc: string
        };
      `,
      output: $`
        class X {
          a:   number;
          abc: string
        };
      `,
      options: [
        { align: 'value', mode: 'minimum' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      // align: value — the opening paren of a parenthesized value is the
      // alignment anchor and must survive the autofix. Before the fix the rule
      // anchored on the inner type and the autofix deleted the `(`, emitting
      // something like `aaa: 123);`. See #189.
      code: $`
        interface X {
          b: 7;
          aaa: (123);
        }
      `,
      output: $`
        interface X {
          b:   7;
          aaa: (123);
        }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      // align: value — a comment before the value is the alignment anchor
      code: $`
        interface X {
          a: /* comment */ string;
          abcdef: number;
        }
      `,
      output: $`
        interface X {
          a:      /* comment */ string;
          abcdef: number;
        }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      // align: value — a comment before the colon is part of the key
      code: $`
        interface X {
          a /* comment */: string;
          abcdef: number;
        }
      `,
      output: $`
        interface X {
          a /* comment */: string;
          abcdef:          number;
        }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      // align: colon — a comment before the colon is part of the key
      code: $`
        interface X {
          a /* comment */: string;
          abcdef: number;
        }
      `,
      output: $`
        interface X {
          a /* comment */: string;
          abcdef         : number;
        }
      `,
      options: [
        { align: 'colon' },
      ],
      errors: [
        { messageId: 'missingKey' },
      ],
    },
    {
      code: $`
        interface X {
          a /* comment */ : string;
          b? /* comment */ : string;
          [key: string] /* comment */ : string;
        }
      `,
      output: $`
        interface X {
          a /* comment */: string;
          b? /* comment */: string;
          [key: string] /* comment */: string;
        }
      `,
      errors: [
        { messageId: 'extraKey' },
        { messageId: 'extraKey' },
        { messageId: 'extraKey' },
      ],
    },
    {
      code: $`
        class X {
          a/* comment */: string;
        }
      `,
      output: $`
        class X {
          a/* comment */ : string;
        }
      `,
      options: [
        { beforeColon: true },
      ],
      errors: [
        { messageId: 'missingKey' },
      ],
    },
    {
      code: $`
        interface X {
          a // very long comment
            :   string; method(): void;
          b:      number;
          abcdef: boolean;
        }
      `,
      output: $`
        interface X {
          a // very long comment
            : string; method(): void;
          b:      number;
          abcdef: boolean;
        }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'extraValue' },
      ],
    },
    {
      // align: value — parenthesized value is aligned from its opening paren
      // alongside a longer non-parenthesized sibling. See #189.
      code: $`
        interface X {
          aaa: 7;
          b: (123);
        }
      `,
      output: $`
        interface X {
          aaa: 7;
          b:   (123);
        }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        class X {
          a: number;
          b;
          abc: string
        };
      `,
      output: $`
        class X {
          a:   number;
          b;
          abc: string
        };
      `,
      options: [
        { align: 'value', mode: 'minimum' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        type X = {
          a: number;
          abc: string
        };
      `,
      output: $`
        type X = {
          a:   number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        interface X {
          a:   number;
          abc:  string
        };
      `,
      output: $`
        interface X {
          a:   number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        class X {
          a:   number;
          abc:  string
        };
      `,
      output: $`
        class X {
          a:   number;
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        class X {
          x:   number;
          z = 1;
          xbcef: number;
          }
      `,
      output: $`
        class X {
          x:     number;
          z = 1;
          xbcef: number;
          }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        interface X {
          a:   number;
        
          abc     : string
        };
      `,
      output: $`
        interface X {
          a: number;
        
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'extraValue' },
        { messageId: 'extraKey' },
      ],
    },
    {
      code: $`
        class X {
          a:   number;
        
          abc     : string
        };
      `,
      output: $`
        class X {
          a: number;
        
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'extraValue' },
        { messageId: 'extraKey' },
      ],
    },
    {
      code: $`
        interface X {
          a:   number;
          // Some comment
        
          // interrupted in the middle
          abc: string
        };
      `,
      output: $`
        interface X {
          a: number;
          // Some comment
        
          // interrupted in the middle
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        interface X {
          a:   number;
          /**
           * Multiline comment
           */
        
          /** interrupted in the middle */
          abc: string
        };
      `,
      output: $`
        interface X {
          a: number;
          /**
           * Multiline comment
           */
        
          /** interrupted in the middle */
          abc: string
        };
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        interface X {
          a:   number;
          prop: {
            abc: number;
            a:   number;
          },
          abc: string
        }
      `,
      output: $`
        interface X {
          a:    number;
          prop: {
            abc: number;
            a:   number;
          },
          abc: string
        }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        interface X {
          a:    number;
          prop: {
            abc: number;
            a:  number;
          },
          abc: string
        }
      `,
      output: $`
        interface X {
          a:    number;
          prop: {
            abc: number;
            a:   number;
          },
          abc: string
        }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        interface X {
          a:    number;
          prop: {
            abc: number;
            a:   number;
          },
          abc:  string
        }
      `,
      output: $`
        interface X {
          a:    number;
          prop: {
            abc: number;
            a:   number;
          },
          abc: string
        }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        class X {
          a:      number;
          prop: {
            abc: number;
            a?: number;
          };
          abc: string;
          x = 1;
          d: number;
          z:  number = 1;
          ef: string;
        }
      `,
      output: $`
        class X {
          a:    number;
          prop: {
            abc: number;
            a?:  number;
          };
          abc: string;
          x = 1;
          d:   number;
          z:   number = 1;
          ef:  string;
        }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'extraValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
      ],
    },
    // align: colon
    {
      code: $`
        interface X {
          a   : number;
          abc: string
        };
      `,
      output: $`
        interface X {
          a  : number;
          abc: string
        };
      `,
      options: [
        { align: 'colon' },
      ],
      errors: [
        { messageId: 'extraKey' },
      ],
    },
    {
      code: $`
        interface X {
          a   : number;
          abc: string
        };
      `,
      output: $`
        interface X {
          a  : number;
          abc: string
        };
      `,
      options: [
        {
          align: { on: 'colon' },
        },
      ],
      errors: [
        { messageId: 'extraKey' },
      ],
    },
    {
      code: $`
        interface X {
          a   : number;
          abc: string
        };
      `,
      output: $`
        interface X {
          a   : number;
          abc : string
        };
      `,
      options: [
        { align: 'colon', beforeColon: true, afterColon: true },
      ],
      errors: [
        { messageId: 'missingKey' },
      ],
    },
    // no align
    {
      code: $`
        interface X {
          [x: number]:  string;
        }
      `,
      output: $`
        interface X {
          [x: number]: string;
        }
      `,
      errors: [
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        interface X {
          [x: number]:string;
        }
      `,
      output: $`
        interface X {
          [x: number]: string;
        }
      `,
      errors: [
        { messageId: 'missingValue' },
      ],
    },
    // singleLine / multiLine
    {
      code: $`
        interface X {
          a:number;
          abc:string
        };
      `,
      output: $`
        interface X {
          a : number;
          abc : string
        };
      `,
      options: [
        {
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: { beforeColon: true, afterColon: true },
        },
      ],
      errors: [
        { messageId: 'missingKey' },
        { messageId: 'missingValue' },
        { messageId: 'missingKey' },
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        interface X { a : number; abc : string; };
      `,
      output: $`
        interface X { a:number; abc:string; };
      `,
      options: [
        {
          singleLine: { beforeColon: false, afterColon: false },
          multiLine: { beforeColon: true, afterColon: true },
        },
      ],
      errors: [
        { messageId: 'extraKey' },
        { messageId: 'extraValue' },
        { messageId: 'extraKey' },
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        interface X { a : number; abc : string; };
      `,
      output: $`
        interface X { a: number; abc: string; };
      `,
      options: [
        {
          singleLine: { beforeColon: false, afterColon: true },
          multiLine: { beforeColon: true, afterColon: true },
        },
      ],
      errors: [
        { messageId: 'extraKey' },
        { messageId: 'extraKey' },
      ],
    },
    {
      code: $`
        interface X { a:number; abc:string; };
      `,
      output: $`
        interface X { a : number; abc : string; };
      `,
      options: [
        {
          singleLine: { beforeColon: true, afterColon: true, mode: 'strict' },
          multiLine: { beforeColon: true, afterColon: true },
        },
      ],
      errors: [
        { messageId: 'missingKey' },
        { messageId: 'missingValue' },
        { messageId: 'missingKey' },
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        interface X { a:number; abc:   string; };
      `,
      output: $`
        interface X { a : number; abc :   string; };
      `,
      options: [
        {
          singleLine: { beforeColon: true, afterColon: true, mode: 'minimum' },
          multiLine: { beforeColon: true, afterColon: true },
        },
      ],
      errors: [
        { messageId: 'missingKey' },
        { messageId: 'missingValue' },
        { messageId: 'missingKey' },
      ],
    },
    {
      code: $`
        interface X { a : number; abc : string; };
      `,
      output: $`
        interface X { a:number; abc:string; };
      `,
      options: [
        {
          beforeColon: false,
          afterColon: false,
        },
      ],
      errors: [
        { messageId: 'extraKey' },
        { messageId: 'extraValue' },
        { messageId: 'extraKey' },
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        interface X { a:number; abc:string; };
      `,
      output: $`
        interface X { a : number; abc : string; };
      `,
      options: [
        {
          beforeColon: true,
          afterColon: true,
          mode: 'strict',
        },
      ],
      errors: [
        { messageId: 'missingKey' },
        { messageId: 'missingValue' },
        { messageId: 'missingKey' },
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        type Wacky = {
            a: number;
            b: string;
            agc: number;
            middle: Date | {
                inner: {
                    a: boolean;
                    bc: boolean;
                    "🌷": "rose";
                }
                [x: number]: string;
                abc: boolean;
            }
        } & {
            a: "string";
            abc: number;
        }
      `,
      output: $`
        type Wacky = {
            a:      number;
            b:      string;
            agc:    number;
            middle: Date | {
                inner: {
                    a:   boolean;
                    bc:  boolean;
                    "🌷": "rose";
                }
                [x: number]: string;
                abc:         boolean;
            }
        } & {
            a:   "string";
            abc: number;
        }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        class Wacky {
            a: number;
            b?: string;
            public z: number;
            abc = 10;
            private override xy: number;
            static x = "test";
            static abcdef: number = 1;
            get fn(): number { return 0; };
            inter: number;
            get fn2(): number {
              return 1;
            };
            agc: number;
            middle: Date | {
                inner: {
                    a: boolean;
                    bc: boolean;
                    "🌷": "rose";
                }
                [x: number]: string;
                abc: boolean;
            }
        }
      `,
      output: $`
        class Wacky {
            a:                   number;
            b?:                  string;
            public z:            number;
            abc = 10;
            private override xy: number;
            static x = "test";
            static abcdef:       number = 1;
            get fn(): number { return 0; };
            inter:               number;
            get fn2(): number {
              return 1;
            };
            agc:    number;
            middle: Date | {
                inner: {
                    a:   boolean;
                    bc:  boolean;
                    "🌷": "rose";
                }
                [x: number]: string;
                abc:         boolean;
            }
        }
      `,
      options: [
        { align: 'value' },
      ],
      errors: [
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        class Foo {
          a:  (b)
        }
      `,
      output: $`
        class Foo {
          a: (b)
        }
      `,
      errors: [
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        interface Foo {
          a:  (b)
        }
      `,
      output: $`
        interface Foo {
          a: (b)
        }
      `,
      errors: [
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        class Foo {
          a:  /** comment */ b
        }
      `,
      output: $`
        class Foo {
          a: /** comment */ b
        }
      `,
      errors: [
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        class Foo {
          a:    (     b)
        }
      `,
      output: $`
        class Foo {
          a: (     b)
        }
      `,
      errors: [
        { messageId: 'extraValue' },
      ],
    },
    {
      code: $`
        interface X { a:(number); };
      `,
      output: $`
        interface X { a : (number); };
      `,
      options: [
        {
          singleLine: { beforeColon: true, afterColon: true, mode: 'strict' },
          multiLine: { beforeColon: true, afterColon: true },
        },
      ],
      errors: [
        { messageId: 'missingKey' },
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        interface X { a:/** comment */ number; };
      `,
      output: $`
        interface X { a : /** comment */ number; };
      `,
      options: [
        {
          singleLine: { beforeColon: true, afterColon: true, mode: 'strict' },
          multiLine: { beforeColon: true, afterColon: true },
        },
      ],
      errors: [
        { messageId: 'missingKey' },
        { messageId: 'missingValue' },
      ],
    },
    {
      code: $`
        class Foo {
          a:    (string | number)
        }
      `,
      output: $`
        class Foo {
          a: (string | number)
        }
      `,
      errors: [
        { messageId: 'extraValue' },
      ],
    },
  ],
})
