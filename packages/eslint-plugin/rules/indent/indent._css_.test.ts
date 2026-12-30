import { expect, it } from 'vitest'
import rule from './indent'

// ESLint with `meta.languages` support rejects this rule for CSS at
// config time (see ../meta-languages.test.ts). The guard in `create`
// still matters on older ESLint versions, which ignore
// `meta.languages`: a non-ESTree source code must be ignored instead
// of crashing.
it('ignores non-ESTree source code', () => {
  const context = {
    options: [],
    sourceCode: {},
  }

  expect(rule.create(context as never)).toEqual({})
})
