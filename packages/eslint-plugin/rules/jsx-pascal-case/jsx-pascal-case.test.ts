import type { MessageIds, RuleOptions } from './types'
import { run } from '#test'
import { invalids, valids } from '#test/parsers-jsx'
import rule from './jsx-pascal-case'

run<RuleOptions, MessageIds>({
  name: 'jsx-pascal-case',
  rule,
  parserOptions: {
    ecmaFeatures: {
      jsx: true,
    },
  },

  valid: valids<RuleOptions>([
    {
    // The rule must not warn on components that start with a lowercase
    // because they are interpreted as HTML elements by React
      code: '<testcomponent />',
    },
    {
      code: '<testComponent />',
    },
    {
      code: '<test_component />',
    },
    {
      code: '<TestComponent />',
    },
    {
      code: '<CSSTransitionGroup />',
    },
    {
      code: '<BetterThanCSS />',
    },
    {
      code: '<TestComponent><div /></TestComponent>',
    },
    {
      code: '<Test1Component />',
    },
    {
      code: '<TestComponent1 />',
    },
    {
      code: '<T3StComp0Nent />',
    },
    {
      code: '<Éurströmming />',
    },
    {
      code: '<Año />',
    },
    {
      code: '<Søknad />',
    },
    {
      code: '<T />',
    },
    {
      code: '<YMCA />',
      options: [
        { allowAllCaps: true },
      ],
    },
    {
      code: '<TEST_COMPONENT />',
      options: [
        { allowAllCaps: true },
      ],
    },
    {
      code: '<Modal.Header />',
    },
    {
      code: '<qualification.T3StComp0Nent />',
    },
    {
      code: '<Modal:Header />',
      features: ['jsx namespace'],
    },
    {
      code: '<IGNORED />',
      options: [
        {
          ignore: ['IGNORED'],
        },
      ],
    },
    {
      code: '<Foo_DEPRECATED />',
      options: [
        {
          ignore: ['*_D*D'],
        },
      ],
    },
    {
      code: '<Foo_DEPRECATED />',
      options: [
        {
          ignore: ['*_+(DEPRECATED|IGNORED)'],
        },
      ],
    },
    {
      code: '<$ />',
    },
    {
      code: '<_ />',
    },
    {
      code: '<H1>Hello!</H1>',
    },
    {
      code: '<Typography.P />',
    },
    {
      code: '<Styled.h1 />',
      options: [
        { allowNamespace: true },
      ],
    },
    {
      code: '<_TEST_COMPONENT />',
      options: [
        { allowAllCaps: true, allowLeadingUnderscore: true },
      ],
    },
    {
      code: '<_TestComponent />',
      options: [
        { allowLeadingUnderscore: true },
      ],
    },
  ]),

  invalid: invalids<RuleOptions, MessageIds>([
    {
      code: '<Test_component />',
      errors: [
        {
          messageId: 'usePascalCase',
          data: { name: 'Test_component' },
        },
      ],
    },
    {
      code: '<TEST_COMPONENT />',
      errors: [
        {
          messageId: 'usePascalCase',
          data: { name: 'TEST_COMPONENT' },
        },
      ],
    },
    {
      code: '<YMCA />',
      errors: [
        {
          messageId: 'usePascalCase',
          data: { name: 'YMCA' },
        },
      ],
    },
    {
      code: '<_TEST_COMPONENT />',
      options: [
        { allowAllCaps: true },
      ],
      errors: [
        {
          messageId: 'usePascalOrSnakeCase',
          data: { name: '_TEST_COMPONENT' },
        },
      ],
    },
    {
      code: '<TEST_COMPONENT_ />',
      options: [
        { allowAllCaps: true },
      ],
      errors: [
        {
          messageId: 'usePascalOrSnakeCase',
          data: { name: 'TEST_COMPONENT_' },
        },
      ],
    },
    {
      code: '<TEST-COMPONENT />',
      options: [
        { allowAllCaps: true },
      ],
      errors: [
        {
          messageId: 'usePascalOrSnakeCase',
          data: { name: 'TEST-COMPONENT' },
        },
      ],
    },
    {
      code: '<__ />',
      options: [
        { allowAllCaps: true },
      ],
      errors: [
        {
          messageId: 'usePascalOrSnakeCase',
          data: { name: '__' },
        },
      ],
    },
    {
      code: '<_div />',
      options: [
        { allowLeadingUnderscore: true },
      ],
      errors: [
        {
          messageId: 'usePascalCase',
          data: { name: '_div' },
        },
      ],
    },
    {
      code: '<__ />',
      options: [
        { allowAllCaps: true, allowLeadingUnderscore: true },
      ],
      errors: [
        {
          messageId: 'usePascalOrSnakeCase',
          data: { name: '__' },
        },
      ],
    },
    {
      code: '<$a />',
      errors: [
        {
          messageId: 'usePascalCase',
          data: { name: '$a' },
        },
      ],
    },
    {
      code: '<Foo_DEPRECATED />',
      options: [
        {
          ignore: ['*_FOO'],
        },
      ],
      errors: [
        {
          messageId: 'usePascalCase',
          data: { name: 'Foo_DEPRECATED' },
        },
      ],
    },
    {
      code: '<Styled.h1 />',
      errors: [
        {
          messageId: 'usePascalCase',
          data: { name: 'h1' },
        },
      ],
    },
    {
      code: '<$Typography.P />',
      errors: [
        {
          messageId: 'usePascalCase',
          data: { name: '$Typography' },
        },
      ],
    },
    {
      code: '<STYLED.h1 />',
      options: [
        { allowNamespace: true },
      ],
      errors: [
        {
          messageId: 'usePascalCase',
          data: { name: 'STYLED' },
        },
      ],
    },
  ]),
})
