/* GENERATED, DO NOT EDIT DIRECTLY */

/* @checksum: cewy90l4sV-TIoaJbrMlRMDuqqm5FEZj5Z_pkWwofJI */

export type NewParensSchema0 = 'always' | 'never'

export interface NewParensSchema1 {
  overrides?: {
    anonymousClasses?: 'always' | 'never' | 'ignore'
  }
}

export type NewParensRuleOptions = [
  NewParensSchema0?,
  NewParensSchema1?,
]

export type RuleOptions = NewParensRuleOptions
export type MessageIds = 'missing' | 'unnecessary'
