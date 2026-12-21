//! ファズ対象のパーサーを、tauri に依存せずにビルドするためのクレート。
//!
//! `app` クレートは tauri（webkit2gtk 等）に依存し、ビルドが重く新しい rustc も要求する。
//! パーサー本体は serde と tokio にしか依存しないため、ソースを直接取り込んで使う。
//! `gguf_parser.rs` は `crate::error` と `crate::ipc_types` を参照するので、同名のモジュールを置く。

#[path = "../../src/error.rs"]
pub mod error;
#[path = "../../src/ipc_types.rs"]
pub mod ipc_types;

#[path = "../../src/services/gguf_parser.rs"]
pub mod gguf_parser;

/// GGUF ヘッダーパーサーにバイト列を解析させる。
pub fn fuzz_gguf_header(data: &[u8]) {
    gguf_parser::fuzz_read_header(data);
}
