import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'

// フロントエンドのコンポーネントテスト用。アプリ本体の vite.config.ts は root が
// src/renderer のため、テストは別設定にしてリポジトリ直下を root にする。
export default defineConfig({
  plugins: [svelte({ configFile: fileURLToPath(new URL('./svelte.config.mjs', import.meta.url)) })],
  // Svelte 5 は既定だとサーバー向けビルドが選ばれ mount() が使えない。ブラウザ向けを選ばせる。
  resolve: { conditions: ['browser'] },
  test: {
    environment: 'happy-dom',
    include: ['src/renderer/tests/**/*.test.ts'],
    setupFiles: ['src/renderer/tests/setup.ts']
  }
})
