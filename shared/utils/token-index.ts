import type { ASTNode, SourceCode, Token, Tree } from '#types'

type NodeOrToken = ASTNode | Token

/**
 * Binary search returning the smallest index `i` in `starts` such that
 * `starts[i] >= pos`, or `starts.length` if no such element exists.
 */
export function lowerBoundInt32(starts: Int32Array, pos: number): number {
  let lo = 0
  let hi = starts.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (starts[mid] < pos)
      lo = mid + 1
    else
      hi = mid
  }
  return lo
}

/**
 * Binary search returning the smallest index `i` in `tokens` such that
 * `tokens[i].range[0] >= pos`, or `tokens.length` if no such token exists.
 */
export function lowerBoundToken(tokens: readonly Token[], pos: number): number {
  let lo = 0
  let hi = tokens.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (tokens[mid].range[0] < pos)
      lo = mid + 1
    else
      hi = mid
  }
  return lo
}

export class FastTokenIndex {
  readonly sourceCode: SourceCode
  readonly ast: ASTNode | undefined
  readonly sourceTokensAndComments: readonly Token[] | undefined
  readonly tokens: readonly Token[]
  readonly comments: readonly Tree.Comment[]
  readonly tokensAndComments: readonly Token[]

  private _tokenStarts: Int32Array | null = null
  private _allStarts: Int32Array | null = null
  private _firstTokensByLine: (Token | undefined)[] | null = null
  private _firstTokensStartingOnLine: (Token | undefined)[] | null = null
  private _lastTokensByLine: (Token | undefined)[] | null = null

  constructor(sourceCode: SourceCode) {
    this.sourceCode = sourceCode
    this.ast = sourceCode.ast
    this.sourceTokensAndComments = sourceCode.tokensAndComments
    const rawTokens = sourceCode.ast?.tokens ?? []
    const rawComments = sourceCode.ast?.comments ?? []
    const all = sourceCode.tokensAndComments ?? rawTokens

    // Detect wrapped SourceCodes (e.g., eslint-plugin-vue's <template> proxy) where
    // `tokensAndComments` comes from a different token stream than `ast.tokens`.
    // In a standard stream, `all` is the sorted merge of `rawTokens` and `rawComments`,
    // so its first/last entries must be identical (`===`) to endpoints of `rawTokens` or `rawComments`.
    let isStandardStream = all.length === rawTokens.length + rawComments.length
    if (isStandardStream && all.length > 0) {
      const first = all[0]
      const last = all[all.length - 1]
      isStandardStream
        = (first === rawTokens[0] || first === rawComments[0])
          && (last === rawTokens[rawTokens.length - 1] || last === rawComments[rawComments.length - 1])
    }

    if (isStandardStream) {
      this.tokens = rawTokens
      this.comments = rawComments
      this.tokensAndComments = all
    }
    else {
      const tokens: Token[] = []
      const comments: Tree.Comment[] = []
      for (let i = 0; i < all.length; i++) {
        const t = all[i]
        const type = t.type as string
        if (type === 'Line' || type === 'Block' || type === 'Shebang' || type === 'HTMLComment')
          comments.push(t as Tree.Comment)
        else
          tokens.push(t)
      }
      this.tokens = tokens
      this.comments = comments
      this.tokensAndComments = all
    }
  }

  get tokenStarts(): Int32Array {
    let starts = this._tokenStarts
    if (!starts) {
      const tokens = this.tokens
      const len = tokens.length
      starts = new Int32Array(len)
      for (let i = 0; i < len; i++)
        starts[i] = tokens[i].range[0]
      this._tokenStarts = starts
    }
    return starts
  }

  get allStarts(): Int32Array {
    let starts = this._allStarts
    if (!starts) {
      const all = this.tokensAndComments
      const len = all.length
      starts = new Int32Array(len)
      for (let i = 0; i < len; i++)
        starts[i] = all[i].range[0]
      this._allStarts = starts
    }
    return starts
  }

  lowerBound(pos: number): number {
    return lowerBoundInt32(this.tokenStarts, pos)
  }

  lowerBoundAll(pos: number): number {
    return lowerBoundInt32(this.allStarts, pos)
  }

  /**
   * Returns the index of `token` in `this.tokens` (non-comment tokens), or -1 if not found.
   */
  indexOfToken(token: Token): number {
    const idx = this.lowerBound(token.range[0])
    return idx < this.tokens.length && this.tokens[idx] === token
      ? idx
      : -1
  }

  /**
   * Returns the index of `token` in `this.tokensAndComments`, or -1 if not found.
   */
  indexOfTokenOrComment(token: Token): number {
    const idx = this.lowerBoundAll(token.range[0])
    return idx < this.tokensAndComments.length && this.tokensAndComments[idx] === token
      ? idx
      : -1
  }

  getFirstToken(node: NodeOrToken, skip = 0): Token | null {
    const tokens = this.tokens
    const idx = this.lowerBound(node.range[0]) + skip
    if (idx < tokens.length && tokens[idx].range[1] <= node.range[1])
      return tokens[idx]
    return null
  }

  getFirstTokenMatching(node: NodeOrToken, predicate: (token: Token) => boolean): Token | null {
    const tokens = this.tokens
    const end = node.range[1]
    const len = tokens.length
    for (let i = this.lowerBound(node.range[0]); i < len; i++) {
      const token = tokens[i]
      if (token.range[1] > end)
        break
      if (predicate(token))
        return token
    }
    return null
  }

  getLastToken(node: NodeOrToken, skip = 0): Token | null {
    const tokens = this.tokens
    let idx = this.lowerBound(node.range[1]) - 1
    while (idx >= 0 && tokens[idx].range[1] > node.range[1])
      idx--
    idx -= skip
    if (idx >= 0 && tokens[idx].range[0] >= node.range[0])
      return tokens[idx]
    return null
  }

  getLastTokenMatching(node: NodeOrToken, predicate: (token: Token) => boolean): Token | null {
    const tokens = this.tokens
    const start = node.range[0]
    let idx = this.lowerBound(node.range[1]) - 1
    while (idx >= 0 && tokens[idx].range[1] > node.range[1])
      idx--
    for (; idx >= 0; idx--) {
      const token = tokens[idx]
      if (token.range[0] < start)
        break
      if (predicate(token))
        return token
    }
    return null
  }

  getTokenBefore(nodeOrToken: NodeOrToken, skip = 0): Token | null {
    const idx = this.lowerBound(nodeOrToken.range[0]) - 1 - skip
    return idx >= 0
      ? this.tokens[idx]
      : null
  }

  getTokenBeforeMatching(nodeOrToken: NodeOrToken, predicate: (token: Token) => boolean): Token | null {
    const tokens = this.tokens
    for (let i = this.lowerBound(nodeOrToken.range[0]) - 1; i >= 0; i--) {
      if (predicate(tokens[i]))
        return tokens[i]
    }
    return null
  }

  getTokenBeforeWithComments(nodeOrToken: NodeOrToken, skip = 0): Token | null {
    const idx = this.lowerBoundAll(nodeOrToken.range[0]) - 1 - skip
    return idx >= 0
      ? this.tokensAndComments[idx]
      : null
  }

  getTokenAfter(nodeOrToken: NodeOrToken, skip = 0): Token | null {
    const idx = this.lowerBound(nodeOrToken.range[1]) + skip
    return idx < this.tokens.length
      ? this.tokens[idx]
      : null
  }

  getTokenAfterMatching(nodeOrToken: NodeOrToken, predicate: (token: Token) => boolean): Token | null {
    const tokens = this.tokens
    const len = tokens.length
    for (let i = this.lowerBound(nodeOrToken.range[1]); i < len; i++) {
      if (predicate(tokens[i]))
        return tokens[i]
    }
    return null
  }

  getTokenAfterWithComments(nodeOrToken: NodeOrToken, skip = 0): Token | null {
    const idx = this.lowerBoundAll(nodeOrToken.range[1]) + skip
    return idx < this.tokensAndComments.length
      ? this.tokensAndComments[idx]
      : null
  }

  getFirstTokenBetweenMatching(left: NodeOrToken, right: NodeOrToken, predicate: (token: Token) => boolean): Token | null {
    const tokens = this.tokens
    const end = right.range[0]
    const len = tokens.length
    for (let i = this.lowerBound(left.range[1]); i < len; i++) {
      const token = tokens[i]
      if (token.range[1] > end)
        break
      if (predicate(token))
        return token
    }
    return null
  }

  commentsExistBetween(left: NodeOrToken, right: NodeOrToken): boolean {
    const comments = this.comments
    if (comments.length === 0)
      return false
    const idx = lowerBoundToken(comments, left.range[1])
    return idx < comments.length && comments[idx].range[1] <= right.range[0]
  }

  getCommentsBetween(left: NodeOrToken, right: NodeOrToken): Tree.Comment[] {
    const comments = this.comments
    if (comments.length === 0)
      return []
    const startIdx = lowerBoundToken(comments, left.range[1])
    const end = right.range[0]
    if (startIdx >= comments.length || comments[startIdx].range[1] > end)
      return []
    const result: Tree.Comment[] = []
    for (let i = startIdx; i < comments.length; i++) {
      const c = comments[i]
      if (c.range[1] > end)
        break
      result.push(c)
    }
    return result
  }

  /**
   * Fast equivalent of `sourceCode.isSpaceBetween(first, second)` without cursor allocations.
   */
  isSpaceBetween(first: NodeOrToken | null | undefined, second: NodeOrToken | null | undefined): boolean {
    if (!first || !second)
      return false
    const f0 = first.range[0]
    const f1 = first.range[1]
    const s0 = second.range[0]
    const s1 = second.range[1]

    if ((f0 <= s0 && f1 > s0) || (s0 <= f0 && s1 > f0))
      return false

    const startNode = f1 <= s0
      ? first
      : second
    const endNode = f1 <= s0
      ? second
      : first

    const all = this.tokensAndComments
    const allStarts = this.allStarts
    let i = lowerBoundInt32(allStarts, startNode.range[1]) - 1
    while (i >= 0 && all[i].range[1] > startNode.range[1])
      i--
    if (i < 0 || all[i].range[0] < startNode.range[0])
      i = lowerBoundInt32(allStarts, startNode.range[0])

    let j = lowerBoundInt32(allStarts, endNode.range[0])
    if (j >= all.length || all[j].range[1] > endNode.range[1])
      j = lowerBoundInt32(allStarts, endNode.range[0])

    if (i < 0 || j >= all.length)
      return false

    if (i + 1 === j)
      return all[i].range[1] !== all[j].range[0]

    for (let k = i; k < j; k++) {
      if (all[k].range[1] !== all[k + 1].range[0])
        return true
    }
    return false
  }

  /**
   * Dense 1-based array mapping line number -> first token or comment on that line.
   * Matches `TokenInfo`'s exact semantics (including multi-line tokens whose end line has non-whitespace).
   */
  getFirstTokensByLine(): (Token | undefined)[] {
    if (this._firstTokensByLine)
      return this._firstTokensByLine

    const linesLen = this.sourceCode.lines.length
    const byLine: (Token | undefined)[] = new Array(linesLen + 1)
    const tokens = this.tokensAndComments
    const text = this.sourceCode.text

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i]
      const startLine = token.loc.start.line

      if (byLine[startLine] === undefined)
        byLine[startLine] = token

      const endLine = token.loc.end.line
      if (endLine !== startLine && byLine[endLine] === undefined) {
        const endCol = token.loc.end.column
        if (endCol > 0 && text.slice(token.range[1] - endCol, token.range[1]).trim())
          byLine[endLine] = token
      }
    }

    this._firstTokensByLine = byLine
    return byLine
  }

  /**
   * Dense 1-based array mapping line number -> first token or comment whose `loc.start.line` equals that line.
   */
  getFirstTokensStartingOnLine(): (Token | undefined)[] {
    if (this._firstTokensStartingOnLine)
      return this._firstTokensStartingOnLine

    const linesLen = this.sourceCode.lines.length
    const byLine: (Token | undefined)[] = new Array(linesLen + 1)
    const tokens = this.tokensAndComments

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i]
      const startLine = token.loc.start.line
      if (byLine[startLine] === undefined)
        byLine[startLine] = token
    }

    this._firstTokensStartingOnLine = byLine
    return byLine
  }

  /**
   * Dense 1-based array mapping line number -> last token or comment ending on that line.
   */
  getLastTokensByLine(): (Token | undefined)[] {
    if (this._lastTokensByLine)
      return this._lastTokensByLine

    const linesLen = this.sourceCode.lines.length
    const byLine: (Token | undefined)[] = new Array(linesLen + 1)
    const tokens = this.tokensAndComments

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i]
      byLine[token.loc.end.line] = token
    }

    this._lastTokensByLine = byLine
    return byLine
  }
}

const tokenIndexCache = new WeakMap<SourceCode, FastTokenIndex>()

export function getTokenIndex(sourceCode: SourceCode): FastTokenIndex {
  let index = tokenIndexCache.get(sourceCode)
  // Re-validate stream identity because runtimes like oxlint reuse a single
  // `context.sourceCode` object across files.
  if (
    !index
    || index.sourceTokensAndComments !== sourceCode.tokensAndComments
    || index.ast !== sourceCode.ast
  ) {
    index = new FastTokenIndex(sourceCode)
    tokenIndexCache.set(sourceCode, index)
  }
  return index
}
