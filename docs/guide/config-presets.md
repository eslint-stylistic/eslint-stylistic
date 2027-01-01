# Shared Configurations

[ESLint shareable configurations](https://eslint.org/docs/latest/extend/shareable-configs) exist to provide a comprehensive list of rules settings that you can start with. ESLint Stylistic maintains a few built-in configurations that you can use out of the box, or as the foundation for your own custom configuration.

::: info Versioning Policy
We consider adding new rules or tweaking options in the shared configurations as **non-breaking** changes. We will try to only make necessary changes in minor releases.
:::

## Configuration Factory

Fine-tuned shared configuration with clean and consistent code style.

Formatting and stylistic rules are always opinionated. We want to provide shared configurations to simplify the usage, while still allowing you to customize the rules to your own preferences. So, different from other ESLint plugins, we provide a **factory function** with some high-level options you can customize.

::: code-group

```js [Flat Config]
// eslint.config.js
import stylistic from '@stylistic/eslint-plugin'

export default [
  stylistic.configs.customize({
    // the following options are the default values
    indent: 2,
    quotes: 'single',
    semi: false,
    jsx: true,
    // ...
  }),
  // ...your other config items
]
```

```js [Legacy Config]
// Legacy config is no longer supported in v4+
// Please use v3.x if you need to use legacy config
// We encourage you to migrate to flat config soon

// .eslintrc.js
const stylistic = require('@stylistic/eslint-plugin')

const customized = stylistic.configs.customize({
  // the following options are the default values
  indent: 2,
  quotes: 'single',
  semi: false,
  jsx: true,
  // ...
})

module.exports = {
  plugins: [
    '@stylistic'
  ],
  rules: {
    ...customized.rules,
    // ...your other rules
  }
}
```

:::

Refer to the [source code](https://github.com/eslint-stylistic/eslint-stylistic/blob/main/packages/eslint-plugin/configs/customize.ts) for the full list of configured rules.

Since most of their rules only support the JavaScript language, the presets ignore known non-JavaScript files (`**/*.css`, `**/*.json`, `**/*.jsonc`, `**/*.json5` and `**/*.md`). This keeps them from being enabled for those languages when they are linted in the same config, while parser-configured files such as Vue, Svelte, Astro and MDX stay covered. Other non-JavaScript languages still need excluding in your own config.

The exclusion is by file extension, so it also skips files with those extensions that are parsed as JavaScript, such as JSON linted through `jsonc-eslint-parser`. That is deliberate: dropping the JSON exclusions would make the presets throw for the `@eslint/json` language instead. If you parse JSON as JavaScript and want rules such as `eol-last` on those files, enable them in a separate config block that registers the plugin again, as shown below for CSS.

Rules that support other languages, such as `eol-last`, can be enabled for those files in a separate config block. Register the plugin again in that block, since the preset does not apply to the ignored files:

```js
import css from '@eslint/css'
import stylistic from '@stylistic/eslint-plugin'

export default [
  stylistic.configs.recommended,
  {
    files: ['**/*.css'],
    plugins: {
      css,
      '@stylistic': stylistic,
    },
    language: 'css/css',
    rules: {
      '@stylistic/eol-last': 'error',
    },
  },
]
```

::: info Rules' Default
Please note that not all rules are used and options configured for each rule might be different from rules' own default values.
:::

### Overriding a rule

`customize({ quotes: 'double' })` still allows backticks around plain strings because the preset sets `allowTemplateLiterals` to `'always'`. To require double quotes for plain strings while keeping template literals with interpolation, override [`@stylistic/quotes`](/rules/quotes) after the preset:

```js
import stylistic from '@stylistic/eslint-plugin'

export default [
  stylistic.configs.customize({ quotes: 'double' }),
  {
    rules: {
      '@stylistic/quotes': ['error', 'double', { allowTemplateLiterals: 'never' }],
    },
  },
]
```

If the same config also lints the files the presets ignore (CSS, JSON or Markdown), an unscoped override like the one above also applies to those files, where the preset does not register the plugin, and ESLint throws `Could not find plugin "@stylistic"`. Scope the override to your JavaScript files with `files`, or register the plugin in the override block.

## Static Configurations

We also provide a pre-generated static configuration from the [factory function](#configuration-factory) for you to use easily, if you agree with our defaults.

The default options are:

```js
{
  indent: 2,
  quotes: 'single',
  semi: false,
  jsx: true,
}
```

::: code-group

```js [Flat Config]
// eslint.config.js
import stylistic from '@stylistic/eslint-plugin'

export default [
  stylistic.configs.recommended,
  // ...your other config items
]
```

```js [Legacy Config]
// Legacy config is no longer supported in v4+
// Please use v3.x if you need to use legacy config
// We encourage you to migrate to flat config soon

// .eslintrc.js
module.exports = {
  extends: [
    'plugin:@stylistic/recommended-extends'
  ],
  rules: {
    // ...your other rules
  }
}
```

:::

## Enable All Available Rules

If you want to enable all rules with their default options (not recommended), we also provide a config for that:

::: warning
Many rules in ESLint Stylistic are migrated from ESLint's 10 years of codebase. For the compatibility, we kept the original default options of each rule. They might be designed in different time with different philosophy, so their default options might not always work the best together. We recommend you to use the [factory function](#configuration-factory), a fine-tuned configuration with clean and consistent code style.
:::

::: code-group

```js [Flat Config]
// eslint.config.js
import stylistic from '@stylistic/eslint-plugin'

export default [
  stylistic.configs.all,
  // ...your other config items
]
```

```js [Legacy Config]
// Legacy config is no longer supported in v4+
// Please use v3.x if you need to use legacy config
// We encourage you to migrate to flat config soon

// .eslintrc.js
module.exports = {
  extends: [
    'plugin:@stylistic/all-extends'
  ],
  rules: {
    // ...your other rules
  }
}
```

:::

::: info

Due to the compatibility between rules, the `all` config is does not include JSX rules and non-fixable rules. You may need to configure them manually.

:::

## Disabling Legacy Rules

If you are extending some presets that still include legacy rules and haven't migrated, we provide configuration presets to disable them all.

Learn more in the [Migration Guide](/guide/migration#disable-legacy-rules).
