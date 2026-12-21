#!/bin/bash -eu

cd $SRC/hugging-loader

# tauri の generate_context! は frontendDist（../dist）の存在を要求するため空ディレクトリを用意する
mkdir -p dist

cd src-tauri
cargo fuzz build -O

# fuzz_targets 配下の全ターゲットを自動的に $OUT へコピーする
FUZZ_TARGET_OUTPUT_DIR=fuzz/target/x86_64-unknown-linux-gnu/release
for f in fuzz/fuzz_targets/*.rs; do
    FUZZ_TARGET_NAME=$(basename "${f%.*}")
    cp "$FUZZ_TARGET_OUTPUT_DIR/$FUZZ_TARGET_NAME" "$OUT/"
done
