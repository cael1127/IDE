use serde::Deserialize;
use tauri::State;
use uuid::Uuid;

use crate::app_state::{AppState, DebugSession};
use crate::policy::workspace::{ensure_within, workspace_root};

#[derive(Deserialize)]
pub struct DebugStartRequest {
  pub language: String,
  pub file_path: String,
  pub entry_line: Option<usize>,
}

#[derive(Deserialize)]
pub struct DebugIdRequest {
  pub id: String,
}

#[derive(Deserialize)]
pub struct DebugBreakpointsRequest {
  pub id: String,
  pub breakpoints: Vec<usize>,
}

#[derive(Deserialize)]
pub struct DebugWatchRequest {
  pub id: String,
  pub watch: String,
}

fn normalize_breakpoints(mut points: Vec<usize>) -> Vec<usize> {
  points.retain(|p| *p > 0);
  points.sort_unstable();
  points.dedup();
  points
}

#[tauri::command]
pub async fn debug_start(
  req: DebugStartRequest,
  state: State<'_, AppState>,
) -> Result<DebugSession, String> {
  let root = workspace_root(&state).await?;
  ensure_within(&root, std::path::Path::new(&req.file_path))?;
  let id = Uuid::new_v4().to_string();
  let session = DebugSession {
    id: id.clone(),
    language: req.language.clone(),
    file_path: req.file_path.clone(),
    current_line: req.entry_line.unwrap_or(1),
    breakpoints: vec![],
    watches: vec![],
    call_stack: vec![format!("main ({})", req.file_path)],
    mode: "paused".to_string(),
  };
  state
    .debug_sessions
    .lock()
    .await
    .insert(id.clone(), session.clone());
  Ok(session)
}

#[tauri::command]
pub async fn debug_set_breakpoints(
  req: DebugBreakpointsRequest,
  state: State<'_, AppState>,
) -> Result<DebugSession, String> {
  let mut sessions = state.debug_sessions.lock().await;
  let session = sessions
    .get_mut(&req.id)
    .ok_or_else(|| "Debug session not found".to_string())?;
  session.breakpoints = normalize_breakpoints(req.breakpoints);
  Ok(session.clone())
}

#[tauri::command]
pub async fn debug_add_watch(
  req: DebugWatchRequest,
  state: State<'_, AppState>,
) -> Result<DebugSession, String> {
  let mut sessions = state.debug_sessions.lock().await;
  let session = sessions
    .get_mut(&req.id)
    .ok_or_else(|| "Debug session not found".to_string())?;
  if !req.watch.trim().is_empty() && !session.watches.contains(&req.watch) {
    session.watches.push(req.watch);
  }
  Ok(session.clone())
}

#[tauri::command]
pub async fn debug_step_over(
  req: DebugIdRequest,
  state: State<'_, AppState>,
) -> Result<DebugSession, String> {
  let mut sessions = state.debug_sessions.lock().await;
  let session = sessions
    .get_mut(&req.id)
    .ok_or_else(|| "Debug session not found".to_string())?;
  session.mode = "paused".to_string();
  session.current_line += 1;
  if !session.breakpoints.is_empty() && session.breakpoints.contains(&session.current_line) {
    session.call_stack = vec![format!("breakpoint@{}", session.current_line)];
  } else {
    session.call_stack = vec![format!("step@{}", session.current_line)];
  }
  Ok(session.clone())
}

#[tauri::command]
pub async fn debug_continue(
  req: DebugIdRequest,
  state: State<'_, AppState>,
) -> Result<DebugSession, String> {
  let mut sessions = state.debug_sessions.lock().await;
  let session = sessions
    .get_mut(&req.id)
    .ok_or_else(|| "Debug session not found".to_string())?;
  session.mode = "running".to_string();
  let next_breakpoint = session
    .breakpoints
    .iter()
    .copied()
    .find(|bp| *bp > session.current_line);
  session.current_line = next_breakpoint.unwrap_or(session.current_line + 5);
  session.mode = "paused".to_string();
  session.call_stack = vec![format!("continue@{}", session.current_line)];
  Ok(session.clone())
}

#[tauri::command]
pub async fn debug_get(
  req: DebugIdRequest,
  state: State<'_, AppState>,
) -> Result<DebugSession, String> {
  let sessions = state.debug_sessions.lock().await;
  let session = sessions
    .get(&req.id)
    .ok_or_else(|| "Debug session not found".to_string())?;
  Ok(session.clone())
}

#[tauri::command]
pub async fn debug_stop(req: DebugIdRequest, state: State<'_, AppState>) -> Result<(), String> {
  state.debug_sessions.lock().await.remove(&req.id);
  Ok(())
}
