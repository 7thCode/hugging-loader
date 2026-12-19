import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushSync, mount, unmount } from 'svelte'

import GgufDialog from '../src/lib/components/GgufDialog.svelte'
import { closeGgufDialog, ggufDialog } from '../src/lib/state/ggufDialog.svelte'
import type { GgufHeaderResponse, GgufMetadataEntry, GgufTensorInfo } from '../../shared/ipc-types'

// GgufDialog の描画結果を固定する特性テスト。リファクタリングの前後で同じ HTML になることを
// スナップショットで確認する(スコープ付き CSS のクラス名とコメントノードは正規化して除く)。

function render(): HTMLDialogElement {
  const dialog = document.querySelector('dialog')
  if (!dialog) throw new Error('dialog が描画されていない')
  return dialog
}

function snapshotHtml(): string {
  return render()
    .innerHTML.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s*svelte-[a-z0-9]+/g, '')
    .replace(/class=""/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .trim()
}

const scalar = (
  key: string,
  type: string,
  value: string | number | boolean
): GgufMetadataEntry => ({
  key,
  type,
  value,
  array: null
})

function makeHeader(overrides: Partial<GgufHeaderResponse> = {}): GgufHeaderResponse {
  const metadata: GgufMetadataEntry[] = [
    scalar('general.architecture', 'string', 'llama'),
    scalar('general.name', 'string', 'Test Model'),
    scalar('general.file_type', 'uint32', 15),
    scalar('llama.context_length', 'uint32', 131072),
    scalar('llama.embedding_length', 'uint32', 4096),
    scalar('llama.block_count', 'uint32', 32),
    scalar('llama.attention.head_count', 'uint32', 32),
    scalar('llama.attention.head_count_kv', 'uint32', 8),
    scalar('tokenizer.ggml.model', 'string', 'gpt2'),
    scalar('general.rope_freq', 'float32', 0.009999999776482582),
    scalar('general.is_instruct', 'bool', true),
    scalar('general.long_text', 'string', 'x'.repeat(130)),
    scalar('general.multiline', 'string', 'line1\nline2'),
    {
      key: 'tokenizer.ggml.tokens',
      type: 'array<string>',
      value: null,
      array: { elementType: 'string', length: 128256, preview: ['<s>', 'a"b', '\n'] }
    },
    {
      key: 'tokenizer.ggml.scores',
      type: 'array<float32>',
      value: null,
      array: { elementType: 'float32', length: 3, preview: [0.5, 1, 2] }
    }
  ]
  const tensors: GgufTensorInfo[] = [
    { name: 'token_embd.weight', dims: [4096, 128256], type: 'Q4_K', offset: 0 },
    { name: 'blk.0.attn_norm.weight', dims: [4096], type: 'F32', offset: 1234567 },
    { name: 'scalar_tensor', dims: [], type: 'F16', offset: 99 }
  ]
  return {
    fileSize: 4_920_000_000,
    version: 3,
    tensorCount: tensors.length,
    metadataCount: metadata.length,
    headerSize: 5_000_000,
    alignment: 32,
    dataOffset: 5_000_000,
    fileTypeName: 'MOSTLY_Q4_K_M',
    metadata,
    tensors,
    ...overrides
  }
}

function open(header: GgufHeaderResponse | null, filename = 'model.gguf'): void {
  ggufDialog.filename = filename
  ggufDialog.loading = false
  ggufDialog.error = null
  ggufDialog.header = header
  flushSync()
}

function clickTab(label: RegExp): void {
  const tab = [...render().querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((b) =>
    label.test(b.textContent ?? '')
  )
  if (!tab) throw new Error(`tab not found: ${label}`)
  tab.click()
  flushSync()
}

function typeQuery(text: string): void {
  const input = render().querySelector<HTMLInputElement>('input[type="text"]')!
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  flushSync()
}

describe('GgufDialog', () => {
  let component: ReturnType<typeof mount>

  beforeEach(() => {
    component = mount(GgufDialog, { target: document.body })
    flushSync()
  })

  afterEach(() => {
    closeGgufDialog()
    flushSync()
    void unmount(component)
    document.body.innerHTML = ''
  })

  it('読み込み中を表示する', () => {
    ggufDialog.filename = 'model.gguf'
    ggufDialog.loading = true
    flushSync()
    expect(render().hasAttribute('open')).toBe(true)
    expect(snapshotHtml()).toMatchSnapshot()
  })

  it('エラーを表示する', () => {
    ggufDialog.filename = 'broken.gguf'
    ggufDialog.error = 'GGUFファイルではありません'
    flushSync()
    expect(snapshotHtml()).toMatchSnapshot()
  })

  it('メタデータタブ: 統計・要約・各種値の整形を表示する', () => {
    open(makeHeader())
    expect(snapshotHtml()).toMatchSnapshot()
  })

  it('テンソルタブを表示する', () => {
    open(makeHeader())
    clickTab(/テンソル/)
    expect(snapshotHtml()).toMatchSnapshot()
  })

  it('メタデータをキー・型・値・配列プレビューで絞り込む', () => {
    open(makeHeader())
    typeQuery('LLAMA.block')
    expect(snapshotHtml()).toMatchSnapshot('キー')
    typeQuery('float32')
    expect(snapshotHtml()).toMatchSnapshot('型')
    typeQuery('gpt2')
    expect(snapshotHtml()).toMatchSnapshot('値')
    typeQuery('a"b')
    expect(snapshotHtml()).toMatchSnapshot('配列プレビュー')
  })

  it('テンソルを名前・型で絞り込み、該当なしを表示する', () => {
    open(makeHeader())
    clickTab(/テンソル/)
    typeQuery('blk.0')
    expect(snapshotHtml()).toMatchSnapshot('名前')
    typeQuery('f16')
    expect(snapshotHtml()).toMatchSnapshot('型')
    typeQuery('zzzz')
    expect(snapshotHtml()).toMatchSnapshot('該当なし')
  })

  it('タブを切り替えると絞り込み欄が空に戻る', () => {
    open(makeHeader())
    typeQuery('llama')
    clickTab(/テンソル/)
    expect(render().querySelector<HTMLInputElement>('input[type="text"]')!.value).toBe('')
    expect(snapshotHtml()).toMatchSnapshot()
  })

  it('500件を超える行は先頭500件だけ描画して案内を出す', () => {
    const tensors: GgufTensorInfo[] = Array.from({ length: 1200 }, (_, i) => ({
      name: `blk.${i}.weight`,
      dims: [i + 1, 2],
      type: 'Q8_0',
      offset: i * 10
    }))
    open(makeHeader({ tensors, tensorCount: tensors.length }))
    clickTab(/テンソル/)
    const html = snapshotHtml()
    expect(render().querySelectorAll('tbody tr').length).toBe(500)
    expect(html).toMatchSnapshot()
  })

  it('要約: アーキテクチャが無い場合と、KVヘッド数が無い場合', () => {
    open(
      makeHeader({ metadata: [scalar('general.name', 'string', 'No Arch')], fileTypeName: null })
    )
    expect(snapshotHtml()).toMatchSnapshot('アーキテクチャなし')

    open(
      makeHeader({
        metadata: [
          scalar('general.architecture', 'string', 'qwen2'),
          scalar('general.file_type', 'uint32', 7),
          scalar('qwen2.attention.head_count', 'uint32', 16)
        ],
        fileTypeName: null
      })
    )
    expect(snapshotHtml()).toMatchSnapshot('KVヘッド数なし・file_type名なし')
  })

  it('開き直すとタブと絞り込みが初期状態に戻る', () => {
    open(makeHeader())
    clickTab(/テンソル/)
    typeQuery('blk')
    closeGgufDialog()
    flushSync()
    expect(render().hasAttribute('open')).toBe(false)

    open(makeHeader())
    expect(render().querySelector('[role="tab"][aria-selected="true"]')?.textContent).toMatch(
      /メタデータ/
    )
    expect(render().querySelector<HTMLInputElement>('input[type="text"]')!.value).toBe('')
  })

  it('閉じるボタンで状態が空になる', () => {
    open(makeHeader())
    render().querySelector<HTMLButtonElement>('button.close')!.click()
    flushSync()
    expect(ggufDialog.filename).toBeNull()
    expect(render().hasAttribute('open')).toBe(false)
  })
})
