# GGUF情報ダイアログ

ダウンロード済みの GGUF ファイルのヘッダを読み、メタデータとテンソル一覧をダイアログで見せる。

## Sub-features

- `gguf-open` `GGUF情報` でダイアログが開く
- `gguf-metadata` `metadata` タブにキーと値が並ぶ
- `gguf-tensors` `tensors` タブにテンソル名・型が並ぶ
- `gguf-filter` 絞り込み欄で行が減る
- `gguf-close` `閉じる` で閉じる

## How to get to it (user POV)

- ダウンロード済みの行の `GGUF情報` ボタン

## Driving it with computer-use + hl-verify.sh

Preconditions: `stories260K.gguf` が保存先にある(download-delete の完了手順)。

- **開く。** 行の `GGUF情報` をクリック。ダイアログ(タイトルはファイル名)が開く。`shot gguf-metadata.png` を撮る。
- **metadata。** `general.architecture` などのキーと値が出る。絞り込み欄 `キー・値で絞り込み` に `architecture` を入れると行が減る。
- **tensors。** `tensors` タブを選ぶ。テンソルが並ぶ。絞り込み欄は `テンソル名・型で絞り込み` に変わる。
- **閉じる。** `閉じる`(✕)をクリック。ダイアログが消える。

## Gotchas

- 未ダウンロードの行には `GGUF情報` が出ない。先にダウンロードする
- 壊れたファイルを読ませるとエラー表示になる。検証では正常ファイルだけを使う
