import type { Rule } from 'eslint'
import type { RuleContext, RuleListener, RuleWithMetaAndName } from '#types'
import { warnDeprecation } from '.'
import { deepMerge, isObjectNotArray } from './merge'

export interface RuleDocs {
  experimental?: boolean
}

export function createRule<
  TOptions extends readonly unknown[],
  TMessageIds extends string,
>({ name, create, meta }: Readonly<RuleWithMetaAndName<TOptions, TMessageIds, RuleDocs>>): Rule.RuleModule {
  const defaultOptions = (meta.defaultOptions ?? []) as unknown as TOptions
  const defaultOptionsLen = defaultOptions.length

  // Element-wise 1-slot inline cache: ESLint creates a fresh `context.options` array
  // per file, while its element references (primitives or config objects) stay identical.
  let lastLen = -1
  let lastOpt0: unknown
  let lastOpt1: unknown
  let lastOpt2: unknown
  let lastRaw: readonly unknown[] | null = null
  let lastMerged: TOptions = defaultOptions

  let deprecatedReplacedBy: string | undefined
  if (meta.deprecated && typeof meta.deprecated !== 'boolean' && meta.deprecated.replacedBy) {
    deprecatedReplacedBy = meta.deprecated.replacedBy
      .map(({ rule, plugin }) => `"${rule?.name}"${plugin?.name
        ? ` in "${plugin.name}"`
        : ''}`)
      .join(', ')
  }

  return {
    create: ((
      context: Readonly<RuleContext<TMessageIds, TOptions>>,
    ): RuleListener => {
      if (meta.deprecated)
        warnDeprecation(`rule("${name}")`, deprecatedReplacedBy)

      const rawOptions = context.options
      const rawLen = rawOptions.length
      if (rawLen === 0)
        return create(context, defaultOptions)

      if (rawLen === lastLen) {
        if (
          rawLen === 1
            ? rawOptions[0] === lastOpt0
            : rawLen === 2
              ? rawOptions[0] === lastOpt0 && rawOptions[1] === lastOpt1
              : rawLen === 3
                ? rawOptions[0] === lastOpt0 && rawOptions[1] === lastOpt1 && rawOptions[2] === lastOpt2
                : lastRaw !== null && rawOptions.every((opt, idx) => opt === lastRaw![idx])
        ) {
          return create(context, lastMerged)
        }
      }

      const optionsCount = rawLen > defaultOptionsLen
        ? rawLen
        : defaultOptionsLen
      const merged = new Array(optionsCount)
      for (let i = 0; i < optionsCount; i++) {
        const ctxOpt = rawOptions[i]
        const defOpt = defaultOptions[i]
        if (isObjectNotArray(ctxOpt) && isObjectNotArray(defOpt))
          merged[i] = deepMerge(defOpt, ctxOpt)
        else
          merged[i] = ctxOpt ?? defOpt
      }

      lastLen = rawLen
      lastOpt0 = rawOptions[0]
      lastOpt1 = rawOptions[1]
      lastOpt2 = rawOptions[2]
      lastRaw = rawLen > 3
        ? rawOptions.slice()
        : null
      lastMerged = merged as unknown as TOptions

      return create(context, lastMerged)
    }) as any,
    meta: {
      ...meta,
      docs: {
        ...meta.docs,
        url: `https://eslint.style/rules/${name}`,
      },
    } as any,
  }
}
