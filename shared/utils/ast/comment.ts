import type { Tree } from '#types'

/**
 * @see https://www.typescriptlang.org/docs/handbook/triple-slash-directives.html
 */
const TRIPLE_SLASH_REFERENCE_PATTERN = /^\/\s*<(?:reference|amd-)/u

/**
 * @see https://tc39.es/ecma426/#sec-linking-generated-code
 */
const SOURCE_MAP_COMMENT_PATTERN = /^[#@][ \t]+source(?:Mapping)?URL=/u

const BUNDLER_ANNOTATION_PATTERN = /^[#@]__(?:PURE|NO_SIDE_EFFECTS)__(?=\s|$)/u

const COMMENT_DIRECTIVE_PATTERNS = [
  /^\s*eslint/u,
  /^\s*oxlint-(?:disable(?:-next-line|-line)?|enable)(?=\s|$)/u,
  /^\s*@ts-(?:expect-error|ignore|nocheck|check)(?![\w-])/u,
  /^\s*prettier-ignore(?![\w-])/u,
  /^\s*oxfmt-ignore\s*$/u,
  /^\s*[vc]8\s+ignore(?![\w-])/u,
  /^\s*node:coverage\s+(?:disable|enable|ignore\s+next)(?![\w-])/u,
  /^\s*webpack(?:ChunkName|FetchPriority|Mode|Exports|Include|Exclude|Prefetch|Preload|Ignore)\s*:/u,
  /^\s*jshint\s+/u,
  /^\s*jslint\s+/u,
  /^\s*istanbul\s+/u,
  /^\s*globals?\s+/u,
  /^\s*exported\s+/u,
  /^\s*jscs/u,
  /^\s*(?:todo|fixme)(?![\w-])/iu,
  /^\s*cspell:/u,
  /^\s*biome-ignore/u,
  /^\s*#(?:end)?region(?![\w-])/u,
  TRIPLE_SLASH_REFERENCE_PATTERN,
] as const

/**
 * Checks if a comment contains a directive that must retain its position and form.
 */
export function isDirectiveComment(comment: Tree.Comment): boolean {
  return COMMENT_DIRECTIVE_PATTERNS.some(pattern => pattern.test(comment.value))
}

/**
 * Checks if a comment is a triple-slash reference directive (e.g., `/// <reference types="..." />`)
 */
export function isTripleSlashReference(comment: Tree.Comment): comment is Tree.LineComment {
  return comment.type === 'Line' && TRIPLE_SLASH_REFERENCE_PATTERN.test(comment.value)
}

/**
 * Checks if a comment is a source map or source URL pragma (e.g., `//# sourceMappingURL=...`).
 */
export function isSourceMapComment(comment: Tree.Comment): boolean {
  return SOURCE_MAP_COMMENT_PATTERN.test(comment.value)
}

/**
 * Checks if a comment is a bundler tree-shaking annotation (e.g., `//#__PURE__`, `//#__NO_SIDE_EFFECTS__`).
 */
export function isBundlerAnnotationComment(comment: Tree.Comment): boolean {
  return BUNDLER_ANNOTATION_PATTERN.test(comment.value)
}
