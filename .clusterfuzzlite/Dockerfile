FROM gcr.io/oss-fuzz-base/base-builder-rust

# app クレートは tauri に依存するため、Linux 向けビルドに必要なシステムライブラリを入れる
RUN apt-get update && apt-get install -y --no-install-recommends \
    libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf xdg-utils \
    && rm -rf /var/lib/apt/lists/*

COPY . $SRC/hugging-loader
WORKDIR $SRC/hugging-loader
COPY .clusterfuzzlite/build.sh $SRC/
