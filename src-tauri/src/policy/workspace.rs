use std::path::{Path, PathBuf};

use tauri::State;

use crate::app_state::AppState;

pub async fn workspace_root(state: &State<'_, AppState>) -> Result<PathBuf, String> {
  state
    .workspace_root
    .lock()
    .await
    .clone()
    .ok_or_else(|| "Open a workspace first".to_string())
}

pub fn canonicalize_existing(path: &Path) -> Result<PathBuf, String> {
  path
    .canonicalize()
    .map_err(|e| format!("Invalid path: {e}"))
}

pub fn ensure_within(root: &Path, candidate: &Path) -> Result<PathBuf, String> {
  let root_canon = canonicalize_existing(root)?;
  let candidate_canon = canonicalize_existing(candidate)?;
  if !candidate_canon.starts_with(&root_canon) {
    return Err("Path escapes workspace scope".to_string());
  }
  Ok(candidate_canon)
}

pub fn ensure_within_for_create(root: &Path, file_target: &Path) -> Result<PathBuf, String> {
  let parent = file_target
    .parent()
    .ok_or_else(|| "Invalid file target".to_string())?;
  let root_canon = canonicalize_existing(root)?;
  let parent_canon = canonicalize_existing(parent)?;
  if !parent_canon.starts_with(&root_canon) {
    return Err("Path escapes workspace scope".to_string());
  }
  let file_name = file_target
    .file_name()
    .ok_or_else(|| "Invalid file target".to_string())?;
  Ok(parent_canon.join(file_name))
}
