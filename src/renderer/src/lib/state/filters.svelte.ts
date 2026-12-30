import { SvelteSet } from 'svelte/reactivity'
import type { ParamCountBucketId } from '../../../../shared/ipc-types'
import { parseSearchQuery } from '../searchQuery'

export class FiltersState {
  search = $state('')
  pipelineTag = $state<string | null>(null)
  quants = new SvelteSet<string>()
  paramBucket = $state<ParamCountBucketId | null>(null)
}

export const filters = new FiltersState()

export function toggleQuant(quant: string): void {
  if (filters.quants.has(quant)) {
    filters.quants.delete(quant)
  } else {
    filters.quants.add(quant)
  }
}

// チェックボックスと検索語の両方を合わせた量子化の絞り込み条件。
// 検索語由来の指定は filters.quants に書き込まない(文字を消せば解除されるように)。
export function effectiveQuants(): string[] {
  return [...filters.quants, ...parseSearchQuery(filters.search).quants]
}
