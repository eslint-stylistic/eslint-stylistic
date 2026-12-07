/**
 * @fileoverview enforce a particular style for multiline comments
 * @author Teddy Katz
 */
import type { MessageIds, RuleOptions } from './types'
import { $, run } from '#test'
import rule from './multiline-comment-style'

run<RuleOptions, MessageIds>({
  name: 'multiline-comment-style',
  rule,
  valid: [
    'var a = 1;',
    `
            /*
             * this is
             * a comment
             */
        `,
    `
            /**
             * this is
             * a JSDoc comment
             */
        `,
    `
            /*!
             * this is
             * an exclamation comment
             */
        `,
    `
            /*! this is a single line exclamation comment */
        `,
    `
            /* eslint semi: [
              "error"
            ] */
        `,
    `
            /* oxlint-disable
              no-console,
              no-debugger
            */
        `,
    {
      code: $`
        // why oxlint is disabled here
        // oxlint-disable-next-line no-console
        console.log(1);
      `,
      options: ['starred-block'],
    },
    `
            // this is a single-line comment
        `,
    `
            /* foo */
        `,
    `
            // this is a comment
            foo();
            // this is another comment
        `,
    `
            /*
             * Function overview
             * ...
             */

            // Step 1: Do the first thing
            foo();
        `,
    `
            /*
             * Function overview
             * ...
             */

            /*
             * Step 1: Do the first thing.
             * The first thing is foo().
             */
            foo();
        `,
    '\t\t/**\n\t\t * this comment\n\t\t * is tab-aligned\n\t\t */',

    '/**\r\n * this comment\r\n * uses windows linebreaks\r\n */',

    '/**\u2029 * this comment\u2029 * uses paragraph separators\u2029 */',

    `
            foo(/* this is an
                inline comment */);
        `,

    `
            // The following line comment
            // contains '*/'.
        `,
    {
      code: `
                // The following line comment
                // contains '*/'.
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /*
                 * this is
                 * a comment
                 */
            `,
      options: ['starred-block'],
    },
    {
      code: `
                /**
                 * this is
                 * a JSDoc comment
                 */
            `,
      options: ['starred-block'],
    },
    {
      code: `
                /* eslint semi: [
                  "error"
                ] */
            `,
      options: ['starred-block'],
    },
    {
      code: `
                // this is a single-line comment
            `,
      options: ['starred-block'],
    },
    {
      code: `
                /* foo */
            `,
      options: ['starred-block'],
    },
    {
      code: `
                /*
                 * foo
                 */
            `,
      options: ['starred-block'],
    },
    {
      code: `
                /* foo */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /*
                   foo */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /*
                   foo
                */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /*
              foo */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /*
            foo
        */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                // this is
                // a comment
            `,
      options: ['separate-lines'],
    },
    {
      code: `
                /* this is
                   a comment */ foo;
            `,
      options: ['separate-lines'],
    },
    // a JSDoc comment only needs the `/**` opener, whatever the indentation of its other lines
    {
      code: '/**\n* @type {number}\n */\nconst a = 1',
      options: ['separate-lines'],
    },
    {
      code: '/**\n* @type {number}\n */\nconst a = 1',
      options: ['bare-block'],
    },
    {
      code: '/**\n@type {number}\n*/\nconst a = 1',
      options: ['separate-lines'],
    },
    {
      code: '/**\n@type {number}\n*/\nconst a = 1',
      options: ['bare-block'],
    },
    {
      code: '/**\n\t* @type {number}\n\t*/\nconst a = 1',
      options: ['separate-lines'],
    },
    {
      code: '/**\n\t* @type {number}\n\t*/\nconst a = 1',
      options: ['bare-block'],
    },
    {
      code: `
                // a comment

                // another comment
            `,
      options: ['separate-lines'],
    },
    {
      code: `
                // a comment

                // another comment
            `,
      options: ['bare-block'],
    },
    {
      code: `
                // a comment

                // another comment
            `,
      options: ['starred-block'],
    },
    {
      code: `
                /* eslint semi: "error" */
            `,
      options: ['separate-lines'],
    },
    {
      code: `
                /**
                 * This is
                 * a JSDoc comment
                 */
            `,
      options: ['separate-lines'],
    },
    {
      code: `
                /**
                 * This is
                 * a JSDoc comment
                 */
            `,
      options: ['starred-block'],
    },
    {
      code: `
                /**
                 * This is
                 * a JSDoc comment
                 */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /*!
                 * This is
                 * an exclamation comment
                 */
            `,
      options: ['separate-lines'],
    },
    {
      code: `
                /*!
                 * This is
                 * an exclamation comment
                 */
            `,
      options: ['starred-block'],
    },
    {
      code: `
                /*!
                 * This is
                 * an exclamation comment
                 */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /* This is
                   a comment */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /* This is
                         a comment */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /* eslint semi: [
                    "error"
                ] */
            `,
      options: ['separate-lines'],
    },
    {
      code: `
                /* The value of 5
                 + 4 is 9, and the value of 5
                 * 4 is 20. */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /*
                 *    foo
                 *  bar
                 *   baz
                 * qux
                 */
            `,
      options: ['starred-block'],
    },
    {
      code: `
                /*    foo
                 *  bar
                 *   baz
                 * qux
                 */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /**
                 *    JSDoc blocks
                 *  are
                 *   ignored
                 * !
                 */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /**
                 *    JSDoc blocks
                 *  are
                 *   ignored
                 * !
                 */
            `,
      options: ['starred-block'],
    },
    {
      code: `
                /**
                 *    JSDoc blocks
                 *  are
                 *   ignored
                 * !
                 */
            `,
      options: ['separate-lines'],
    },
    {
      code: `
                /*!
                 *    Exclamation blocks
                 *  are
                 *   ignored
                 * !
                 */
            `,
      options: ['bare-block'],
    },
    {
      code: `
                /*!
                 *    Exclamation blocks
                 *  are
                 *   ignored
                 * !
                 */
            `,
      options: ['starred-block'],
    },
    {
      code: `
                /*!
                 *    Exclamation blocks
                 *  are
                 *   ignored
                 * !
                 */
            `,
      options: ['separate-lines'],
    },
    {
      code: `
                /*
                 * // a line comment
                 *some.code();
                 */
            `,
      options: ['starred-block'],
    },
    // https://github.com/eslint-stylistic/eslint-stylistic/issues/968
    {
      code: $`
        // djb2 algorithm
        let hash = 5381;
        for (let i = 0; i < view.length; i++) {
        
          // eslint-disable
          // hash * 33 + current byte -> truncate
          hash = (((hash << 5) + hash) + view[i]) | 0;
        }
      `,
      options: ['starred-block'],
    },
    // https://github.com/eslint-stylistic/eslint-stylistic/issues/970
    {
      code: $`
        // eslint-disable
        // @ts-nocheck
        
        import type { ESLint } from 'eslint';
      `,
      options: ['starred-block'],
    },
    // https://github.com/eslint-stylistic/eslint-stylistic/issues/917
    // TypeScript directive comments must be left untouched so they keep applying
    // to the code below them, instead of being merged into a block comment.
    {
      code: $`
        // @ts-expect-error TS(2322) some message
        foo();
      `,
      options: ['starred-block'],
    },
    {
      code: $`
        // @ts-ignore
        // @ts-expect-error
        // @ts-nocheck
        // @ts-check
        foo();
      `,
      options: ['starred-block'],
    },
    // https://github.com/eslint-stylistic/eslint-stylistic/issues/1287
    // Task markers and tool/editor directives must stay as line comments so
    // their consumers can recognize them.
    {
      code: $`
        // Cache the parsed config.
        // TODO: invalidate on file change
        const cache = new Map();
      `,
      options: ['bare-block'],
    },
    {
      code: $`
        // Parse the header.
        // FIXME: breaks on CRLF input
        const header = 1;
      `,
      options: ['bare-block'],
    },
    ...[
      'todo: lower-case marker',
      'cspell:disable-next-line',
      'biome-ignore lint/style: reason',
      '#region helpers',
      '#endregion helpers',
    ].map(marker => ({
      code: `// why this comment is needed\n// ${marker}\nfoo();`,
      options: ['bare-block'] as RuleOptions,
    })), // https://github.com/eslint-stylistic/eslint-stylistic/issues/1249
    // Tool directives must stay as line comments so their consumers can recognize them.
    {
      code: $`
        // keep this matrix laid out by hand
        // prettier-ignore
        const m = [
          1,0,0,
          0,1,0,
          0,0,1,
        ];
      `,
      options: ['starred-block'],
    },
    {
      code: $`
        // keep this matrix laid out by hand
        // oxfmt-ignore
        const m = [
          1,0,0,
          0,1,0,
          0,0,1,
        ];
      `,
      options: ['starred-block'],
    },
    ...[
      'v8 ignore next',
      'v8 ignore if -- @preserve',
      'v8 ignore start -- @preserve',
      'v8 ignore stop -- @preserve',
      'v8 ignore file -- @preserve',
      'c8 ignore next',
      'c8 ignore start',
      'c8 ignore stop',
      'node:coverage ignore next',
      'node:coverage disable',
      'node:coverage enable',
      'webpackChunkName: "chunk"',
      'webpackFetchPriority: "high"',
      'webpackMode: "lazy"',
      'webpackExports: ["default"]',
      'webpackInclude: /\\.json$/',
      'webpackExclude: /\\.noimport\\.json$/',
      'webpackPrefetch: true',
      'webpackPreload: true',
      'webpackIgnore: true',
    ].map(directive => ({
      code: `// why this directive is needed\n// ${directive}\nfoo();`,
      options: ['starred-block'] as RuleOptions,
    })),
    {
      code: $`
        let x = 5; // first number
        // second number
        let y = 10;
        
        console.log(x + y);
      `,
      options: ['starred-block'],
    },
    // https://github.com/eslint-stylistic/eslint-stylistic/issues/757#issuecomment-2784959442
    {
      code: $`
        /// <reference types="vite/client" />
        /// <reference path="./types.d.ts" />
        /// <reference lib="es2020" />
      `,
      options: ['starred-block'],
    },
  ],

  invalid: [
    {
      code: `
                // these are
                // line comments
            `,
      output: `
                /*
                 * these are
                 * line comments
                 */
            `,
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                //foo
                ///bar
            `,
      output: null,
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                // foo
                // bar

                // baz
                // qux
            `,
      output: `
                /*
                 * foo
                 * bar
                 */

                /*
                 * baz
                 * qux
                 */
            `,
      errors: [
        { messageId: 'expectedBlock', line: 2 },
        { messageId: 'expectedBlock', line: 5 },
      ],
    },
    {
      code: `
                //  foo
                // bar
                //    baz
                // qux
            `,
      output: `
                /*
                 *  foo
                 * bar
                 *    baz
                 * qux
                 */
            `,
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                //  foo
                //
                //    baz
                // qux
            `,
      output: `
                /*
                 *  foo
                 *
                 *    baz
                 * qux
                 */
            `,
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                //    foo
                     // bar
           //  baz
                // qux
            `,
      output: `
                /*
                 *    foo
                 * bar
                 *  baz
                 * qux
                 */
            `,
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                /* this block
                 * is missing a newline at the start
                 */
            `,
      output: `
                /*
                 * this block
                 * is missing a newline at the start
                 */
            `,
      errors: [
        { messageId: 'startNewline', line: 2 },
      ],
    },
    {
      code: `
                /** this JSDoc comment
                 * is missing a newline at the start
                 */
            `,
      output: `
                /**
                 * this JSDoc comment
                 * is missing a newline at the start
                 */
            `,
      errors: [
        { messageId: 'startNewline', line: 2 },
      ],
    },
    {
      code: `
                /*! this Exclamation comment
                 * is missing a newline
                 * at the start
                 */
            `,
      output: `
                /*!
                 * this Exclamation comment
                 * is missing a newline
                 * at the start
                 */
            `,
      errors: [
        { messageId: 'startNewline', line: 2 },
      ],
    },
    {
      code: `
                /*! this Exclamation comment is missing a newline at the start
                 */
            `,
      output: `
                /*!
                 * this Exclamation comment is missing a newline at the start
                 */
            `,
      errors: [
        { messageId: 'startNewline', line: 2 },
      ],
    },
    {
      code: `
                /*
                 * this block
                 * is missing a newline at the end*/
            `,
      output: `
                /*
                 * this block
                 * is missing a newline at the end
                 */
            `,
      errors: [
        { messageId: 'endNewline', line: 4 },
      ],
    },
    {
      code: `
                /*
                 * the following line
                   is missing a '*' at the start
                 */
            `,
      output: `
                /*
                 * the following line
                 * is missing a '*' at the start
                 */
            `,
      errors: [
        { messageId: 'missingStar', line: 4 },
      ],
    },
    {
      code: `
                /*
                 * the following line
                 is missing a '*' at the start
                 */
            `,
      output: `
                /*
                 * the following line
                 * is missing a '*' at the start
                 */
            `,
      errors: [
        { messageId: 'missingStar', line: 4 },
      ],
    },
    {
      code: `
                /*
                 * the following line
                is missing a '*' at the start
                 */
            `,
      output: `
                /*
                 * the following line
                 * is missing a '*' at the start
                 */
            `,
      errors: [
        { messageId: 'missingStar', line: 4 },
      ],
    },
    {
      code: `
                /*
                 * the following line
                      * has a '*' with the wrong offset at the start
                 */
            `,
      output: `
                /*
                 * the following line
                 * has a '*' with the wrong offset at the start
                 */
            `,
      errors: [
        { messageId: 'alignment', line: 4 },
      ],
    },
    {
      code: `
                  /*
                   * the following line
                 * has a '*' with the wrong offset at the start
                   */
            `,
      output: `
                  /*
                   * the following line
                   * has a '*' with the wrong offset at the start
                   */
            `,
      errors: [
        { messageId: 'alignment', line: 4 },
      ],
    },
    {
      code: `
                /*
                 * the last line of this comment
                 * is misaligned
                   */
            `,
      output: `
                /*
                 * the last line of this comment
                 * is misaligned
                 */
            `,
      errors: [
        { messageId: 'alignment', line: 5 },
      ],
    },
    {
      code: `
                /*
                 * the following line
                *
                 * is blank
                 */
            `,
      output: `
                /*
                 * the following line
                 *
                 * is blank
                 */
            `,
      errors: [
        { messageId: 'alignment', line: 4 },
      ],
    },
    {
      code: `
                /*
                 * the following line
                  *
                 * is blank
                 */
            `,
      output: `
                /*
                 * the following line
                 *
                 * is blank
                 */
            `,
      errors: [
        { messageId: 'alignment', line: 4 },
      ],
    },
    {
      code: `
                /*
                 * the last line of this comment
                 * is misaligned
                   */ foo
            `,
      output: `
                /*
                 * the last line of this comment
                 * is misaligned
                 */ foo
            `,
      errors: [
        { messageId: 'alignment', line: 5 },
      ],
    },
    {
      code: `
                /*
                 * foo
                 * bar
                 */
            `,
      output: `
                // foo
                // bar
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /**
                 * JSDoc
                 * Comment
                 */
            `,
      output: `
                // JSDoc
                // Comment
            `,
      options: [
        'separate-lines',
        { checkJSDoc: true },
      ],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /*!
                 * Exclamation
                 * Comment
                 */
            `,
      output: `
                // Exclamation
                // Comment
            `,
      options: [
        'separate-lines',
        { checkExclamation: true },
      ],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /* foo
                 *bar
                 baz
                 qux*/
            `,
      output: `
                // foo
                // bar
                // baz
                // qux
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                // foo
                // bar
            `,
      output: `
                /* foo
                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                // foo
                //
                // bar
            `,
      output: `
                /* foo

                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                //foo
                //bar
            `,
      output: `
                /* foo
                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                //   foo
                //   bar
            `,
      output: `
                /*   foo
                     bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                // foo
              // bar
            `,
      output: `
                /* foo
                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                //    foo
                     // bar
           //  baz
                // qux
            `,
      output: `
                /*    foo
                   bar
                    baz
                   qux */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                /*
                * foo
                * bar
                */
            `,
      output: `
                /* foo
                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBareBlock', line: 2 },
      ],
    },
    {
      code: `
                /*
                *foo
                *bar
                */
            `,
      output: `
                /* foo
                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBareBlock', line: 2 },
      ],
    },
    {
      code: `
                /*
                *   foo
                *   bar
                */
            `,
      output: `
                /*   foo
                     bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBareBlock', line: 2 },
      ],
    },
    {
      code: `
                /*
                * foo
             * bar
                */
            `,
      output: `
                /* foo
                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBareBlock', line: 2 },
      ],
    },
    {
      code: `
                /*
                 *    foo
                 *  bar
                 *   baz
                 * qux
                 */
            `,
      output: `
                /*    foo
                    bar
                     baz
                   qux */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBareBlock', line: 2 },
      ],
    },
    {
      code: $`
        /*
        {
            "foo": 1,
            "bar": 2
        }
        */
      `,
      output: $`
        /*
         * {
         *     "foo": 1,
         *     "bar": 2
         * }
         */
      `,
      errors: [
        { messageId: 'missingStar', line: 2 },
        { messageId: 'missingStar', line: 3 },
        { messageId: 'missingStar', line: 4 },
        { messageId: 'missingStar', line: 5 },
        { messageId: 'alignment', line: 6 },
      ],
    },
    {
      code: `
                /*
                {
                \t"foo": 1,
                \t"bar": 2
                }
                */
            `,
      output: `
                /*
                 * {
                 * \t"foo": 1,
                 * \t"bar": 2
                 * }
                 */
            `,
      errors: [
        { messageId: 'missingStar', line: 3 },
        { messageId: 'missingStar', line: 4 },
        { messageId: 'missingStar', line: 5 },
        { messageId: 'missingStar', line: 6 },
        { messageId: 'alignment', line: 7 },
      ],
    },
    {
      code: $`
        /*
        {
        \t  "foo": 1,
        \t  "bar": 2
        }
        */
      `,
      output: $`
        /*
         * {
         * \t  "foo": 1,
         * \t  "bar": 2
         * }
         */
      `,
      errors: [
        { messageId: 'missingStar', line: 2 },
        { messageId: 'missingStar', line: 3 },
        { messageId: 'missingStar', line: 4 },
        { messageId: 'missingStar', line: 5 },
        { messageId: 'alignment', line: 6 },
      ],
    },
    {
      code: `
                /*
                {
               \t"foo": 1,
               \t"bar": 2
                }
                */
            `,
      output: `
                /*
                 * {
                 * "foo": 1,
                 * "bar": 2
                 * }
                 */
            `,
      errors: [
        { messageId: 'missingStar', line: 3 },
        { messageId: 'missingStar', line: 4 },
        { messageId: 'missingStar', line: 5 },
        { messageId: 'missingStar', line: 6 },
        { messageId: 'alignment', line: 7 },
      ],
    },
    {
      code: `
                \t /*
                      \t    {
                  \t    "foo": 1,
                \t   "bar": 2
                }
                */
            `,
      output: `
                \t /*
                \t  * {
                \t  * "foo": 1,
                \t  * "bar": 2
                \t  * }
                \t  */
            `,
      errors: [
        { messageId: 'missingStar', line: 3 },
        { messageId: 'missingStar', line: 4 },
        { messageId: 'missingStar', line: 5 },
        { messageId: 'missingStar', line: 6 },
        { messageId: 'alignment', line: 7 },
      ],
    },
    {
      code: `
                //{
                //    "foo": 1,
                //    "bar": 2
                //}
            `,
      output: `
                /*
                 * {
                 *     "foo": 1,
                 *     "bar": 2
                 * }
                 */
            `,
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                /*
                 * {
                 *     "foo": 1,
                 *     "bar": 2
                 * }
                 */
            `,
      output: `
                // {
                //     "foo": 1,
                //     "bar": 2
                // }
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /*
                 *
                 * {
                 *     "foo": 1,
                 *     "bar": 2
                 * }
                 *
                 */
            `,
      output: `
                //
                // {
                //     "foo": 1,
                //     "bar": 2
                // }
                //
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /*
                 *
                 * {
                 *     "foo": 1,
                 *     "bar": 2
                 * }
                 *
                 */
            `,
      output: `
                /*
                   {
                       "foo": 1,
                       "bar": 2
                   }
                    */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBareBlock', line: 2 },
      ],
    },
    {
      code: `
                /*
                 *
                 *{
                 *    "foo": 1,
                 *    "bar": 2
                 *}
                 *
                 */
            `,
      output: `
                /*
                   {
                       "foo": 1,
                       "bar": 2
                   }
                    */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBareBlock', line: 2 },
      ],
    },
    {
      code: `
                /*
                 *{
                 *    "foo": 1,
                 *    "bar": 2
                 *}
                 */
            `,
      output: `
                // {
                //     "foo": 1,
                //     "bar": 2
                // }
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /*
                 *   {
                 *       "foo": 1,
                 *       "bar": 2
                 *   }
                 */
            `,
      output: `
                //   {
                //       "foo": 1,
                //       "bar": 2
                //   }
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /*
            *{
                 *    "foo": 1,
                    *    "bar": 2
                 *}
                  */
            `,
      output: `
                // {
                //     "foo": 1,
                //     "bar": 2
                // }
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /*
                 *   {
                 *       "foo": 1,
                 *       "bar": 2
           *}
                 */
            `,
      output: `
                //    {
                //        "foo": 1,
                //        "bar": 2
                // }
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /*
                {
                    "foo": 1,
                    "bar": 2
                }
                */
            `,
      output: `
                //
                // {
                //     "foo": 1,
                //     "bar": 2
                // }
                //
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /* {
                       "foo": 1,
                       "bar": 2
                   } */
            `,
      output: `
                // {
                //     "foo": 1,
                //     "bar": 2
                // }
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /*
                 * foo
                 *
                 * bar
                 */
            `,
      output: `
                // foo
                //
                // bar
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /*
                 * foo
                 *${' '}
                 * bar
                 */
            `,
      output: `
                // foo
                //
                // bar
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /*
                 * foo
                 *
                 * bar
                 */
            `,
      output: `
                /* foo

                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBareBlock', line: 2 },
      ],
    },
    {
      code: `
                /*
                 * foo
                 *${' '}
                 * bar
                 */
            `,
      output: `
                /* foo

                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBareBlock', line: 2 },
      ],
    },
    {
      code: `
                // foo
                //
                // bar
            `,
      output: `
                /*
                 * foo
                 *
                 * bar
                 */
            `,
      options: ['starred-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                // foo
                //${' '}
                // bar
            `,
      output: `
                /*
                 * foo
                 *
                 * bar
                 */
            `,
      options: ['starred-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                // foo
                //${' '}
                // bar
            `,
      output: `
                /* foo

                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                /* foo

                   bar */
            `,
      output: `
                // foo
                //
                // bar
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /* foo
${'                   '}
                   bar */
            `,
      output: `
                // foo
                //
                // bar
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: $`
        /* foo
        
           bar */
      `,
      output: $`
        /*
         * foo
         *
         * bar
         */
      `,
      options: ['starred-block'],
      errors: [
        { messageId: 'startNewline', line: 1 },
        { messageId: 'missingStar', line: 2 },
        { messageId: 'missingStar', line: 3 },
        { messageId: 'endNewline', line: 3 },
      ],
    },
    {
      code: `
                /* foo
${'                   '}
                   bar */
            `,
      output: `
                /*
                 * foo
                 *
                 * bar
                 */
            `,
      options: ['starred-block'],
      errors: [
        { messageId: 'startNewline', line: 2 },
        { messageId: 'missingStar', line: 3 },
        { messageId: 'missingStar', line: 4 },
        { messageId: 'endNewline', line: 4 },
      ],
    },
    {
      code: $`
        /*foo
        
          bar */
      `,
      output: $`
        /*
         * foo
         *
         * bar
         */
      `,
      options: ['starred-block'],
      errors: [
        { messageId: 'startNewline', line: 1 },
        { messageId: 'missingStar', line: 2 },
        { messageId: 'missingStar', line: 3 },
        { messageId: 'endNewline', line: 3 },
      ],
    },
    {
      code: $`
        /*foo
           
          bar */
      `,
      output: $`
        /*
         * foo
         *
         * bar
         */
      `,
      options: ['starred-block'],
      errors: [
        { messageId: 'startNewline', line: 1 },
        { messageId: 'missingStar', line: 2 },
        { messageId: 'missingStar', line: 3 },
        { messageId: 'endNewline', line: 3 },
      ],
    },
    {
      code: $`
        /*
         // a line comment
         some.code();
         */
      `,
      output: $`
        /*
         * // a line comment
         * some.code();
         */
      `,
      options: ['starred-block'],
      errors: [
        { messageId: 'missingStar', line: 2 },
        { messageId: 'missingStar', line: 3 },
      ],
    },
    {
      code: `
                /*
                 // a line comment
                 * some.code();
                 */
            `,
      output: `
                /*
                 * // a line comment
                 * some.code();
                 */
            `,
      options: ['starred-block'],
      errors: [
        { messageId: 'missingStar', line: 3 },
      ],
    },
    {
      code: `
                ////This comment is in
                //\`separate-lines\` format.
            `,
      output: null,
      options: ['starred-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                // // This comment is in
                // \`separate-lines\` format.
            `,
      output: null,
      options: ['starred-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: $`
        /*
        {
        \t"foo": 1,
        \t//"bar": 2
        }
        */
      `,
      output: $`
        /*
         * {
         * \t"foo": 1,
         * \t//"bar": 2
         * }
         */
      `,
      options: ['starred-block'],
      errors: [
        { messageId: 'missingStar', line: 2 },
        { messageId: 'missingStar', line: 3 },
        { messageId: 'missingStar', line: 4 },
        { messageId: 'missingStar', line: 5 },
        { messageId: 'alignment', line: 6 },
      ],
    },
    // https://github.com/eslint-stylistic/eslint-stylistic/issues/917
    // A trailing TypeScript directive must not be pulled into the block comment;
    // only the preceding line comments are merged.
    {
      code: $`
        // This is
        // a multiline comment
        // @ts-expect-error TS(2322) some message
        foo();
      `,
      output: $`
        /*
         * This is
         * a multiline comment
         */
        // @ts-expect-error TS(2322) some message
        foo();
      `,
      options: ['starred-block'],
      errors: [
        { messageId: 'expectedBlock', line: 1 },
      ],
    },
    // A directive written with a colon (e.g. `@ts-expect-error: reason`) is still a
    // directive and must not be merged into the block comment.
    {
      code: $`
        // This is
        // a multiline comment
        // @ts-expect-error: TS(2322) some message
        foo();
      `,
      output: $`
        /*
         * This is
         * a multiline comment
         */
        // @ts-expect-error: TS(2322) some message
        foo();
      `,
      options: ['starred-block'],
      errors: [
        { messageId: 'expectedBlock', line: 1 },
      ],
    },
    // A TypeScript directive in the middle splits the surrounding line comments
    // into two groups and is itself left untouched.
    {
      code: $`
        // Top A
        // Top B
        // @ts-ignore some message
        // Bottom A
        // Bottom B
        foo();
      `,
      output: $`
        /*
         * Top A
         * Top B
         */
        // @ts-ignore some message
        /*
         * Bottom A
         * Bottom B
         */
        foo();
      `,
      options: ['starred-block'],
      errors: [
        { messageId: 'expectedBlock', line: 1 },
        { messageId: 'expectedBlock', line: 4 },
      ],
    },
    // https://github.com/eslint-stylistic/eslint-stylistic/issues/1287
    // A task marker splits the line-comment group; prose groups still convert.
    {
      code: $`
        // Top A
        // Top B
        // TODO: invalidate on file change
        // Bottom A
        // Bottom B
        foo();
      `,
      output: $`
        /*
         * Top A
         * Top B
         */
        // TODO: invalidate on file change
        /*
         * Bottom A
         * Bottom B
         */
        foo();
      `,
      options: ['starred-block'],
      errors: [
        { messageId: 'expectedBlock', line: 1 },
        { messageId: 'expectedBlock', line: 4 },
      ],
    },
    // A blank line that holds only whitespace is emitted without padding in every target style.
    {
      code: `
                // foo
                //${' '.repeat(3)}
                // bar
            `,
      output: `
                /*
                 * foo
                 *
                 * bar
                 */
            `,
      options: ['starred-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                // foo
                //${' '.repeat(3)}
                // bar
            `,
      output: `
                /* foo

                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBlock', line: 2 },
      ],
    },
    {
      code: `
                /*
                 * foo
                 *${' '.repeat(3)}
                 * bar
                 */
            `,
      output: `
                // foo
                //
                // bar
            `,
      options: ['separate-lines'],
      errors: [
        { messageId: 'expectedLines', line: 2 },
      ],
    },
    {
      code: `
                /*
                 * foo
                 *${' '.repeat(3)}
                 * bar
                 */
            `,
      output: `
                /* foo

                   bar */
            `,
      options: ['bare-block'],
      errors: [
        { messageId: 'expectedBareBlock', line: 2 },
      ],
    },
    // Prefix lookalikes are ordinary prose and must still be converted.
    {
      code: $`
        // prettier-ignorement
        // oxfmt-ignorement
        // v8 ignored next
        // node:coverage ignored next
        // webpackChunkNameExtra: "chunk"
      `,
      output: $`
        /*
         * prettier-ignorement
         * oxfmt-ignorement
         * v8 ignored next
         * node:coverage ignored next
         * webpackChunkNameExtra: "chunk"
         */
      `,
      options: ['starred-block'],
      errors: [
        { messageId: 'expectedBlock', line: 1 },
      ],
    },
  ],
})
