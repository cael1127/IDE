use std::{
  fs,
  path::{Path, PathBuf},
};

use serde::{Deserialize, Serialize};
use tauri::State;
use tokio::task;

use crate::app_state::AppState;
use crate::policy::workspace::{ensure_within, ensure_within_for_create, workspace_root};
use crate::services::fs::collect_workspace_files;

#[derive(Serialize)]
pub struct FileNode {
  pub name: String,
  pub path: String,
  pub is_dir: bool,
  pub children: Vec<FileNode>,
}

#[derive(Serialize)]
pub struct SearchHit {
  pub path: String,
  pub line: usize,
  pub preview: String,
}

#[derive(Deserialize)]
pub struct CreateEntryRequest {
  pub path: String,
  pub entry_type: String,
}

#[derive(Deserialize)]
pub struct RenameEntryRequest {
  pub from_path: String,
  pub to_path: String,
}

#[derive(Deserialize)]
pub struct DeleteEntryRequest {
  pub path: String,
}

#[derive(Deserialize)]
pub struct ReplaceWorkspaceRequest {
  pub query: String,
  pub replacement: String,
  pub include_glob: Option<String>,
}

#[derive(Serialize)]
pub struct ReplaceWorkspaceResult {
  pub files_changed: usize,
  pub replacements: usize,
}

fn build_tree(path: &Path, depth: usize, max_depth: usize) -> Vec<FileNode> {
  if depth > max_depth {
    return Vec::new();
  }
  let mut nodes = Vec::new();
  let entries = match fs::read_dir(path) {
    Ok(entries) => entries,
    Err(_) => return nodes,
  };
  for entry in entries.flatten() {
    let entry_path = entry.path();
    let name = entry.file_name().to_string_lossy().to_string();
    if name.starts_with('.') || name == "node_modules" || name == "target" {
      continue;
    }
    let is_dir = entry_path.is_dir();
    let children = if is_dir {
      build_tree(&entry_path, depth + 1, max_depth)
    } else {
      Vec::new()
    };
    nodes.push(FileNode {
      name,
      path: entry_path.to_string_lossy().to_string(),
      is_dir,
      children,
    });
  }
  nodes.sort_by_key(|n| (!n.is_dir, n.name.clone()));
  nodes
}

#[tauri::command]
pub async fn set_workspace_root(path: String, state: State<'_, AppState>) -> Result<Vec<FileNode>, String> {
  let pathbuf = PathBuf::from(path);
  if !pathbuf.is_dir() {
    return Err("Workspace path must be a directory".to_string());
  }
  *state.workspace_root.lock().await = Some(pathbuf.clone());
  list_dir(pathbuf.to_string_lossy().to_string(), state).await
}

#[tauri::command]
pub async fn get_workspace_root(state: State<'_, AppState>) -> Result<Option<String>, String> {
  Ok(state
    .workspace_root
    .lock()
    .await
    .clone()
    .map(|p| p.to_string_lossy().to_string()))
}

#[tauri::command]
pub async fn list_dir(path: String, state: State<'_, AppState>) -> Result<Vec<FileNode>, String> {
  let root = workspace_root(&state).await?;
  let pathbuf = ensure_within(&root, Path::new(&path))?;
  let mut nodes = Vec::new();
  let entries = fs::read_dir(pathbuf).map_err(|e| format!("Read dir failed: {e}"))?;
  for entry in entries.flatten() {
    let path = entry.path();
    nodes.push(FileNode {
      name: entry.file_name().to_string_lossy().to_string(),
      path: path.to_string_lossy().to_string(),
      is_dir: path.is_dir(),
      children: Vec::new(),
    });
  }
  nodes.sort_by_key(|n| (!n.is_dir, n.name.clone()));
  Ok(nodes)
}

#[tauri::command]
pub async fn list_workspace_tree(path: String, state: State<'_, AppState>) -> Result<Vec<FileNode>, String> {
  let root = workspace_root(&state).await?;
  let pathbuf = ensure_within(&root, Path::new(&path))?;
  Ok(build_tree(&pathbuf, 0, 6))
}

#[tauri::command]
pub async fn read_file(path: String, state: State<'_, AppState>) -> Result<String, String> {
  let root = workspace_root(&state).await?;
  let pathbuf = ensure_within(&root, Path::new(&path))?;
  fs::read_to_string(pathbuf).map_err(|e| format!("Read failed: {e}"))
}

#[tauri::command]
pub async fn write_file(path: String, contents: String, state: State<'_, AppState>) -> Result<(), String> {
  let candidate = PathBuf::from(path);
  if let Some(parent) = candidate.parent() {
    fs::create_dir_all(parent).map_err(|e| format!("Create dir failed: {e}"))?;
  }
  let root = workspace_root(&state).await?;
  let target = ensure_within_for_create(&root, &candidate)?;
  fs::write(target, contents).map_err(|e| format!("Write failed: {e}"))
}

#[tauri::command]
pub async fn create_entry(req: CreateEntryRequest, state: State<'_, AppState>) -> Result<(), String> {
  let root = workspace_root(&state).await?;
  let candidate = PathBuf::from(&req.path);
  if req.entry_type == "directory" {
    let parent = ensure_within_for_create(&root, &candidate.join(".folder"))?;
    fs::create_dir_all(parent).map_err(|e| format!("Create directory failed: {e}"))?;
    return Ok(());
  }
  let target = ensure_within_for_create(&root, &candidate)?;
  if let Some(parent) = target.parent() {
    fs::create_dir_all(parent).map_err(|e| format!("Create parent failed: {e}"))?;
  }
  fs::write(target, "").map_err(|e| format!("Create file failed: {e}"))
}

#[tauri::command]
pub async fn rename_entry(req: RenameEntryRequest, state: State<'_, AppState>) -> Result<(), String> {
  let root = workspace_root(&state).await?;
  let from = ensure_within(&root, Path::new(&req.from_path))?;
  let to = ensure_within_for_create(&root, Path::new(&req.to_path))?;
  if let Some(parent) = to.parent() {
    fs::create_dir_all(parent).map_err(|e| format!("Create target parent failed: {e}"))?;
  }
  fs::rename(from, to).map_err(|e| format!("Rename failed: {e}"))
}

#[tauri::command]
pub async fn delete_entry(req: DeleteEntryRequest, state: State<'_, AppState>) -> Result<(), String> {
  let root = workspace_root(&state).await?;
  let target = ensure_within(&root, Path::new(&req.path))?;
  if target.is_dir() {
    fs::remove_dir_all(target).map_err(|e| format!("Delete directory failed: {e}"))
  } else {
    fs::remove_file(target).map_err(|e| format!("Delete file failed: {e}"))
  }
}

#[tauri::command]
pub async fn search_workspace(query: String, state: State<'_, AppState>) -> Result<Vec<SearchHit>, String> {
  if query.trim().is_empty() {
    return Ok(vec![]);
  }
  let root = workspace_root(&state).await?;
  let needle = query.to_lowercase();
  task::spawn_blocking(move || {
    let mut files = Vec::new();
    collect_workspace_files(&root, &mut files);
    let mut hits = Vec::new();
    for file in files {
      if let Ok(text) = fs::read_to_string(&file) {
        for (index, line) in text.lines().enumerate() {
          if line.to_lowercase().contains(&needle) {
            hits.push(SearchHit {
              path: file.to_string_lossy().to_string(),
              line: index + 1,
              preview: line.trim().chars().take(180).collect(),
            });
            if hits.len() >= 250 {
              return hits;
            }
          }
        }
      }
    }
    hits
  })
  .await
  .map_err(|e| format!("Search task failed: {e}"))
}

#[tauri::command]
pub async fn replace_in_workspace(
  req: ReplaceWorkspaceRequest,
  state: State<'_, AppState>,
) -> Result<ReplaceWorkspaceResult, String> {
  if req.query.trim().is_empty() {
    return Ok(ReplaceWorkspaceResult {
      files_changed: 0,
      replacements: 0,
    });
  }
  let root = workspace_root(&state).await?;
  task::spawn_blocking(move || {
    let mut files = Vec::new();
    collect_workspace_files(&root, &mut files);
    let mut files_changed = 0usize;
    let mut replacements = 0usize;
    for file in files {
      if let Some(include_glob) = &req.include_glob {
        if !include_glob.trim().is_empty() && !file.to_string_lossy().contains(include_glob) {
          continue;
        }
      }
      let Ok(text) = fs::read_to_string(&file) else {
        continue;
      };
      let count = text.matches(&req.query).count();
      if count == 0 {
        continue;
      }
      let next = text.replace(&req.query, &req.replacement);
      if fs::write(&file, next).is_ok() {
        files_changed += 1;
        replacements += count;
      }
    }
    ReplaceWorkspaceResult {
      files_changed,
      replacements,
    }
  })
  .await
  .map_err(|e| format!("Replace task failed: {e}"))
}
