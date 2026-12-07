import type { ASTNode, SourceCode, Token } from '#types'
import { getTokenIndex } from '#utils/token-index'

/**
 * A helper class to get token-based info related to indentation
 */
export class TokenInfo {
  sourceCode: SourceCode
  firstTokensByLine: (Token | undefined)[]

  /**
   * @param sourceCode A SourceCode object
   */
  constructor(sourceCode: SourceCode) {
    this.sourceCode = sourceCode
    this.firstTokensByLine = getTokenIndex(sourceCode).getFirstTokensByLine()
  }

  /**
   * Gets the first token on a given token's line
   * @param token a node or token
   * @returns The first token on the given line
   */
  getFirstTokenOfLine(token: Token | ASTNode) {
    return this.firstTokensByLine[token.loc.start.line]
  }

  /**
   * Gets the first token on a given 1-based line number
   */
  getFirstTokenOfLineNumber(line: number) {
    return this.firstTokensByLine[line]
  }

  /**
   * Determines whether a token is the first token in its line
   * @param token The token
   * @returns `true` if the token is the first on its line
   */
  isFirstTokenOfLine(token: Token | ASTNode) {
    return this.firstTokensByLine[token.loc.start.line] === token
  }

  /**
   * Get the actual indent of a token
   * @param token Token to examine. This should be the first token on its line.
   * @returns The indentation characters that precede the token
   */
  getTokenIndent(token: Token) {
    return this.sourceCode.text.slice(token.range[0] - token.loc.start.column, token.range[0])
  }
}
