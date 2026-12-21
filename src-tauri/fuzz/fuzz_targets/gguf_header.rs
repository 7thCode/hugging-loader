#![no_main]

use libfuzzer_sys::fuzz_target;

// 任意のバイト列を GGUF ファイルとして解析させる。エラー返却は正常で、パニック等のみ検出する。
fuzz_target!(|data: &[u8]| {
    app_fuzz::fuzz_gguf_header(data);
});
