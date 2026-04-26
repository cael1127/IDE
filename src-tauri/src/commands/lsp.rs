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
use crate::services::lsp::parse_symbol;

#[derive(Deserialize)]
pub struct LspStartRequest {
  pub command: String,
  pub args: Vec<String>,
  pub workspace_root: String,
}

#[derive(Deserialize)]
pub struct LspStopRequest {
  pub id: String,
}

#[derive(Deserialize)]
pub struct LspMessageRequest {
  pub id: String,
  pub message: String,
}

#[derive(Serialize)]
pub struct LspSession {
  pub id: String,
  pub command: String,
}

#[derive(Deserialize)]
pub struct LspAnalyzeRequest {
  pub language: String,
  pub path: String,
  pub content: String,
}

#[derive(Serialize)]
pub struct LspDiagnostic {
  pub line: usize,
  pub column: usize,
  pub severity: String,
  pub message: String,
}

#[derive(Serialize)]
pub struct LspSymbol {
  pub name: String,
  pub kind: String,
  pub line: usize,
}

#[derive(Serialize)]
pub struct LspReference {
  pub symbol: String,
  pub line: usize,
  pub preview: String,
}

#[derive(Serialize)]
pub struct LspInsights {
  pub language: String,
  pub path: String,
  pub diagnostics: Vec<LspDiagnostic>,
  pub symbols: Vec<LspSymbol>,
  pub references: Vec<LspReference>,
}

#[derive(Serialize, Clone)]
pub struct LspOutputEvent {
  pub id: String,
  pub text: String,
}

async fn spawn_lsp_reader<R>(id: String, reader: R, app: AppHandle)
where
  R: tokio::io::AsyncRead + Unpin + Send + 'static,
{
  let mut lines = BufReader::new(reader).lines();
  while let Ok(Some(line)) = lines.next_line().await {
    let _ = app.emit(
      "lsp-output",
      LspOutputEvent {
        id: id.clone(),
        text: line,
      },
    );
  }
}

#[tauri::command]
pub async fn lsp_start(
  req: LspStartRequest,
  app: AppHandle,
  state: State<'_, AppState>,
) -> Result<LspSession, String> {
  let root = workspace_root(&state).await?;
  let scoped_root = ensure_within(&root, PathBuf::from(&req.workspace_root).as_path())?;
  let mut command = Command::new(&req.command);
  command
    .args(req.args.clone())
    .current_dir(scoped_root)
    .stdin(Stdio::piped())
    .stdout(Stdio::piped())
    .stderr(Stdio::null());
  let mut child = command
    .spawn()
    .map_err(|e| format!("Failed to start LSP process: {e}"))?;
  let stdin = child.stdin.take();
  let stdout = child.stdout.take();
  let id = Uuid::new_v4().to_string();
  let handle = Arc::new(Mutex::new(ManagedProcess { child, stdin }));
  state.lsp_processes.lock().await.insert(id.clone(), handle);
  if let Some(stdout_reader) = stdout {
    tokio::spawn(spawn_lsp_reader(id.clone(), stdout_reader, app));
  }
  Ok(LspSession {
    id,
    command: req.command,
  })
}

#[tauri::command]
pub async fn lsp_stop(req: LspStopRequest, state: State<'_, AppState>) -> Result<(), String> {
  let handle = state
    .lsp_processes
    .lock()
    .await
    .remove(&req.id)
    .ok_or_else(|| "LSP session not found".to_string())?;
  let mut guard = handle.lock().await;
  guard
    .child
    .kill()
    .await
    .map_err(|e| format!("Failed to stop LSP process: {e}"))?;
  Ok(())
}

#[tauri::command]
pub async fn lsp_send(req: LspMessageRequest, state: State<'_, AppState>) -> Result<(), String> {
  let handle = state
    .lsp_processes
    .lock()
    .await
    .get(&req.id)
    .cloned()
    .ok_or_else(|| "LSP session not found".to_string())?;
  let mut guard = handle.lock().await;
  let stdin = guard
    .stdin
    .as_mut()
    .ok_or_else(|| "LSP stdin unavailable".to_string())?;
  stdin
    .write_all(req.message.as_bytes())
    .await
    .map_err(|e| format!("LSP write failed: {e}"))?;
  stdin
    .flush()
    .await
    .map_err(|e| format!("LSP flush failed: {e}"))?;
  Ok(())
}

#[tauri::command]
pub async fn lsp_analyze_document(req: LspAnalyzeRequest) -> Result<LspInsights, String> {
  let mut diagnostics = Vec::new();
  let mut symbols = Vec::new();
  let mut references = Vec::new();

  let lines: Vec<&str> = req.content.lines().collect();
  for (idx, line) in lines.iter().enumerate() {
    let line_no = idx + 1;
    let trimmed = line.trim_end();
    if line.len() > 120 {
      diagnostics.push(LspDiagnostic {
        line: line_no,
        column: 121,
        severity: "warning".to_string(),
        message: "Line exceeds 120 characters".to_string(),
      });
    }
    if line != &trimmed {
      diagnostics.push(LspDiagnostic {
        line: line_no,
        column: trimmed.len() + 1,
        severity: "hint".to_string(),
        message: "Trailing whitespace".to_string(),
      });
    }
    if line.contains("TODO") {
      diagnostics.push(LspDiagnostic {
        line: line_no,
        column: line.find("TODO").unwrap_or(0) + 1,
        severity: "info".to_string(),
        message: "TODO marker".to_string(),
      });
    }
    if let Some((name, kind)) = parse_symbol(&req.language, line) {
      symbols.push(LspSymbol {
        name,
        kind,
        line: line_no,
      });
    }
  }

  for symbol in &symbols {
    for (idx, line) in lines.iter().enumerate() {
      if line.contains(&symbol.name) {
        references.push(LspReference {
          symbol: symbol.name.clone(),
          line: idx + 1,
          preview: line.trim().chars().take(220).collect(),
        });
      }
    }
  }

  if req.path.ends_with(".ts") && !req.content.contains(':') {
    diagnostics.push(LspDiagnostic {
      line: 1,
      column: 1,
      severity: "warning".to_string(),
      message: "TypeScript file has no obvious type annotations".to_string(),
    });
  }

  Ok(LspInsights {
    language: req.language,
    path: req.path,
    diagnostics,
    symbols,
    references,
  })
}
