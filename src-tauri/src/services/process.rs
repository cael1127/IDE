pub fn runtime_for_language(language: &str) -> (&'static str, Vec<&'static str>) {
  match language {
    "python" => ("python", vec!["--version"]),
    "javascript" => ("node", vec!["--version"]),
    "typescript" => ("ts-node", vec!["--version"]),
    "java" => ("java", vec!["-version"]),
    "c" => ("gcc", vec!["--version"]),
    "cpp" => ("g++", vec!["--version"]),
    "csharp" => ("dotnet", vec!["--version"]),
    "go" => ("go", vec!["version"]),
    "rust" => ("rustc", vec!["--version"]),
    "ruby" => ("ruby", vec!["--version"]),
    "php" => ("php", vec!["--version"]),
    "swift" => ("swift", vec!["--version"]),
    "kotlin" => ("kotlinc", vec!["-version"]),
    "r" => ("Rscript", vec!["--version"]),
    "sql" => ("sqlite3", vec!["--version"]),
    _ => ("", vec![]),
  }
}
