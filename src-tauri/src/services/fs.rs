use std::{
  fs,
  path::{Path, PathBuf},
};

pub fn is_text_extension(path: &Path) -> bool {
  matches!(
    path.extension().and_then(|x| x.to_str()).unwrap_or_default(),
    "js"
      | "jsx"
      | "ts"
      | "tsx"
      | "py"
      | "rs"
      | "go"
      | "java"
      | "kt"
      | "swift"
      | "rb"
      | "php"
      | "c"
      | "cpp"
      | "cs"
      | "sql"
      | "json"
      | "toml"
      | "yaml"
      | "yml"
      | "md"
      | "txt"
      | "css"
      | "html"
  )
}

pub fn collect_workspace_files(base: &Path, out: &mut Vec<PathBuf>) {
  if let Ok(entries) = fs::read_dir(base) {
    for entry in entries.flatten() {
      let path = entry.path();
      if path
        .file_name()
        .and_then(|n| n.to_str())
        .map(|name| name.starts_with('.') || name == "node_modules" || name == "target")
        .unwrap_or(false)
      {
        continue;
      }
      if path.is_dir() {
        collect_workspace_files(&path, out);
      } else if is_text_extension(&path) {
        out.push(path);
      }
      if out.len() > 1500 {
        return;
      }
    }
  }
}
