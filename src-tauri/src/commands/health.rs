use serde::Serialize;
use tauri::State;

use crate::app_state::AppState;
use crate::policy::workspace::workspace_root;

#[derive(Serialize)]
pub struct SystemHealth {
  pub workspace_open: bool,
  pub workspace_trusted: bool,
  pub execution_mode: String,
  pub active_processes: usize,
  pub active_debug_adapters: usize,
  pub active_lsp_sessions: usize,
  pub active_extension_hosts: usize,
}

#[tauri::command]
pub async fn system_health(state: State<'_, AppState>) -> Result<SystemHealth, String> {
  let workspace = workspace_root(&state).await.ok();
  let workspace_key = workspace.as_ref().map(|x| x.to_string_lossy().to_string());
  let workspace_trusted = if let Some(key) = workspace_key {
    state
      .trusted_workspaces
      .lock()
      .await
      .get(&key)
      .copied()
      .unwrap_or(false)
  } else {
    false
  };
  Ok(SystemHealth {
    workspace_open: workspace.is_some(),
    workspace_trusted,
    execution_mode: state.execution_mode.lock().await.clone(),
    active_processes: state.processes.lock().await.len(),
    active_debug_adapters: state.dap_processes.lock().await.len(),
    active_lsp_sessions: state.lsp_processes.lock().await.len(),
    active_extension_hosts: state.extension_hosts.lock().await.len(),
  })
}
