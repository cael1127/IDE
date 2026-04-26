use serde::{Deserialize, Serialize};
use tauri::State;

use crate::app_state::AppState;
use crate::policy::workspace::workspace_root;

#[derive(Deserialize)]
pub struct ExecutionModeRequest {
  pub mode: String,
}

#[derive(Serialize)]
pub struct ExecutionModeResponse {
  pub mode: String,
}

#[derive(Deserialize)]
pub struct WorkspaceTrustRequest {
  pub trusted: bool,
}

#[derive(Serialize)]
pub struct WorkspaceTrustResponse {
  pub workspace: String,
  pub trusted: bool,
}

#[tauri::command]
pub async fn set_execution_mode(
  req: ExecutionModeRequest,
  state: State<'_, AppState>,
) -> Result<ExecutionModeResponse, String> {
  let mode = match req.mode.as_str() {
    "sandbox" => "sandbox".to_string(),
    _ => "local".to_string(),
  };
  *state.execution_mode.lock().await = mode.clone();
  Ok(ExecutionModeResponse { mode })
}

#[tauri::command]
pub async fn get_execution_mode(state: State<'_, AppState>) -> Result<ExecutionModeResponse, String> {
  Ok(ExecutionModeResponse {
    mode: state.execution_mode.lock().await.clone(),
  })
}

#[tauri::command]
pub async fn set_workspace_trust(
  req: WorkspaceTrustRequest,
  state: State<'_, AppState>,
) -> Result<WorkspaceTrustResponse, String> {
  let workspace = workspace_root(&state).await?;
  let key = workspace.to_string_lossy().to_string();
  state
    .trusted_workspaces
    .lock()
    .await
    .insert(key.clone(), req.trusted);
  Ok(WorkspaceTrustResponse {
    workspace: key,
    trusted: req.trusted,
  })
}

#[tauri::command]
pub async fn get_workspace_trust(state: State<'_, AppState>) -> Result<WorkspaceTrustResponse, String> {
  let workspace = workspace_root(&state).await?;
  let key = workspace.to_string_lossy().to_string();
  let trusted = state
    .trusted_workspaces
    .lock()
    .await
    .get(&key)
    .copied()
    .unwrap_or(false);
  Ok(WorkspaceTrustResponse {
    workspace: key,
    trusted,
  })
}
