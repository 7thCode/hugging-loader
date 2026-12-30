import { describe, expect, it } from 'vitest'

import { parseSearchQuery } from '../src/lib/searchQuery'

describe('parseSearchQuery', () => {
  it('量子化の単語を検索文字列から分離する', () => {
    expect(parseSearchQuery('llama 8B Q4_K_M')).toEqual({ text: 'llama 8B', quants: ['Q4_K_M'] })
  })

  it('小文字でも認識し、量子化のみなら検索文字列は空になる', () => {
    expect(parseSearchQuery('  bf16 ')).toEqual({ text: '', quants: ['BF16'] })
  })

  it('系統指定と入力途中の指定は該当する全種類に展開する', () => {
    expect(parseSearchQuery('IQ4').quants).toEqual(['IQ4_XS', 'IQ4_NL'])
    expect(parseSearchQuery('Q4_K_').quants).toContain('Q4_K_S')
    expect(parseSearchQuery('Q4_K_').quants).not.toContain('Q4_0')
  })

  it('複数指定は重複なく合わせる', () => {
    expect(parseSearchQuery('q8_0 Q8_0 f16').quants).toEqual(['Q8_0', 'F16'])
  })

  it('量子化でない単語やリポジトリ名の一部はそのまま残す', () => {
    const raw = 'Qwen F1 Q9 foo-Q4_K_M-GGUF Llama-3-8B'
    expect(parseSearchQuery(raw)).toEqual({ text: raw, quants: [] })
  })
})
