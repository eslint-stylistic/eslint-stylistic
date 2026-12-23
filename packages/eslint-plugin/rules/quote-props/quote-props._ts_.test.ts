import type { MessageIds, RuleOptions } from './types'
import { run } from '#test'
import rule from './quote-props'

run<RuleOptions, MessageIds>({
  name: 'quote-props',
  rule,
  valid: [
    'type x = { "a": 1, b(): void, "c"(): void }',
    'interface x { "a": 1, b(): void, "c"(): void }',
    'enum x { "a" }',

    {
      code: 'type x = { a: 1, "b-b": 1 }',
      options: ['as-needed'],
    },
    {
      code: 'interface x { a: 1, "b-b": 1 }',
      options: ['as-needed'],
    },
    {
      code: 'enum x { a = 1, "b-b" = 2 }',
      options: ['as-needed'],
    },

    {
      code: 'type x = { "a": 1, "b-b": 1 }',
      options: ['consistent-as-needed'],
    },
    {
      code: 'interface x { "a": 1, "b-b": 1 }',
      options: ['consistent-as-needed'],
    },
    {
      code: 'enum x { "a" = 1, "b-b" = 2 }',
      options: ['consistent-as-needed'],
    },

    // the `with` key of an import type's options can't be quoted
    'type x = typeof import("foo", { with: { "type": "json" } })',
    {
      code: 'type x = typeof import("foo", { with: { type: "json" } })',
      options: [
        'as-needed',
        { keywords: true },
      ],
    },
    {
      code: 'type x = typeof import("foo", { with: { "resolution-mode": "import" } })',
      options: ['consistent'],
    },
    {
      code: 'type x = typeof import("foo", { with: { type: "json" } })',
      options: [
        'consistent-as-needed',
        { keywords: true },
      ],
    },
  ],
  invalid: [
    {
      code: 'type x = { a: 1 }',
      output: 'type x = { "a": 1 }',
      errors: [
        { messageId: 'unquotedPropertyFound' },
      ],
    },
    {
      code: 'interface x { a: 1 }',
      output: 'interface x { "a": 1 }',
      errors: [
        { messageId: 'unquotedPropertyFound' },
      ],
    },
    {
      code: 'enum x { a = 1 }',
      output: 'enum x { "a" = 1 }',
      errors: [
        { messageId: 'unquotedPropertyFound' },
      ],
    },

    {
      code: 'type x = { "a": 1 }',
      output: 'type x = { a: 1 }',
      options: ['as-needed'],
      errors: [
        { messageId: 'unnecessarilyQuotedProperty' },
      ],
    },
    {
      code: 'interface x { "a": 1, "b-b": 1 }',
      output: 'interface x { a: 1, "b-b": 1 }',
      options: ['as-needed'],
      errors: [
        { messageId: 'unnecessarilyQuotedProperty' },
      ],
    },
    {
      code: 'enum x { "a" = 1, "b-b" = 2 }',
      output: 'enum x { a = 1, "b-b" = 2 }',
      options: ['as-needed'],
      errors: [
        { messageId: 'unnecessarilyQuotedProperty' },
      ],
    },

    {
      code: 'type x = { a: 1, "b-b": 1 }',
      output: 'type x = { "a": 1, "b-b": 1 }',
      options: ['consistent-as-needed'],
      errors: [
        { messageId: 'inconsistentlyQuotedProperty' },
      ],
    },
    {
      code: 'interface x { a: 1, "b-b": 1 }',
      output: 'interface x { "a": 1, "b-b": 1 }',
      options: ['consistent-as-needed'],
      errors: [
        { messageId: 'inconsistentlyQuotedProperty' },
      ],
    },
    {
      code: 'enum x { a = 1, "b-b" = 2 }',
      output: 'enum x { "a" = 1, "b-b" = 2 }',
      options: ['consistent-as-needed'],
      errors: [
        { messageId: 'inconsistentlyQuotedProperty' },
      ],
    },

    // the attributes inside the `with` object are still checked
    {
      code: 'type x = typeof import("foo", { with: { type: "json" } })',
      output: 'type x = typeof import("foo", { with: { "type": "json" } })',
      errors: [
        { messageId: 'unquotedPropertyFound' },
      ],
    },
    {
      code: 'type x = typeof import("foo", { with: { "type": "json" } })',
      output: 'type x = typeof import("foo", { with: { type: "json" } })',
      options: ['as-needed'],
      errors: [
        { messageId: 'unnecessarilyQuotedProperty' },
      ],
    },
  ],
})
