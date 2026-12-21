mod commands;
mod constants;
mod error;
mod ipc_types;
mod services;
mod state;

use state::AppState;

/// ファジングターゲット（`src-tauri/fuzz`）から GGUF ヘッダーパーサーを呼ぶための公開入口。
#[cfg(fuzzing)]
pub fn fuzz_gguf_header(data: &[u8]) {
    services::gguf_parser::fuzz_read_header(data);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState::default())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::settings::settings_get,
            commands::settings::settings_set_destination_dir,
            commands::settings::dialog_choose_folder,
            commands::hf::hf_search_models,
            commands::hf::hf_list_files,
            commands::fs_cmd::fs_check_exists,
            commands::fs_cmd::fs_delete_file,
            commands::fs_cmd::fs_start_download,
            commands::fs_cmd::fs_cancel_download,
            commands::gguf::gguf_read_header,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
