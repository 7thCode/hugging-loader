import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushSync, mount, unmount } from 'svelte'

import FilterBar from '../src/lib/components/FilterBar.svelte'
import ResultsList from '../src/lib/components/ResultsList.svelte'
import { filters } from '../src/lib/state/filters.svelte'
import { loadMore, results } from '../src/lib/state/results.svelte'
import type { FileEntry, SearchModelsRequest } from '../../shared/ipc-types'

// 検索欄の入力が、HF への検索語と一覧の絞り込みに反映されることを確認する。

const file = (filename: string, quant: string): FileEntry => ({
  repoId: 'a/llama-GGUF',
  filename,
  sizeBytes: 1,
  quant,
  existsOnDisk: false,
  downloadedAt: null,
  paramCount: null,
  paramCountSource: 'unknown'
})

describe('検索欄の量子化指定', () => {
  const mounted: ReturnType<typeof mount>[] = []

  afterEach(() => {
    mounted.splice(0).forEach((component) => void unmount(component))
    filters.search = ''
    vi.useRealTimers()
  })

  it('量子化を除いた語で検索し、一覧を絞り込み、消すと解除する', async () => {
    vi.useFakeTimers()
    const searchModels = vi.fn(async (req: SearchModelsRequest) => ({
      items: [{ id: req.cursor ? 'b/llama-GGUF' : 'a/llama-GGUF' }],
      nextCursor: 'next'
    }))
    const listFiles = vi.fn(async ({ repoId }: { repoId: string }) => ({
      files: [file('m.Q4_K_M.gguf', 'Q4_K_M'), file('m.Q8_0.gguf', 'Q8_0')].map((f) => ({
        ...f,
        repoId
      })),
      paramCount: null,
      paramCountSource: 'unknown'
    }))
    Object.assign(window, { api: { searchModels, listFiles } })
    mounted.push(mount(FilterBar, { target: document.body }))
    mounted.push(mount(ResultsList, { target: document.body }))

    const type = async (value: string): Promise<void> => {
      const input = document.querySelector<HTMLInputElement>('input[type="text"]')!
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await vi.advanceTimersByTimeAsync(400)
      flushSync()
    }
    const rows = (): string[] =>
      [...document.querySelectorAll('.filename')].map((el) => el.textContent!.trim())
    const chips = (): string[] =>
      [...document.querySelectorAll('.chip')].map((el) => el.textContent!.trim())

    await type('llama Q4_K_M')
    expect(searchModels.mock.lastCall![0].search).toBe('llama')
    expect(rows()).toEqual(['m.Q4_K_M.gguf'])
    expect(chips()).toEqual(['Q4_K_M'])

    await loadMore()
    expect(searchModels.mock.lastCall![0]).toMatchObject({ search: 'llama', cursor: 'next' })

    await type('llama Q2_K')
    expect(rows()).toEqual([])
    expect(document.body.textContent).toContain('読み込み済みの結果には')

    await type('llama')
    expect(rows()).toContain('m.Q8_0.gguf')
    expect(chips()).toEqual([])
    expect(results.error).toBeNull()
  })
})
