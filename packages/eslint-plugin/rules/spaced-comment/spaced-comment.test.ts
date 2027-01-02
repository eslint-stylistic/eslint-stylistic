/**
 * @fileoverview Test for spaced-comments
 * @author Gyandeep Singh
 */

import type { MessageIds, RuleOptions } from './types'
import { run } from '#test'
import rule from './spaced-comment'

const validShebangProgram = '#!/path/to/node\nvar a = 3;'

run<RuleOptions, MessageIds>({
  name: 'spaced-comment',
  rule,

  valid: [
    'var a = 1;',
    {
      code: '// A valid comment starting with space\nvar a = 1;',
      options: ['always'],
    },
    {
      code: '//   A valid comment starting with tab\nvar a = 1;',
      options: ['always'],
    },
    {
      code: '//A valid comment NOT starting with space\nvar a = 2;',
      options: ['never'],
    },

    // exceptions - line comments
    {
      code: '//-----------------------\n// A comment\n//-----------------------',
      options: [
        'always',
        {
          exceptions: ['-', '=', '*', '#', '!@#'],
        },
      ],
    },
    {
      code: '//-----------------------\n// A comment\n//-----------------------',
      options: [
        'always',
        {
          line: {
            exceptions: ['-', '=', '*', '#', '!@#'],
          },
        },
      ],
    },
    {
      code: '//===========\n// A comment\n//*************',
      options: [
        'always',
        {
          exceptions: ['-', '=', '*', '#', '!@#'],
        },
      ],
    },
    {
      code: '//######\n// A comment',
      options: [
        'always',
        {
          exceptions: ['-', '=', '*', '#', '!@#'],
        },
      ],
    },
    {
      code: '//!@#!@#!@#\n// A comment\n//!@#',
      options: [
        'always',
        {
          exceptions: ['-', '=', '*', '#', '!@#'],
        },
      ],
    },

    // exceptions - block comments
    {
      code: 'var a = 1; /*######*/',
      options: [
        'always',
        {
          exceptions: ['-', '=', '*', '#', '!@#'],
        },
      ],
    },
    {
      code: 'var a = 1; /*######*/',
      options: [
        'always',
        {
          block: {
            exceptions: ['-', '=', '*', '#', '!@#'],
          },
        },
      ],
    },
    {
      code: '/*****************\n * A comment\n *****************/',
      options: [
        'always',
        {
          exceptions: ['*'],
        },
      ],
    },
    {
      code: '/*++++++++++++++\n * A comment\n +++++++++++++++++*/',
      options: [
        'always',
        {
          exceptions: ['+'],
        },
      ],
    },
    {
      code: '/*++++++++++++++\n + A comment\n * B comment\n - C comment\n----------------*/',
      options: [
        'always',
        {
          exceptions: ['+', '-'],
        },
      ],
    },

    // markers - line comments
    {
      code: '//!< docblock style comment',
      options: [
        'always',
        {
          markers: ['/', '!<'],
        },
      ],
    },
    {
      code: '//!< docblock style comment',
      options: [
        'always',
        {
          line: {
            markers: ['/', '!<'],
          },
        },
      ],
    },
    {
      code: '//----\n// a comment\n//----\n/// xmldoc style comment\n//!< docblock style comment',
      options: [
        'always',
        {
          exceptions: ['-'],
          markers: ['/', '!<'],
        },
      ],
    },
    {
      code: '/*\u2028x*/',
      options: [
        'always',
        {
          markers: ['/', '!<'],
        },
      ],
    },
    {
      code: '///xmldoc style comment',
      options: [
        'never',
        {
          markers: ['/', '!<'],
        },
      ],
    },

    // markers - block comments
    {
      code: 'var a = 1; /*# This is an example of a marker in a block comment\nsubsequent lines do not count*/',
      options: [
        'always',
        {
          markers: ['#'],
        },
      ],
    },
    {
      code: '/*!\n *comment\n */',
      options: [
        'always',
        {
          markers: ['!'],
        },
      ],
    },
    {
      code: '/*!\n *comment\n */',
      options: [
        'always',
        {
          block: {
            markers: ['!'],
          },
        },
      ],
    },
    {
      code: '/**\n *jsdoc\n */',
      options: [
        'always',
        {
          markers: ['*'],
        },
      ],
    },
    {
      code: '/*global ABC*/',
      options: [
        'always',
        {
          markers: ['global'],
        },
      ],
    },
    {
      code: '/*eslint eqeqeq:0, curly: 2*/',
      options: [
        'always',
        {
          markers: ['eslint'],
        },
      ],
    },
    {
      code: '/*eslint-disable no-alert, no-console */\nalert()\nconsole.log()\n/*eslint-enable no-alert */',
      options: [
        'always',
        {
          markers: ['eslint-enable', 'eslint-disable'],
        },
      ],
      linterOptions: {
        reportUnusedDisableDirectives: false,
      },
    },

    // misc. variations
    {
      code: validShebangProgram,
      options: ['always'],
    },
    {
      code: validShebangProgram,
      options: ['never'],
    },
    {
      code: '//',
      options: ['always'],
    },
    {
      code: '//\n',
      options: ['always'],
    },
    {
      code: '// space only at start; valid since balanced doesn\'t apply to line comments',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
    },
    {
      code: '//space only at end; valid since balanced doesn\'t apply to line comments ',
      options: [
        'never',
        {
          block: { balanced: true },
        },
      ],
    },

    // block comments
    {
      code: 'var a = 1; /* A valid comment starting with space */',
      options: ['always'],
    },
    {
      code: 'var a = 1; /*A valid comment NOT starting with space */',
      options: ['never'],
    },
    {
      code: 'function foo(/* height */a) { \n }',
      options: ['always'],
    },
    {
      code: 'function foo(/*height */a) { \n }',
      options: ['never'],
    },
    {
      code: 'function foo(a/* height */) { \n }',
      options: ['always'],
    },
    {
      code: '/*\n * Test\n */',
      options: ['always'],
    },
    {
      code: '/*\n *Test\n */',
      options: ['never'],
    },
    {
      code: '/*     \n *Test\n */',
      options: ['always'],
    },
    {
      code: '/*\r\n *Test\r\n */',
      options: ['never'],
    },
    {
      code: '/*     \r\n *Test\r\n */',
      options: ['always'],
    },
    {
      code: '/**\n *jsdoc\n */',
      options: ['always'],
    },
    {
      code: '/**\r\n *jsdoc\r\n */',
      options: ['always'],
    },
    {
      code: '/**\n *jsdoc\n */',
      options: ['never'],
    },
    {
      code: '/**   \n *jsdoc \n */',
      options: ['always'],
    },

    // balanced block comments
    {
      code: 'var a = 1; /* comment */',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
    },
    {
      code: 'var a = 1; /*comment*/',
      options: [
        'never',
        {
          block: { balanced: true },
        },
      ],
    },
    {
      code: 'function foo(/* height */a) { \n }',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
    },
    {
      code: 'function foo(/*height*/a) { \n }',
      options: [
        'never',
        {
          block: { balanced: true },
        },
      ],
    },
    {
      code: 'var a = 1; /*######*/',
      options: [
        'always',
        {
          exceptions: ['-', '=', '*', '#', '!@#'],
          block: { balanced: true },
        },
      ],
    },
    {
      code: '/*****************\n * A comment\n *****************/',
      options: [
        'always',
        {
          exceptions: ['*'],
          block: { balanced: true },
        },
      ],
    },
    {
      code: '/*! comment */',
      options: [
        'always',
        {
          markers: ['!'],
          block: { balanced: true },
        },
      ],
    },
    {
      code: '/*!comment*/',
      options: [
        'never',
        {
          markers: ['!'],
          block: { balanced: true },
        },
      ],
    },
    {
      code: '/*!\n *comment\n */',
      options: [
        'always',
        {
          markers: ['!'],
          block: { balanced: true },
        },
      ],
    },
    {
      code: '/*global ABC */',
      options: [
        'always',
        {
          markers: ['global'],
          block: { balanced: true },
        },
      ],
    },

    // markers & exceptions
    {
      code: '///--------\r\n/// test\r\n///--------',
      options: [
        'always',
        {
          markers: ['/'],
          exceptions: ['-'],
        },
      ],
    },
    {
      code: '///--------\r\n/// test\r\n///--------\r\n/* blah */',
      options: [
        'always',
        {
          markers: ['/'],
          exceptions: ['-'],
          block: { markers: [] },
        },
      ],
    },
    {
      code: '/***\u2028*/',
      options: [
        'always',
        {
          exceptions: ['*'],
        },
      ],
    },

    // ignore marker-only comments, https://github.com/eslint/eslint/issues/12036
    {
      code: '//#endregion',
      options: [
        'always',
        {
          line: {
            markers: ['#endregion'],
          },
        },
      ],
    },
    {
      code: '/*foo*/',
      options: [
        'always',
        {
          block: {
            markers: ['foo'],
          },
        },
      ],
    },
    {
      code: '/*foo*/',
      options: [
        'always',
        {
          block: {
            markers: ['foo'],
            balanced: true,
          },
        },
      ],
    },
    {
      code: '/*foo*/ /*bar*/',
      options: [
        'always',
        {
          markers: ['foo', 'bar'],
        },
      ],
    },
    {
      code: '//foo\n//bar',
      options: [
        'always',
        {
          markers: ['foo', 'bar'],
        },
      ],
    },
    {
      code: '/* foo */',
      options: [
        'never',
        {
          markers: [' foo '],
        },
      ],
    },
    {
      code: '// foo ',
      options: [
        'never',
        {
          markers: [' foo '],
        },
      ],
    },
    {
      code: '//*', // "*" is a marker by default
      options: ['always'],
    },
    {
      code: '/***/', // "*" is a marker by default
      options: ['always'],
    },

    // ignore typescript triple-slash directive
    {
      code: '/// <reference types="node" />',
      options: ['always'],
    },
    {
      code: '/// <reference path="path/to/file" />',
      options: ['always'],
    },
    {
      code: '/// <amd-module name="moduleName" />',
      options: ['always'],
    },

    // ignore source map / source URL comments
    {
      code: '//# sourceMappingURL=index.js.map',
      options: ['always'],
    },
    {
      code: '//# sourceMappingURL=index.js.map',
      options: ['never'],
    },
    {
      code: '//# sourceMappingURL=index.js.map',
      options: [
        'never',
        {
          line: {
            markers: ['#'],
          },
        },
      ],
    },
    {
      code: '//@ sourceMappingURL=index.js.map',
      options: ['always'],
    },
    {
      code: '//# sourceURL=foo.js',
      options: ['always'],
    },
    {
      code: '//@ sourceURL=foo.js',
      options: ['always'],
    },
    {
      code: '/*# sourceMappingURL=index.js.map */',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
    },
    {
      code: '/*# sourceMappingURL=index.js.map */',
      options: [
        'never',
        {
          block: {
            balanced: true,
            markers: ['#'],
          },
        },
      ],
    },
    {
      code: '/*@ sourceURL=foo.js */',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
    },

    // ignore bundler tree-shaking annotations
    {
      code: '//#__PURE__\nfoo()',
      options: ['always'],
    },
    {
      code: '//#__PURE__\nfoo()',
      options: [
        'always',
        {
          line: {
            markers: ['#'],
          },
        },
      ],
    },
    {
      code: '//#__PURE__\nfoo()',
      options: ['never'],
    },
    {
      code: '//@__PURE__\nfoo()',
      options: ['always'],
    },
    {
      code: '//#__NO_SIDE_EFFECTS__\nfunction foo() {}',
      options: ['always'],
    },
    {
      code: '//#__NO_SIDE_EFFECTS__\nfunction foo() {}',
      options: [
        'always',
        {
          line: {
            markers: ['#'],
          },
        },
      ],
    },
    {
      code: '//@__NO_SIDE_EFFECTS__\nfunction foo() {}',
      options: ['always'],
    },
    {
      code: '/*#__PURE__*/ foo()',
      options: ['always'],
    },
    {
      code: '/*#__PURE__*/ foo()',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
    },
    {
      code: '/*#__PURE__ */ foo()',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
    },
    {
      code: '/*@__PURE__*/ foo()',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
    },
    {
      code: '/*#__NO_SIDE_EFFECTS__*/ function foo() {}',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
    },
    {
      code: '/*@__NO_SIDE_EFFECTS__*/ function foo() {}',
      options: ['always'],
    },
    {
      code: '//#__PURE__ extra info\nfoo()',
      options: ['always'],
    },
  ],

  invalid: [
    {
      code: '//An invalid comment NOT starting with space\nvar a = 1;',
      output: '// An invalid comment NOT starting with space\nvar a = 1;',
      options: ['always'],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '//' },
        },
      ],
    },
    {
      code: '// An invalid comment starting with space\nvar a = 2;',
      output: '//An invalid comment starting with space\nvar a = 2;',
      options: ['never'],
      errors: [
        {
          messageId: 'unexpectedSpaceAfter',
          data: { refChar: '//' },
        },
      ],
    },
    {
      code: '//   An invalid comment starting with tab\nvar a = 2;',
      output: '//An invalid comment starting with tab\nvar a = 2;',
      options: ['never'],
      errors: [
        {
          messageId: 'unexpectedSpaceAfter',
          data: { refChar: '//' },
        },
      ],
    },
    {

      /**
       * note that the first line in the comment is not a valid exception
       * block pattern because of the minus sign at the end of the line:
       * `//*********************-`
       */
      code: '//*********************-\n// Comment Block 3\n//***********************',
      output: '//* ********************-\n// Comment Block 3\n//***********************',
      options: [
        'always',
        {
          exceptions: ['-', '=', '*', '#', '!@#'],
        },
      ],
      errors: [
        {
          messageId: 'expectedExceptionAfter',
          data: { refChar: '//*' },
        },
      ],
    },
    {
      code: '//-=-=-=-=-=-=\n// A comment\n//-=-=-=-=-=-=',
      output: '// -=-=-=-=-=-=\n// A comment\n// -=-=-=-=-=-=',
      options: [
        'always',
        {
          exceptions: ['-', '=', '*', '#', '!@#'],
        },
      ],
      errors: [
        {
          messageId: 'expectedExceptionAfter',
          data: { refChar: '//' },
        },
        {
          messageId: 'expectedExceptionAfter',
          data: { refChar: '//' },
        },
      ],
    },
    {
      code: '//!<docblock style comment',
      output: '//!< docblock style comment',
      options: [
        'always',
        {
          markers: ['/', '!<'],
        },
      ],
      errors: 1,
    },
    {
      code: '//!< docblock style comment',
      output: '//!<docblock style comment',
      options: [
        'never',
        {
          markers: ['/', '!<'],
        },
      ],
      errors: 1,
    },
    {
      code: 'var a = 1; /* A valid comment starting with space */',
      output: 'var a = 1; /*A valid comment starting with space */',
      options: ['never'],
      errors: [
        {
          messageId: 'unexpectedSpaceAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: 'var a = 1; /*######*/',
      output: 'var a = 1; /* ######*/',
      options: [
        'always',
        {
          exceptions: ['-', '=', '*', '!@#'],
        },
      ],
      errors: [
        {
          messageId: 'expectedExceptionAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: 'var a = 1; /*A valid comment NOT starting with space */',
      output: 'var a = 1; /* A valid comment NOT starting with space */',
      options: ['always'],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: 'function foo(/* height */a) { \n }',
      output: 'function foo(/*height */a) { \n }',
      options: ['never'],
      errors: [
        {
          messageId: 'unexpectedSpaceAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: 'function foo(/*height */a) { \n }',
      output: 'function foo(/* height */a) { \n }',
      options: ['always'],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: 'function foo(a/*height */) { \n }',
      output: 'function foo(a/* height */) { \n }',
      options: ['always'],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: '/*     \n *Test\n */',
      output: '/*\n *Test\n */',
      options: ['never'],
      errors: [
        {
          messageId: 'unexpectedSpaceAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: '//-----------------------\n// A comment\n//-----------------------',
      output: '// -----------------------\n// A comment\n// -----------------------',
      options: [
        'always',
        {
          block: {
            exceptions: ['-', '=', '*', '#', '!@#'],
          },
        },
      ],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '//' },
        },
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '//' },
        },
      ],
    },
    {
      code: 'var a = 1; /*######*/',
      output: 'var a = 1; /* ######*/',
      options: [
        'always',
        {
          line: {
            exceptions: ['-', '=', '*', '#', '!@#'],
          },
        },
      ],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: '//!< docblock style comment',
      output: '// !< docblock style comment',
      options: [
        'always',
        {
          block: {
            markers: ['/', '!<'],
          },
        },
      ],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '//' },
        },
      ],
    },
    {
      code: '/*!\n *comment\n */',
      output: '/* !\n *comment\n */',
      options: [
        'always',
        {
          line: {
            markers: ['!'],
          },
        },
      ],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: '///--------\r\n/// test\r\n///--------\r\n/*/ blah *//*-----*/',
      output: '///--------\r\n/// test\r\n///--------\r\n/* / blah *//*-----*/',
      options: [
        'always',
        {
          markers: ['/'],
          exceptions: ['-'],
          block: { markers: [] },
        },
      ],
      errors: [
        {
          messageId: 'expectedExceptionAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: '///--------\r\n/// test\r\n///--------\r\n/*/ blah */ /*-----*/',
      output: '///--------\r\n/// test\r\n///--------\r\n/* / blah */ /* -----*/',
      options: [
        'always',
        {
          line: {
            markers: ['/'],
            exceptions: ['-'],
          },
        },
      ],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '/*' },
          line: 4,
          column: 1,
        },
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '/*' },
          line: 4,
          column: 13,
        },
      ],
    },

    // balanced block comments
    {
      code: 'var a = 1; /* A balanced comment starting with space*/',
      output: 'var a = 1; /* A balanced comment starting with space */',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
      errors: [
        {
          messageId: 'expectedSpaceBefore',
          data: { refChar: '/**' },
        },
      ],
    },
    {
      code: 'var a = 1; /*A balanced comment NOT starting with space */',
      output: 'var a = 1; /*A balanced comment NOT starting with space*/',
      options: [
        'never',
        {
          block: { balanced: true },
        },
      ],
      errors: [
        {
          messageId: 'unexpectedSpaceBefore',
          data: { refChar: '*/' },
        },
      ],
    },
    {
      code: 'function foo(/* height*/a) { \n }',
      output: 'function foo(/* height */a) { \n }',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
      errors: [
        {
          messageId: 'expectedSpaceBefore',
          data: { refChar: '/**' },
        },
      ],
    },
    {
      code: 'function foo(/*height */a) { \n }',
      output: 'function foo(/*height*/a) { \n }',
      options: [
        'never',
        {
          block: { balanced: true },
        },
      ],
      errors: [
        {
          messageId: 'unexpectedSpaceBefore',
          data: { refChar: '*/' },
        },
      ],
    },
    {
      code: '/*! comment*/',
      output: '/*! comment */',
      options: [
        'always',
        {
          markers: ['!'],
          block: { balanced: true },
        },
      ],
      errors: [
        {
          messageId: 'expectedSpaceBefore',
          data: { refChar: '/**' },
        },
      ],
    },
    {
      code: '/*!comment */',
      output: '/*!comment*/',
      options: [
        'never',
        {
          markers: ['!'],
          block: { balanced: true },
        },
      ],
      errors: [
        {
          messageId: 'unexpectedSpaceBefore',
          data: { refChar: '*/' },
        },
      ],
    },

    // not a marker-only comment, regression tests for https://github.com/eslint/eslint/issues/12036
    {
      code: '//#endregionfoo',
      output: '//#endregion foo',
      options: [
        'always',
        {
          line: {
            markers: ['#endregion'],
          },
        },
      ],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '//#endregion' },
        },
      ],
    },
    {
      code: '/*#endregion*/',
      output: '/* #endregion*/', // not an allowed marker for block comments
      options: [
        'always',
        {
          line: {
            markers: ['#endregion'],
          },
        },
      ],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: '/****/',
      output: '/** **/',
      options: ['always'],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '/**' },
        },
      ],
    },
    {
      code: '/****/',
      output: '/** * */',
      options: [
        'always',
        {
          block: { balanced: true },
        },
      ],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '/**' },
        },
        {
          messageId: 'expectedSpaceBefore',
          data: { refChar: '*/' },
        },
      ],
    },
    {
      code: '/* foo */',
      output: '/*foo*/',
      options: [
        'never',
        {
          block: {
            markers: ['foo'],
            balanced: true,
          },
        },
      ], // not " foo "
      errors: [
        {
          messageId: 'unexpectedSpaceAfter',
          data: { refChar: '/*' },
        },
        {
          messageId: 'unexpectedSpaceBefore',
          data: { refChar: '*/' },
        },
      ],
    },

    // non-directive comments resembling source map or bundler annotations are still checked
    {
      code: '//#sourceMappingURL=index.js.map',
      output: '// #sourceMappingURL=index.js.map',
      options: ['always'],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '//' },
        },
      ],
    },
    {
      code: '//# sourceMappingURL',
      output: '// # sourceMappingURL',
      options: ['always'],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '//' },
        },
      ],
    },
    {
      code: '//#__PURE__foo',
      output: '// #__PURE__foo',
      options: ['always'],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '//' },
        },
      ],
    },
    {
      code: '//# __PURE__',
      output: '// # __PURE__',
      options: ['always'],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '//' },
        },
      ],
    },
    {
      code: '/*#__PURE__foo*/',
      output: '/* #__PURE__foo*/',
      options: ['always'],
      errors: [
        {
          messageId: 'expectedSpaceAfter',
          data: { refChar: '/*' },
        },
      ],
    },
    {
      code: '// # sourceMappingURL=index.js.map',
      output: '//# sourceMappingURL=index.js.map',
      options: ['never'],
      errors: [
        {
          messageId: 'unexpectedSpaceAfter',
          data: { refChar: '//' },
        },
      ],
    },
  ],

})
