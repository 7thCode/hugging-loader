import type {
  GgufHeaderResponse,
  GgufMetadataEntry,
  GgufScalar,
  GgufTensorInfo
} from '../../../shared/ipc-types'
import { formatBytes } from './format'

// GgufDialog の表示用ロジック。DOM に依存しない純粋関数だけを置く。

// Rendering thousands of rows at once makes the dialog sluggish; the filter box finds the rest.
export const MAX_ROWS = 500
const LONG_STRING_LENGTH = 120

export interface LabeledValue {
  label: string
  value: string
}

const jaNumber = (n: number): string => n.toLocaleString('ja-JP')

export function formatScalar(value: GgufScalar, type?: string): string {
  if (typeof value === 'number') {
    // float32 values arrive widened to double (0.00001 -> 0.000009999999747...); show the float32 form.
    if (type === 'float32') return String(parseFloat(value.toPrecision(7)))
    return jaNumber(value)
  }
  return String(value)
}

export function formatPreviewItem(item: GgufScalar): string {
  return typeof item === 'string' ? JSON.stringify(item) : String(item)
}

/** 配列メタデータの `[a, b, c, …]` 表示。プレビューより要素が多ければ末尾に省略記号を付ける。 */
export function formatArrayPreview(array: NonNullable<GgufMetadataEntry['array']>): string {
  const items = array.preview.map(formatPreviewItem).join(', ')
  return `[${items}${array.length > array.preview.length ? ', …' : ''}]`
}

/** 長い文字列・複数行の文字列は折り返し表示(`<pre>`)にする。 */
export function isLongText(value: GgufScalar | null): value is string {
  return typeof value === 'string' && (value.length > LONG_STRING_LENGTH || value.includes('\n'))
}

function findEntry(metadata: GgufMetadataEntry[], key: string): GgufMetadataEntry | undefined {
  return metadata.find((entry) => entry.key === key)
}

function scalarText(metadata: GgufMetadataEntry[], key: string): string | null {
  const entry = findEntry(metadata, key)
  return entry?.value == null ? null : formatScalar(entry.value, entry.type)
}

export function buildStats(header: GgufHeaderResponse): LabeledValue[] {
  return [
    { label: 'GGUFバージョン', value: String(header.version) },
    { label: 'テンソル数', value: jaNumber(header.tensorCount) },
    { label: 'メタデータ数', value: jaNumber(header.metadataCount) },
    { label: 'ファイルサイズ', value: formatBytes(header.fileSize) },
    { label: 'ヘッダーサイズ', value: formatBytes(header.headerSize) },
    {
      label: `データ開始位置（アライメント ${header.alignment}）`,
      value: `${jaNumber(header.dataOffset)} B`
    }
  ]
}

/** モデルの要約。値が取れない項目は出さない。 */
export function buildSummary(header: GgufHeaderResponse): LabeledValue[] {
  const { metadata } = header
  const arch = findEntry(metadata, 'general.architecture')?.value
  const prefix = typeof arch === 'string' ? arch : null
  // アーキテクチャ名が分からないと `<arch>.xxx` のキーを引けない。
  const archScalar = (suffix: string): string | null =>
    prefix ? scalarText(metadata, `${prefix}.${suffix}`) : null
  const heads = archScalar('attention.head_count')
  const kvHeads = archScalar('attention.head_count_kv')
  const vocab = findEntry(metadata, 'tokenizer.ggml.tokens')?.array?.length

  const items: { label: string; value: string | null }[] = [
    { label: 'アーキテクチャ', value: scalarText(metadata, 'general.architecture') },
    { label: 'モデル名', value: scalarText(metadata, 'general.name') },
    {
      label: '量子化 (file_type)',
      value: header.fileTypeName ?? scalarText(metadata, 'general.file_type')
    },
    { label: 'コンテキスト長', value: archScalar('context_length') },
    { label: '埋め込み次元', value: archScalar('embedding_length') },
    { label: 'レイヤー数', value: archScalar('block_count') },
    {
      label: 'アテンションヘッド数',
      value: heads && kvHeads ? `${heads}（KV: ${kvHeads}）` : heads
    },
    { label: '語彙数', value: vocab !== undefined ? jaNumber(vocab) : null },
    { label: 'トークナイザー', value: scalarText(metadata, 'tokenizer.ggml.model') }
  ]
  return items.filter((item): item is LabeledValue => Boolean(item.value))
}

/** `needle` は小文字・trim 済みの絞り込み語。空なら全件。 */
export function filterMetadata(metadata: GgufMetadataEntry[], needle: string): GgufMetadataEntry[] {
  if (!needle) return metadata
  const includes = (text: string): boolean => text.toLowerCase().includes(needle)
  return metadata.filter(
    (entry) =>
      includes(entry.key) ||
      includes(entry.type) ||
      (entry.value !== null && includes(String(entry.value))) ||
      (entry.array?.preview.some((item) => includes(String(item))) ?? false)
  )
}

export function filterTensors(tensors: GgufTensorInfo[], needle: string): GgufTensorInfo[] {
  if (!needle) return tensors
  return tensors.filter(
    (tensor) =>
      tensor.name.toLowerCase().includes(needle) || tensor.type.toLowerCase().includes(needle)
  )
}
