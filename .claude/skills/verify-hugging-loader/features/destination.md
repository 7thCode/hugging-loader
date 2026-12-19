# 保存先の変更

ダウンロード先のフォルダを選び直し、次回起動後も保持される。

## Sub-features

- `dest-show` 現在の保存先が画面上部に表示される
- `dest-change` `フォルダ変更...` でネイティブのフォルダ選択が開き、選んだ先に切り替わる
- `dest-persist` 再起動後も保持される

## How to get to it (user POV)

- 画面上部 `保存先:` の右の `フォルダ変更...`

## Driving it with computer-use + hl-verify.sh

Preconditions: `doctor` OK。

- **表示。** `shot dest-show.png`。`保存先:` の値が `$TMPDIR/hugging-loader-verify/downloads` と一致する。
- **変更。** `フォルダ変更...` をクリック。ネイティブのフォルダ選択が開く。`$TMPDIR/hugging-loader-verify/` 配下に作った別の空フォルダ(例 `downloads2`)を選ぶ。表示が新しい保存先に変わる。
- **永続化の確認。** `~/Library/Application Support/io.github.7thcode.hugging-loader/config.json` の `destinationDir` が新しい保存先になっている(読み取りのみ)。
- **戻す。** `stop` が退避した元の config.json を復元する。

## Gotchas

- フォルダ選択はネイティブの OS ダイアログ。computer-use でしか操作できず、権限やダイアログ表示の許可が必要なことがある
- 検証後は必ず `stop` で config.json を復元する。ユーザーの本物の保存先設定を残さない
- 再起動を伴う確認(`dest-persist`)は、`stop` → `launch` ではなく、config.json を変更後に `launch` が上書きする点に注意。launch は検証用の保存先を再度書き込むので、永続化は config.json の中身の確認までに留める
