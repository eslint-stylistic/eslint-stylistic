import type { Token } from '#types'
import type { TokenInfo } from './token-info'
import { getTokenIndex, lowerBoundInt32 } from '#utils/token-index'
import { IndexMap } from './index-map'
import { OffsetDescriptorStorage } from './offset-descriptor'

const LEADING_NEWLINE_RE = /^\s*?\n/u

function startsWithWhitespaceAndNewline(value: string): boolean {
  const ch = value.charCodeAt(0)
  if (ch === 10)
    return true
  if (ch > 32 && ch < 0xA0)
    return false
  return LEADING_NEWLINE_RE.test(value)
}

/**
 * A class to store information on desired offsets of tokens from each other.
 * Indexed by dense token positions in `sourceCode.tokensAndComments` for compact memory
 * and fast range updates.
 */
export class OffsetStorage {
  _tokenInfo: TokenInfo
  _tokens: readonly Token[]
  _allStarts: Int32Array
  _indentSize: number
  _indentType: string
  _indexMap: IndexMap
  _descriptors: OffsetDescriptorStorage
  _lockedFirstTokens: Map<number, Token> = new Map()
  _desiredIndentCache: (string | undefined)[]
  _ignoredTokens: Uint8Array
  _indentStringCache: string[]

  /**
   * @param tokenInfo a TokenInfo instance
   * @param indentSize The desired size of each indentation level
   * @param indentType The indentation character
   * @param _maxIndex Unused legacy parameter kept for signature compatibility
   */
  constructor(tokenInfo: TokenInfo, indentSize: number, indentType: string, _maxIndex: number) {
    this._tokenInfo = tokenInfo
    const tokenIndex = getTokenIndex(tokenInfo.sourceCode)
    this._tokens = tokenIndex.tokensAndComments
    this._allStarts = tokenIndex.allStarts
    this._indentSize = indentSize
    this._indentType = indentType

    const tokenCount = this._tokens.length
    this._indexMap = new IndexMap(tokenCount)
    this._descriptors = new OffsetDescriptorStorage()
    this._indexMap.insert(0, this._descriptors.create(0, null, -1, false))
    this._desiredIndentCache = new Array(tokenCount)
    this._ignoredTokens = new Uint8Array(tokenCount)
    this._indentStringCache = ['']
  }

  _getTokenIndex(token: Token): number {
    return lowerBoundInt32(this._allStarts, token.range[0])
  }

  _getOffsetDescriptorIndexByIdx(idx: number): number {
    return this._indexMap.findLastNotAfter(idx)
  }

  _getIndentString(count: number): string {
    const cache = this._indentStringCache
    let str = cache[count]
    if (str === undefined) {
      str = this._indentType.repeat(count)
      if (count <= 64)
        cache[count] = str
    }
    return str
  }

  /**
   * Sets the offset column of token B to match the offset column of token A.
   */
  matchOffsetOf(baseToken: Token, offsetToken: Token) {
    const idx = this._getTokenIndex(offsetToken)
    this._lockedFirstTokens.set(idx, baseToken)
  }

  /**
   * Sets the desired offset of a single token.
   */
  setDesiredOffset(token: Token | undefined | null, fromToken: Token | undefined | null, offset: number): void {
    if (!token || fromToken === token)
      return

    const allStarts = this._allStarts
    const idx = lowerBoundInt32(allStarts, token.range[0])

    const fromIdx = fromToken
      ? lowerBoundInt32(allStarts, fromToken.range[0])
      : -1
    const descriptorToInsert = this._descriptors.create(offset, fromToken, fromIdx, false)
    const descriptorAfterRange = this._indexMap.findLastNotAfter(idx + 1)
    this._indexMap.insert(idx, descriptorToInsert)
    this._indexMap.insert(idx + 1, descriptorAfterRange)
  }

  /**
   * Sets the desired offset of all tokens in a character range `[range[0], range[1])`.
   */
  setDesiredOffsets(range: [number, number], fromToken: Token | null | undefined, offset: number, force = false) {
    const allStarts = this._allStarts
    const startIdx = lowerBoundInt32(allStarts, range[0])
    const endIdx = lowerBoundInt32(allStarts, range[1])

    if (startIdx >= endIdx)
      return

    const fromIdx = fromToken
      ? lowerBoundInt32(allStarts, fromToken.range[0])
      : -1
    const descriptorToInsert = this._descriptors.create(offset, fromToken, fromIdx, force)
    const descriptorAfterRange = this._indexMap.findLastNotAfter(endIdx)

    const fromTokenIsInRange = !!fromToken && fromToken.range[0] >= range[0] && fromToken.range[1] <= range[1]
    const fromTokenDescriptor = fromTokenIsInRange
      ? this._indexMap.findLastNotAfter(fromIdx)
      : 0

    if (startIdx + 1 < endIdx)
      this._indexMap.deleteRange(startIdx + 1, endIdx)

    this._indexMap.insert(startIdx, descriptorToInsert)

    if (fromTokenIsInRange) {
      this._indexMap.insert(fromIdx, fromTokenDescriptor)
      this._indexMap.insert(fromIdx + 1, descriptorToInsert)
    }

    this._indexMap.insert(endIdx, descriptorAfterRange)
  }

  /**
   * Gets the desired indent of a token
   */
  getDesiredIndent(token: Token): string {
    const idx = lowerBoundInt32(this._allStarts, token.range[0])
    return this._getDesiredIndentByIdx(token, idx)
  }

  _getDesiredIndentByIdx(token: Token, idx: number): string {
    const cached = this._desiredIndentCache[idx]
    if (cached !== undefined)
      return cached

    let result: string
    if (this._ignoredTokens[idx]) {
      result = this._tokenInfo.getTokenIndent(token)
    }
    else {
      const lockedFirstToken = this._lockedFirstTokens.size > 0
        ? this._lockedFirstTokens.get(idx)
        : undefined
      if (lockedFirstToken) {
        const firstTokenOfLine = this._tokenInfo.getFirstTokenOfLine(lockedFirstToken)!
        if (firstTokenOfLine.loc.start.line === lockedFirstToken.loc.start.line) {
          result = this.getDesiredIndent(firstTokenOfLine)
            + this._getIndentString(lockedFirstToken.loc.start.column - firstTokenOfLine.loc.start.column)
        }
        else {
          // The line starts inside a token that begins on an earlier line (like a multiline JSX text),
          // so align with the locked token's own column.
          result = this._getIndentString(lockedFirstToken.loc.start.column)
        }
      }
      else {
        const descIdx = this._getOffsetDescriptorIndexByIdx(idx)
        const from = this._descriptors.getFromToken(descIdx)
        const force = this._descriptors.getForce(descIdx)
        const descOffset = this._descriptors.getOffset(descIdx)

        const offset = (
          from
          && from.loc.start.line === token.loc.start.line
          && !force
          && !startsWithWhitespaceAndNewline(token.value)
        )
          ? 0
          : descOffset * this._indentSize

        const baseIndent = from
          ? this._getDesiredIndentByIdx(from, this._descriptors.getFromIndex(descIdx))
          : ''
        const rounded = Math.round(offset)
        result = rounded === 0
          ? baseIndent
          : baseIndent + this._getIndentString(rounded)
      }
    }

    this._desiredIndentCache[idx] = result
    return result
  }

  /**
   * Ignores a token, preventing it from being reported.
   */
  ignoreToken(token: Token) {
    if (this._tokenInfo.isFirstTokenOfLine(token)) {
      const idx = lowerBoundInt32(this._allStarts, token.range[0])
      if (idx < this._ignoredTokens.length)
        this._ignoredTokens[idx] = 1
    }
  }

  /**
   * Gets the first token that the given token's indentation is dependent on
   */
  getFirstDependency(token: Token) {
    return this._descriptors.getFromToken(this._getOffsetDescriptorIndexByIdx(lowerBoundInt32(this._allStarts, token.range[0])))
  }
}
