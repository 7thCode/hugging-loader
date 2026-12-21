#!/bin/bash -eu

cd $SRC/hugging-loader/src-tauri/fuzz
cargo fuzz build -O

# fuzz_targets 配下の全ターゲットを自動的に $OUT へコピーする
FUZZ_TARGET_OUTPUT_DIR=target/x86_64-unknown-linux-gnu/release
for f in fuzz_targets/*.rs; do
    FUZZ_TARGET_NAME=$(basename "${f%.*}")
    cp "$FUZZ_TARGET_OUTPUT_DIR/$FUZZ_TARGET_NAME" "$OUT/"
done
