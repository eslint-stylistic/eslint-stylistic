import type { Linter } from 'eslint'
import type { Configs } from '../dts/configs'
import { createAllConfigs } from '#utils/configs-all'
import { warnDeprecation } from '#utils/index'
import plugin from '../src/plugin'
import { customize, presetIgnores } from './customize'
import disableLegacy from './disable-legacy'

export type * from './customize'

const allConfigsIgnore = [
  // Exclude all JSX rules
  /^jsx-/,
  // https://github.com/eslint-stylistic/eslint-stylistic/pull/548
  /^curly-newline$/,
]

let _all: Linter.Config | undefined
let _recommended: Linter.Config | undefined

function getAll(): Linter.Config {
  return _all ??= {
    ...createAllConfigs(plugin, '@stylistic', name => !allConfigsIgnore.some(re => re.test(name))),
    // Same scoping as the recommended preset: most of these rules
    // only support the JavaScript language.
    ignores: [...presetIgnores],
  } as Linter.Config
}

function getRecommended(): Linter.Config {
  return _recommended ??= customize()
}

const target = {
  'disable-legacy': disableLegacy,
  'customize': customize,
  get 'recommended'() {
    return getRecommended()
  },
  get 'recommended-flat'() {
    return getRecommended()
  },
  get 'all'() {
    return getAll()
  },
  get 'all-flat'() {
    return getAll()
  },
} as Configs

export const configs = new Proxy<Configs>(target, {
  get(t, p, receiver) {
    const prop = p.toString()
    if (prop.endsWith('-flat'))
      warnDeprecation(`config("${prop}")`, `"${prop.replace('-flat', '')}"`)

    return Reflect.get(t, p, receiver)
  },
})
