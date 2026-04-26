use std::{path::PathBuf, process::Stdio, sync::Arc};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, State};
use tokio::{
  io::{AsyncBufReadExt, AsyncWriteExt, BufReader},
  process::Command,
  sync::Mutex,
};
use uuid::Uuid;

use crate::app_state::{AppState, ManagedProcess};
use crate::policy::workspace::{ensure_within, workspace_root};

#[derive(Deserialize)]
pub struct DapStartRequest {
  pub command: String,
  pub args: Vec<String>,
  pub cwd: Option<String>,
}

#[derive(Deserialize)]
pub struct DapStopRequest {
  pub id: String,
}

#[derive(Deserialize)]
pub struct DapSendRequest {
  pub id: String,
  pub message: String,
}

#[derive(Serialize, Clone)]
pub struct DapAdapterSession {
  pub id: String,
  pub command: String,
}

#[derive(Serialize, Clone)]
pub struct DapOutputEvent {
  pub id: String,
  pub stream: String,
  pub text: String,
}

async fn spawn_dap_reader<R>(id: String, stream: &'static str, reader: R, app: AppHandle)
where
  R: tokio::io::AsyncRead + Unpin + Send + 'static,
{
  let mut lines = BufReader::new(reader).lines();
  while let Ok(Some(line)) = lines.next_line().await {
    let _ = app.emit(
      "dap-output",
      DapOutputEvent {
        id: id.clone(),
        stream: stream.to_string(),
        text: line,
      },
    );
  }
}

#[tauri::command]
pub async fn dap_start_adapter(
  req: DapStartRequest,
  app: AppHandle,
  state: State<'_, AppState>,
) -> Result<DapAdapterSession, String> {
  let root = workspace_root(&state).await?;
  let cwd = if let Some(requested) = req.cwd {
    ensure_within(&root, PathBuf::from(requested).as_path())?
  } else {
    root
  };

  let mut command = Command::new(&req.command);
  command
    .args(req.args.clone())
    .current_dir(cwd)
    .stdin(Stdio::piped())
    .stdout(Stdio::piped())
    .stderr(Stdio::piped());
  let mut child = command
    .spawn()
    .map_err(|e| format!("Failed to start DAP adapter: {e}"))?;
  let stdin = child.stdin.take();
  let stdout = child.stdout.take();
  let stderr = child.stderr.take();
  let id = Uuid::new_v4().to_string();
  let handle = Arc::new(Mutex::new(ManagedProcess { child, stdin }));
  state
    .dap_processes
    .lock()
    .await
    .insert(id.clone(), handle.clone());

  if let Some(stdout_reader) = stdout {
    tokio::spawn(spawn_dap_reader(id.clone(), "stdout", stdout_reader, app.clone()));
  }
  if let Some(stderr_reader) = stderr {
    tokio::spawn(spawn_dap_reader(id.clone(), "stderr", stderr_reader, app.clone()));
  }

  let processes = state.dap_processes.clone();
  let adapter_id = id.clone();
  tokio::spawn(async move {
    {
      let mut lock = handle.lock().await;
      let _ = lock.child.wait().await;
    }
    processes.lock().await.remove(&adapter_id);
  });

  Ok(DapAdapterSession {
    id,
    command: req.command,
  })
}

#[tauri::command]
pub async fn dap_send(req: DapSendRequest, state: State<'_, AppState>) -> Result<(), String> {
  let handle = state
    .dap_processes
    .lock()
    .await
    .get(&req.id)
    .cloned()
    .ok_or_else(|| "DAP adapter not found".to_string())?;
  let mut guard = handle.lock().await;
  let stdin = guard
    .stdin
    .as_mut()
    .ok_or_else(|| "DAP stdin unavailable".to_string())?;
  stdin
    .write_all(req.message.as_bytes())
    .await
    .map_err(|e| format!("DAP write failed: {e}"))?;
  stdin
    .flush()
    .await
    .map_err(|e| format!("DAP flush failed: {e}"))?;
  Ok(())
}

#[tauri::command]
pub async fn dap_stop_adapter(req: DapStopRequest, state: State<'_, AppState>) -> Result<(), String> {
  let handle = state
    .dap_processes
    .lock()
    .await
    .remove(&req.id)
    .ok_or_else(|| "DAP adapter not found".to_string())?;
  let mut guard = handle.lock().await;
  guard
    .child
    .kill()
    .await
    .map_err(|e| format!("DAP adapter stop failed: {e}"))?;
  Ok(())
}

#[tauri::command]
pub async fn dap_list_adapters(state: State<'_, AppState>) -> Result<Vec<DapAdapterSession>, String> {
  let adapters = state.dap_processes.lock().await;
  Ok(
    adapters
      .keys()
      .map(|id| DapAdapterSession {
        id: id.clone(),
        command: "running".to_string(),
      })
      .collect(),
  )
}
