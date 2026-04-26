pub fn parse_symbol(language: &str, line: &str) -> Option<(String, String)> {
  let trimmed = line.trim();
  if language == "python" && trimmed.starts_with("def ") {
    let name = trimmed
      .trim_start_matches("def ")
      .split('(')
      .next()
      .unwrap_or_default()
      .trim()
      .to_string();
    if !name.is_empty() {
      return Some((name, "function".to_string()));
    }
  }
  if (language == "javascript" || language == "typescript") && trimmed.contains("function ") {
    let after = trimmed
      .split("function ")
      .nth(1)
      .unwrap_or_default()
      .split('(')
      .next()
      .unwrap_or_default()
      .trim()
      .to_string();
    if !after.is_empty() {
      return Some((after, "function".to_string()));
    }
  }
  if language == "rust" && trimmed.starts_with("fn ") {
    let name = trimmed
      .trim_start_matches("fn ")
      .split('(')
      .next()
      .unwrap_or_default()
      .trim()
      .to_string();
    if !name.is_empty() {
      return Some((name, "function".to_string()));
    }
  }
  if trimmed.starts_with("class ") {
    let name = trimmed
      .trim_start_matches("class ")
      .split([' ', '{', ':'])
      .next()
      .unwrap_or_default()
      .trim()
      .to_string();
    if !name.is_empty() {
      return Some((name, "class".to_string()));
    }
  }
  None
}
