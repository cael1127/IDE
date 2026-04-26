mod app_state;
mod commands;
mod policy;
mod services;

use app_state::AppState;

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
      commands::fs::set_workspace_root,
      commands::fs::get_workspace_root,
      commands::fs::list_dir,
      commands::fs::list_workspace_tree,
      commands::fs::read_file,
      commands::fs::write_file,
      commands::fs::create_entry,
      commands::fs::rename_entry,
      commands::fs::delete_entry,
      commands::fs::search_workspace,
      commands::fs::replace_in_workspace,
      commands::dap::debug_start,
      commands::dap::debug_set_breakpoints,
      commands::dap::debug_add_watch,
      commands::dap::debug_step_over,
      commands::dap::debug_continue,
      commands::dap::debug_get,
      commands::dap::debug_stop,
      commands::dap_transport::dap_start_adapter,
      commands::dap_transport::dap_send,
      commands::dap_transport::dap_stop_adapter,
      commands::dap_transport::dap_list_adapters,
      commands::process::start_process,
      commands::process::start_process_profile,
      commands::process::write_process_input,
      commands::process::kill_process,
      commands::process::detect_runtime,
      commands::git::git_status,
      commands::git::git_stage,
      commands::git::git_unstage,
      commands::git::git_commit,
      commands::git::git_diff,
      commands::git::git_current_branch,
      commands::git::git_list_branches,
      commands::git::git_checkout,
      commands::git::git_checkout_new,
      commands::git::git_pull,
      commands::git::git_push,
      commands::lsp::lsp_start,
      commands::lsp::lsp_stop,
      commands::lsp::lsp_send,
      commands::lsp::lsp_analyze_document,
      commands::system::set_execution_mode,
      commands::system::get_execution_mode,
      commands::system::set_workspace_trust,
      commands::system::get_workspace_trust,
      commands::extensions::extension_host_start,
      commands::extensions::extension_host_stop,
      commands::extensions::extension_host_list,
      commands::health::system_health
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
