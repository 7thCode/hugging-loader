FROM gcr.io/oss-fuzz-base/base-builder-rust

# ファズ対象のパーサーは tauri に依存しない形でビルドするため、システムライブラリは不要
COPY . $SRC/hugging-loader
WORKDIR $SRC/hugging-loader
COPY .clusterfuzzlite/build.sh $SRC/
