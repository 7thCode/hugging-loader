import { QUANT_TYPES } from '../../../shared/ipc-types'

export interface SearchQuery {
  text: string // Hugging Face の検索に送る文字列
  quants: string[] // 検索語から認識した量子化タイプ
}

// "Q4" や "IQ3_X" のような入力途中・系統指定の形。"Qwen" は一致しない。
const QUANT_PREFIX_PATTERN = /^[IT]?Q\d/

function matchQuants(token: string): string[] {
  const upper = token.toUpperCase()
  if (QUANT_PREFIX_PATTERN.test(upper)) {
    return QUANT_TYPES.filter((quant) => quant.startsWith(upper))
  }
  // F16 / BF16 / F32 は完全一致のみ
  return QUANT_TYPES.filter((quant) => quant === upper)
}

// 空白区切りの単語単位で分類する。リポジトリ名の一部("foo-Q4_K_M-GGUF")は分解しない。
export function parseSearchQuery(raw: string): SearchQuery {
  const tokens = raw.split(/\s+/).filter(Boolean)
  const classified = tokens.map((token) => ({ token, quants: matchQuants(token) }))
  return {
    text: classified
      .filter((c) => c.quants.length === 0)
      .map((c) => c.token)
      .join(' '),
    quants: [...new Set(classified.flatMap((c) => c.quants))]
  }
}
