use std::{process::Stdio, sync::Arc};

use serde::{Deserialize, Serialize};
use tauri::State;
use tokio::process::Command;
use tokio::sync::Mutex;
use uuid::Uuid;

use crate::app_state::{AppState, ManagedProcess};
use crate::policy::workspace::workspace_root;

#[derive(Deserialize)]
pub struct ExtensionHostStartRequest {
  pub command: String,
  pub args: Vec<String>,
}

#[derive(Deserialize)]
pub struct ExtensionHostStopRequest {
  pub id: String,
}

#[derive(Serialize)]
pub struct ExtensionHostSession {
  pub id: String,
  pub command: String,
}

#[tauri::command]
pub async fn extension_host_start(
  req: ExtensionHostStartRequest,
  state: State<'_, AppState>,
) -> Result<ExtensionHostSession, String> {
  let workspace = workspace_root(&state).await?;
  let mut cmd = Command::new(&req.command);
  cmd
    .args(req.args.clone())
    .current_dir(workspace)
    .stdin(Stdio::null())
    .stdout(Stdio::null())
    .stderr(Stdio::null());
  let child = cmd
    .spawn()
    .map_err(|e| format!("Failed to start extension host: {e}"))?;
  let id = Uuid::new_v4().to_string();
  let managed = Arc::new(Mutex::new(ManagedProcess { child, stdin: None }));
  state
    .extension_hosts
    .lock()
    .await
    .insert(id.clone(), managed);
  Ok(ExtensionHostSession {
    id,
    command: req.command,
  })
}

#[tauri::command]
pub async fn extension_host_stop(
  req: ExtensionHostStopRequest,
  state: State<'_, AppState>,
) -> Result<(), String> {
  let handle = state
    .extension_hosts
    .lock()
    .await
    .remove(&req.id)
    .ok_or_else(|| "Extension host not found".to_string())?;
  let mut guard = handle.lock().await;
  guard
    .child
    .kill()
    .await
    .map_err(|e| format!("Failed to stop extension host: {e}"))?;
  Ok(())
}

#[tauri::command]
pub async fn extension_host_list(state: State<'_, AppState>) -> Result<Vec<ExtensionHostSession>, String> {
  let hosts = state.extension_hosts.lock().await;
  Ok(
    hosts
      .keys()
      .map(|id| ExtensionHostSession {
        id: id.clone(),
        command: "running".to_string(),
      })
      .collect(),
  )
}
