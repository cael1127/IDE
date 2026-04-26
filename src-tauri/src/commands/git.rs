use std::path::Path;

use serde::{Deserialize, Serialize};
use tauri::State;

use crate::app_state::AppState;
use crate::policy::workspace::{ensure_within, workspace_root};
use crate::services::git::run_git;

#[derive(Serialize)]
pub struct GitStatusItem {
  pub status: String,
  pub path: String,
}

#[derive(Deserialize)]
pub struct GitRepoRequest {
  pub repo_path: String,
}

#[derive(Deserialize)]
pub struct GitPathRequest {
  pub repo_path: String,
  pub pathspec: String,
}

#[derive(Deserialize)]
pub struct GitCommitRequest {
  pub repo_path: String,
  pub message: String,
}

#[derive(Serialize)]
pub struct GitDiffResult {
  pub diff: String,
}

#[derive(Deserialize)]
pub struct GitCheckoutRequest {
  pub repo_path: String,
  pub branch: String,
}

#[derive(Deserialize)]
pub struct GitCheckoutNewRequest {
  pub repo_path: String,
  pub branch: String,
}

#[derive(Deserialize)]
pub struct GitPullRequest {
  pub repo_path: String,
  /// Optional remote name (e.g. "origin")
  pub remote: Option<String>,
  /// Optional branch; when set with remote, runs `git pull <remote> <branch>`
  pub branch: Option<String>,
}

#[derive(Deserialize)]
pub struct GitPushRequest {
  pub repo_path: String,
  pub remote: Option<String>,
  pub branch: Option<String>,
  pub set_upstream: Option<bool>,
}

#[tauri::command]
pub async fn git_status(req: GitRepoRequest, state: State<'_, AppState>) -> Result<Vec<GitStatusItem>, String> {
  let root = workspace_root(&state).await?;
  let repo = ensure_within(&root, Path::new(&req.repo_path))?;
  let out = run_git(repo.to_string_lossy().as_ref(), &["status", "--porcelain"]).await?;
  let mut items = Vec::new();
  for line in out.lines() {
    if line.len() >= 3 {
      items.push(GitStatusItem {
        status: line[0..2].trim().to_string(),
        path: line[3..].trim().to_string(),
      });
    }
  }
  Ok(items)
}

#[tauri::command]
pub async fn git_stage(req: GitPathRequest, state: State<'_, AppState>) -> Result<(), String> {
  let root = workspace_root(&state).await?;
  let repo = ensure_within(&root, Path::new(&req.repo_path))?;
  run_git(repo.to_string_lossy().as_ref(), &["add", &req.pathspec]).await?;
  Ok(())
}

#[tauri::command]
pub async fn git_unstage(req: GitPathRequest, state: State<'_, AppState>) -> Result<(), String> {
  let root = workspace_root(&state).await?;
  let repo = ensure_within(&root, Path::new(&req.repo_path))?;
  run_git(
    repo.to_string_lossy().as_ref(),
    &["restore", "--staged", &req.pathspec],
  )
  .await?;
  Ok(())
}

#[tauri::command]
pub async fn git_commit(req: GitCommitRequest, state: State<'_, AppState>) -> Result<(), String> {
  let root = workspace_root(&state).await?;
  let repo = ensure_within(&root, Path::new(&req.repo_path))?;
  run_git(repo.to_string_lossy().as_ref(), &["commit", "-m", &req.message]).await?;
  Ok(())
}

#[tauri::command]
pub async fn git_diff(req: GitPathRequest, state: State<'_, AppState>) -> Result<GitDiffResult, String> {
  let root = workspace_root(&state).await?;
  let repo = ensure_within(&root, Path::new(&req.repo_path))?;
  let args = if req.pathspec.trim().is_empty() {
    vec!["diff"]
  } else {
    vec!["diff", "--", &req.pathspec]
  };
  let out = run_git(repo.to_string_lossy().as_ref(), &args).await?;
  Ok(GitDiffResult { diff: out })
}

#[tauri::command]
pub async fn git_current_branch(req: GitRepoRequest, state: State<'_, AppState>) -> Result<String, String> {
  let root = workspace_root(&state).await?;
  let repo = ensure_within(&root, Path::new(&req.repo_path))?;
  run_git(
    repo.to_string_lossy().as_ref(),
    &["rev-parse", "--abbrev-ref", "HEAD"],
  )
  .await
  .map(|s| s.trim().to_string())
}

#[tauri::command]
pub async fn git_list_branches(req: GitRepoRequest, state: State<'_, AppState>) -> Result<Vec<String>, String> {
  let root = workspace_root(&state).await?;
  let repo = ensure_within(&root, Path::new(&req.repo_path))?;
  let out = run_git(
    repo.to_string_lossy().as_ref(),
    &["for-each-ref", "refs/heads/", "--format=%(refname:short)"],
  )
  .await?;
  let branches: Vec<String> = out
    .lines()
    .map(str::trim)
    .filter(|l| !l.is_empty())
    .map(String::from)
    .collect();
  Ok(branches)
}

#[tauri::command]
pub async fn git_checkout(req: GitCheckoutRequest, state: State<'_, AppState>) -> Result<(), String> {
  let root = workspace_root(&state).await?;
  let repo = ensure_within(&root, Path::new(&req.repo_path))?;
  run_git(
    repo.to_string_lossy().as_ref(),
    &["checkout", &req.branch],
  )
  .await?;
  Ok(())
}

#[tauri::command]
pub async fn git_checkout_new(req: GitCheckoutNewRequest, state: State<'_, AppState>) -> Result<(), String> {
  let root = workspace_root(&state).await?;
  let repo = ensure_within(&root, Path::new(&req.repo_path))?;
  run_git(
    repo.to_string_lossy().as_ref(),
    &["checkout", "-b", &req.branch],
  )
  .await?;
  Ok(())
}

#[tauri::command]
pub async fn git_pull(req: GitPullRequest, state: State<'_, AppState>) -> Result<String, String> {
  let root = workspace_root(&state).await?;
  let repo = ensure_within(&root, Path::new(&req.repo_path))?;
  let repo_s = repo.to_string_lossy().to_string();
  match (&req.remote, &req.branch) {
    (Some(r), Some(b)) => run_git(&repo_s, &["pull", r.as_str(), b.as_str()]).await,
    (Some(r), None) => run_git(&repo_s, &["pull", r.as_str()]).await,
    _ => run_git(&repo_s, &["pull"]).await,
  }
}

#[tauri::command]
pub async fn git_push(req: GitPushRequest, state: State<'_, AppState>) -> Result<String, String> {
  let root = workspace_root(&state).await?;
  let repo = ensure_within(&root, Path::new(&req.repo_path))?;
  let set_upstream = req.set_upstream == Some(true);
  let repo_s = repo.to_string_lossy().to_string();
  if set_upstream && req.remote.is_none() && req.branch.is_none() {
    return run_git(&repo_s, &["push", "-u", "origin", "HEAD"]).await;
  }
  let mut parts: Vec<String> = vec!["push".to_string()];
  if set_upstream {
    parts.push("-u".to_string());
  }
  if let Some(r) = &req.remote {
    parts.push(r.clone());
  }
  if let Some(b) = &req.branch {
    parts.push(b.clone());
  }
  let arg_refs: Vec<&str> = parts.iter().map(|s| s.as_str()).collect();
  run_git(&repo_s, &arg_refs).await
}
