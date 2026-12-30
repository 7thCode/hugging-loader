---
name: verify-hugging-loader
description: hugging-Loader(Tauri 2 + Svelte 5 のデスクトップアプリ)を実アプリのウィンドウで起動・操作し、検索・ダウンロード・GGUF情報・削除の動作を証跡付きで検証する。変更が実際に動くことを示したいとき、「アプリで確認して」「動作確認して」と言われたときに使う。
---

# hugging-Loader の検証

ユーザーが触る面は **Tauri のネイティブウィンドウ**(macOS では WKWebView)。Playwright/CDP は繋がらず、tauri-driver も macOS 非対応。通常のブラウザで `:1420` を開いても `window.api`(Tauri invoke)が無く動かないので、**ブラウザ画面を検証の証拠にしない**。

- 起動・診断・停止・証跡撮影: `scripts/hl-verify.sh`(このスキルのディレクトリ。実行ビット済み)
- 画面操作: computer-use(`mcp__computer-use__*`、背景ツール `app_*` を優先)でネイティブウィンドウを操作。ウィンドウ名は `hugging-Loader`、プロセス名は `app`
- 副作用の観測: 保存先ディレクトリのファイルとマニフェスト(`hl-verify.sh files`)
- 機能ごとの手順は `features/README.md` から辿る

## Launch

```bash
S=.claude/skills/verify-hugging-loader/scripts/hl-verify.sh
$S launch      # 検証用の保存先を config.json に書いて npm run dev を起動、ready まで待つ
```

- 初回の debug ビルドは数分かかる(最大約12分待つ)。長いので `run_in_background` で実行し、完了通知を待つ
- ready = `target/debug/app` が起動し `:1420` が LISTEN。ログは `$TMPDIR/hugging-loader-verify/state/dev.log`
- 空の状態から始まる: 保存先は `$TMPDIR/hugging-loader-verify/downloads`(空)。ユーザーの本物の `config.json` は `state/` に退避され、stop で復元される
- 起動時に自動で検索が走る(ネットワークで Hugging Face に接続する。オフラインなら検索はエラー表示になる)

## Doctor(まずこれ。異常を感じたら毎回)

```bash
$S doctor      # 全行 OK なら exit 0
```

この検証が起動した `npm run dev` / 実アプリ / `:1420` / バージョン一致 / **config.json の保存先が検証用** を確認する。保存先が検証用でないとユーザーのフォルダにダウンロードしてしまうので、NG なら操作しない。

## Isolate

- 二重起動できない: ポート 1420 は固定(`strictPort`)、設定は `~/Library/Application Support/io.github.7thcode.hugging-loader/config.json` 固定。`launch` は 1420 使用中・`target/*/app` 稼働中なら**中止**する。ユーザー自身の `npm run dev` / インストール済みアプリを操作・停止しない
- config.json は launch 中だけ差し替わる。異常終了したら `stop` を実行して復元する

## Drive

computer-use で `hugging-Loader` ウィンドウを操作する。安定したハンドル(画面上の文字列):

- 検索欄: プレースホルダ `モデル名・量子化で検索 (例: llama 8B Q4_K_M)`(入力後 350ms デバウンスで自動検索。Enter 不要)
- フィルタ: `タスク: すべて` / `パラメータ数: すべて`(セレクト)、`量子化タイプ ▾`(チェックボックスのメニュー)
- 一覧の列見出し(ボタン): `名称` `量子化` `サイズ` `パラメータ数`、ダウンロード済みを上に並べるトグル
- 行のボタン: `ダウンロード` / `キャンセル` / `GGUF情報` / `削除`、一覧末尾 `もっと見る`
- 保存先: `保存先:` の表示と `フォルダ変更...`(ネイティブのフォルダ選択ダイアログ)
- GGUF 情報ダイアログ: `閉じる`(aria-label)、タブ `metadata` / `tensors`、絞り込み欄

検証に使う小さなモデル: **`ggml-org/tiny-llamas`** の `stories260K.gguf`(約 1.1MB)。ダウンロード・GGUF情報・削除の通し確認に使える。大きなモデル(数GB)は絶対にダウンロードしない。

## Evidence

証跡は `$($S evidence-dir)`(= `$TMPDIR/hugging-loader-verify/evidence/`)。**stop では消えない**。

```bash
$S shot search-result.png   # アプリのウィンドウだけを撮る(他アプリは写らない)
$S files                    # 保存先のファイル一覧とマニフェスト(読み取りのみ)
```

証明の基準:
- 実際の UI 操作(クリック・入力)でたどる。IPC を直接叩く・内部状態を書き換える・`:1420` をブラウザで開くのは証明にならない
- **操作の前後**を撮る(操作直前の画面 → 操作後の画面)。最終画面だけは不十分
- 見た目だけで終わらず副作用も確認: ダウンロードなら保存先にファイルが実在しサイズが一致、`.hugging-loader-manifest.json` に記録がある、削除ならファイルとマニフェストの両方から消える
- 到達できなかった経路を、別の経路で検証したことにしない。前提が欠けたら「失敗+理由」を報告する

## Cleanup

```bash
$S stop     # 自分が起動したプロセスツリーだけ止める(プロセス名での kill はしない)+ config.json を復元
```

証跡と保存先は残る。確認後に不要なら `$TMPDIR/hugging-loader-verify` を手動で片付ける。失敗した試行の後も必ず `stop` を実行して、ポートとプロセスを残さない。

## 既知の未検証事項

- このスキルを作ったセッションでは computer-use のツールが使えず、**UI 操作による機能の通し検証は未実施**。launch / doctor / shot / files / stop は実機で確認済み。最初に computer-use で `features/` のどれか1つを通して実行し、手順の食い違いを `Gotchas` に反映すること
- `osascript` の System Events でキー入力を送る方法は使わない(権限がなく、フォーカス中の別アプリ=ユーザーのターミナルに入力が届く恐れがある)
