use std::process::Stdio;

use tokio::process::Command;

pub async fn run_git(repo_path: &str, args: &[&str]) -> Result<String, String> {
  let output = Command::new("git")
    .args(args)
    .current_dir(repo_path)
    .stdout(Stdio::piped())
    .stderr(Stdio::piped())
    .output()
    .await
    .map_err(|e| format!("git command failed: {e}"))?;
  if !output.status.success() {
    return Err(String::from_utf8_lossy(&output.stderr).to_string());
  }
  Ok(String::from_utf8_lossy(&output.stdout).to_string())
}
