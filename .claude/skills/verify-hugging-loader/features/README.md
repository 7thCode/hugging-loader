# hugging-Loader verification map

ユーザーから見える機能ごとの検証手順の索引。操作の前に `SKILL.md` の Launch / Doctor を済ませ、該当ファイルを手順書として使う。

## Baseline preconditions

- `hl-verify.sh launch` 済みで `doctor` が全行 OK。保存先は空の `$TMPDIR/hugging-loader-verify/downloads`
- ネットワークで huggingface.co に到達できる
- 操作対象は `hugging-Loader` ウィンドウ(プロセス名 `app`)のみ。他アプリは操作しない
- 数GBのモデルはダウンロードしない。通しの確認は `ggml-org/tiny-llamas` の `stories260K.gguf`(約1.1MB)

## Driving conventions

- 画面上の文字列(ボタン名・プレースホルダ)をハンドルにする。座標は毎回スクリーンショットから取る
- 検索入力は 350ms デバウンス。結果の出現を待つ(固定 sleep にしない)
- 操作の前後を `hl-verify.sh shot <名前>.png` で撮り、副作用は `hl-verify.sh files` で見る

## Proof and skip reporting

- UI 証跡 = 操作前後のウィンドウ画像。副作用証跡 = `files` の出力
- 到達不能な経路は、試したコマンドと満たせなかった前提を報告する。別経路での代替確認を「検証済み」と書かない

## Features

- [モデル検索とフィルタ](./search-filter.md): 名前検索、タスク・パラメータ数・量子化フィルタ、`もっと見る`
- [ソート](./sort.md): 列見出しの昇降順、ダウンロード済み優先
- [ダウンロードと削除](./download-delete.md): 並列ダウンロード、進捗、キャンセル、既存検出、削除
- [GGUF情報ダイアログ](./gguf-info.md): ヘッダ読み取り、metadata / tensors タブ、絞り込み
- [保存先の変更](./destination.md): フォルダ選択ダイアログと config.json への永続化
