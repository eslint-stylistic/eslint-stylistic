/* GENERATED, DO NOT EDIT DIRECTLY */

/* @checksum: y8NiDtFCEpktA9a51PJjggKjV091XFT51N3yfiwLG_g */

export interface NoMultipleEmptyLinesSchema0 {
  max: number
  maxEOF?: number
  maxBOF?: number
  maxAfterImports?: number
}

export type NoMultipleEmptyLinesRuleOptions = [
  NoMultipleEmptyLinesSchema0?,
]

export type RuleOptions = NoMultipleEmptyLinesRuleOptions
export type MessageIds =
  | 'blankBeginningOfFile'
  | 'blankEndOfFile'
  | 'consecutiveBlank'
