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
use crate::services::process::runtime_for_language;

#[derive(Deserialize)]
pub struct StartProcessRequest {
  pub command: String,
  pub args: Vec<String>,
  pub cwd: Option<String>,
}

#[derive(Deserialize)]
pub struct StartProcessProfileRequest {
  pub command: String,
  pub args: Vec<String>,
  pub cwd: Option<String>,
  pub execution_mode: Option<String>,
  pub env: Option<Vec<(String, String)>>,
}

#[derive(Serialize)]
pub struct ProcessStarted {
  pub id: String,
}

#[derive(Deserialize)]
pub struct ProcessInputRequest {
  pub id: String,
  pub input: String,
}

#[derive(Deserialize)]
pub struct KillRequest {
  pub id: String,
}

#[derive(Serialize, Clone)]
pub struct ProcessOutputEvent {
  pub id: String,
  pub stream: String,
  pub text: String,
}

#[derive(Serialize, Clone)]
pub struct ProcessExitEvent {
  pub id: String,
  pub code: Option<i32>,
}

#[derive(Serialize)]
pub struct RuntimeInfo {
  pub language: String,
  pub available: bool,
  pub command: String,
  pub message: String,
}

async fn resolve_execution_mode(
  requested: Option<String>,
  state: &State<'_, AppState>,
) -> String {
  if let Some(mode) = requested {
    if mode == "sandbox" {
      return "sandbox".to_string();
    }
    return "local".to_string();
  }
  state.execution_mode.lock().await.clone()
}

async fn spawn_reader<R>(id: String, stream: &'static str, reader: R, app: AppHandle)
where
  R: tokio::io::AsyncRead + Unpin + Send + 'static,
{
  let mut lines = BufReader::new(reader).lines();
  loop {
    match lines.next_line().await {
      Ok(Some(line)) => {
        let _ = app.emit(
          "process-output",
          ProcessOutputEvent {
            id: id.clone(),
            stream: stream.to_string(),
            text: line,
          },
        );
      }
      _ => break,
    }
  }
}

#[tauri::command]
pub async fn detect_runtime(language: String) -> Result<RuntimeInfo, String> {
  let (command, args) = runtime_for_language(&language);
  if command.is_empty() {
    return Ok(RuntimeInfo {
      language,
      available: false,
      command: "n/a".to_string(),
      message: "No runtime mapping for language".to_string(),
    });
  }
  let status = Command::new(command).args(args).status().await;
  let available = status.map(|s| s.success()).unwrap_or(false);
  Ok(RuntimeInfo {
    language,
    available,
    command: command.to_string(),
    message: if available {
      "Runtime detected".to_string()
    } else {
      "Runtime missing. Falling back to simulation.".to_string()
    },
  })
}

#[tauri::command]
pub async fn start_process(
  req: StartProcessRequest,
  app: AppHandle,
  state: State<'_, AppState>,
) -> Result<ProcessStarted, String> {
  let mut command = Command::new(&req.command);
  command
    .args(req.args.clone())
    .stdin(Stdio::piped())
    .stdout(Stdio::piped())
    .stderr(Stdio::piped());
  let root = workspace_root(&state).await?;
  let cwd = if let Some(requested) = &req.cwd {
    ensure_within(&root, PathBuf::from(requested).as_path())?
  } else {
    root
  };
  command.current_dir(cwd);
  let mut child = command
    .spawn()
    .map_err(|e| format!("Failed to start process '{}': {e}", req.command))?;
  let stdin = child.stdin.take();
  let stdout = child.stdout.take();
  let stderr = child.stderr.take();

  let id = Uuid::new_v4().to_string();
  let handle = Arc::new(Mutex::new(ManagedProcess { child, stdin }));
  state.processes.lock().await.insert(id.clone(), handle.clone());

  if let Some(stdout_reader) = stdout {
    tokio::spawn(spawn_reader(id.clone(), "stdout", stdout_reader, app.clone()));
  }
  if let Some(stderr_reader) = stderr {
    tokio::spawn(spawn_reader(id.clone(), "stderr", stderr_reader, app.clone()));
  }

  let processes = state.processes.clone();
  let process_id = id.clone();
  tokio::spawn(async move {
    let exit_code = {
      let mut lock = handle.lock().await;
      lock.child.wait().await.ok().and_then(|s| s.code())
    };
    processes.lock().await.remove(&process_id);
    let _ = app.emit(
      "process-exit",
      ProcessExitEvent {
        id: process_id,
        code: exit_code,
      },
    );
  });

  Ok(ProcessStarted { id })
}

#[tauri::command]
pub async fn start_process_profile(
  req: StartProcessProfileRequest,
  app: AppHandle,
  state: State<'_, AppState>,
) -> Result<ProcessStarted, String> {
  let mode = resolve_execution_mode(req.execution_mode.clone(), &state).await;
  if mode == "sandbox" {
    let root = workspace_root(&state).await?;
    let key = root.to_string_lossy().to_string();
    let trusted = state
      .trusted_workspaces
      .lock()
      .await
      .get(&key)
      .copied()
      .unwrap_or(false);
    if !trusted {
      return Err("Workspace trust is required before sandbox execution".to_string());
    }
  }

  let mut command = Command::new(&req.command);
  command
    .args(req.args.clone())
    .stdin(Stdio::piped())
    .stdout(Stdio::piped())
    .stderr(Stdio::piped());
  if let Some(env_vars) = &req.env {
    for (key, value) in env_vars {
      command.env(key, value);
    }
  }
  let root = workspace_root(&state).await?;
  let cwd = if let Some(requested) = &req.cwd {
    ensure_within(&root, PathBuf::from(requested).as_path())?
  } else {
    root
  };
  command.current_dir(cwd);
  let mut child = command
    .spawn()
    .map_err(|e| format!("Failed to start process '{}': {e}", req.command))?;
  let stdin = child.stdin.take();
  let stdout = child.stdout.take();
  let stderr = child.stderr.take();

  let id = Uuid::new_v4().to_string();
  let handle = Arc::new(Mutex::new(ManagedProcess { child, stdin }));
  state.processes.lock().await.insert(id.clone(), handle.clone());

  if let Some(stdout_reader) = stdout {
    tokio::spawn(spawn_reader(id.clone(), "stdout", stdout_reader, app.clone()));
  }
  if let Some(stderr_reader) = stderr {
    tokio::spawn(spawn_reader(id.clone(), "stderr", stderr_reader, app.clone()));
  }

  let processes = state.processes.clone();
  let process_id = id.clone();
  tokio::spawn(async move {
    let exit_code = {
      let mut lock = handle.lock().await;
      lock.child.wait().await.ok().and_then(|s| s.code())
    };
    processes.lock().await.remove(&process_id);
    let _ = app.emit(
      "process-exit",
      ProcessExitEvent {
        id: process_id,
        code: exit_code,
      },
    );
  });

  Ok(ProcessStarted { id })
}

#[tauri::command]
pub async fn write_process_input(
  req: ProcessInputRequest,
  state: State<'_, AppState>,
) -> Result<(), String> {
  let handle = state
    .processes
    .lock()
    .await
    .get(&req.id)
    .cloned()
    .ok_or_else(|| "Process not found".to_string())?;
  let mut guard = handle.lock().await;
  if let Some(stdin) = guard.stdin.as_mut() {
    stdin
      .write_all(req.input.as_bytes())
      .await
      .map_err(|e| format!("stdin write failed: {e}"))?;
    stdin
      .flush()
      .await
      .map_err(|e| format!("stdin flush failed: {e}"))?;
    Ok(())
  } else {
    Err("Process stdin unavailable".to_string())
  }
}

#[tauri::command]
pub async fn kill_process(req: KillRequest, state: State<'_, AppState>) -> Result<(), String> {
  let handle = state
    .processes
    .lock()
    .await
    .get(&req.id)
    .cloned()
    .ok_or_else(|| "Process not found".to_string())?;
  let mut lock = handle.lock().await;
  lock
    .child
    .kill()
    .await
    .map_err(|e| format!("Kill failed: {e}"))?;
  Ok(())
}
