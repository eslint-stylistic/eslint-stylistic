/* GENERATED, DO NOT EDIT DIRECTLY */

/* @checksum: r9bu9H-pklgToPSf7uaovucU7GZYvWeVswluPmOySWE */

export interface NoMultiSpacesSchema0 {
  exceptions?: {
    [k: string]: boolean
  }
  ignoreEOLComments?: boolean
  includeTabs?: boolean | 'as-multiple-spaces'
}

export type NoMultiSpacesRuleOptions = [
  NoMultiSpacesSchema0?,
]

export type RuleOptions = NoMultiSpacesRuleOptions
export type MessageIds = 'multipleSpaces'
