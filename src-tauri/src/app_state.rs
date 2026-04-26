use std::{collections::HashMap, path::PathBuf, sync::Arc};

use serde::Serialize;
use tokio::{process::Child, sync::Mutex};

pub struct ManagedProcess {
  pub child: Child,
  pub stdin: Option<tokio::process::ChildStdin>,
}

#[derive(Clone, Serialize)]
pub struct DebugSession {
  pub id: String,
  pub language: String,
  pub file_path: String,
  pub current_line: usize,
  pub breakpoints: Vec<usize>,
  pub watches: Vec<String>,
  pub call_stack: Vec<String>,
  pub mode: String,
}

pub struct AppState {
  pub workspace_root: Arc<Mutex<Option<PathBuf>>>,
  pub processes: Arc<Mutex<HashMap<String, Arc<Mutex<ManagedProcess>>>>>,
  pub dap_processes: Arc<Mutex<HashMap<String, Arc<Mutex<ManagedProcess>>>>>,
  pub lsp_processes: Arc<Mutex<HashMap<String, Arc<Mutex<ManagedProcess>>>>>,
  pub debug_sessions: Arc<Mutex<HashMap<String, DebugSession>>>,
  pub execution_mode: Arc<Mutex<String>>,
  pub trusted_workspaces: Arc<Mutex<HashMap<String, bool>>>,
  pub extension_hosts: Arc<Mutex<HashMap<String, Arc<Mutex<ManagedProcess>>>>>,
}

impl Default for AppState {
  fn default() -> Self {
    Self {
      workspace_root: Arc::new(Mutex::new(None)),
      processes: Arc::new(Mutex::new(HashMap::new())),
      dap_processes: Arc::new(Mutex::new(HashMap::new())),
      lsp_processes: Arc::new(Mutex::new(HashMap::new())),
      debug_sessions: Arc::new(Mutex::new(HashMap::new())),
      execution_mode: Arc::new(Mutex::new("local".to_string())),
      trusted_workspaces: Arc::new(Mutex::new(HashMap::new())),
      extension_hosts: Arc::new(Mutex::new(HashMap::new())),
    }
  }
}
