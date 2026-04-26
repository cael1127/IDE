import Editor from '@monaco-editor/react'
import { useEffect, useRef } from 'react'

const LANGUAGE_MAP = {
  python: 'python',
  javascript: 'javascript',
  typescript: 'typescript',
  java: 'java',
  c: 'c',
  cpp: 'cpp',
  csharp: 'csharp',
  go: 'go',
  rust: 'rust',
  ruby: 'ruby',
  php: 'php',
  swift: 'swift',
  kotlin: 'kotlin',
  r: 'r',
  sql: 'sql',
}

export default function MonacoEditor({
  value,
  language,
  onChange,
  onCursorChange,
  onEditorMount,
  diagnostics = [],
  settings,
  onReady,
}) {
  const mappedLanguage = LANGUAGE_MAP[language] ?? 'plaintext'
  const editorRef = useRef(null)
  const monacoRef = useRef(null)

  useEffect(() => {
    if (!editorRef.current || !monacoRef.current) return
    const model = editorRef.current.getModel()
    if (!model) return
    const markers = diagnostics.map((item) => ({
      startLineNumber: item.line,
      startColumn: item.column || 1,
      endLineNumber: item.line,
      endColumn: (item.column || 1) + 1,
      message: item.message,
      severity:
        item.severity === 'warning'
          ? monacoRef.current.MarkerSeverity.Warning
          : item.severity === 'info' || item.severity === 'hint'
            ? monacoRef.current.MarkerSeverity.Info
            : monacoRef.current.MarkerSeverity.Error,
    }))
    monacoRef.current.editor.setModelMarkers(model, 'polyglot-lsp', markers)
  }, [diagnostics])

  return (
    <Editor
      height="100%"
      defaultLanguage={mappedLanguage}
      language={mappedLanguage}
      value={value}
      onChange={(next) => onChange(next ?? '')}
      onMount={(editor, monaco) => {
        editorRef.current = editor
        monacoRef.current = monaco
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
          window.dispatchEvent(new CustomEvent('ide:run-active'))
        })
        editor.onDidChangeCursorPosition((evt) => {
          onCursorChange?.({ line: evt.position.lineNumber, col: evt.position.column })
        })
        onReady?.({
          revealLine: (line) => {
            editor.revealLineInCenter(line)
            editor.setPosition({ lineNumber: line, column: 1 })
            editor.focus()
          },
        })
        onEditorMount?.(editor, monaco)
      }}
      theme="vs-dark"
      options={{
        fontFamily: 'JetBrains Mono, Fira Code, monospace',
        fontSize: settings?.fontSize ?? 14,
        wordWrap: settings?.wordWrap ?? 'off',
        minimap: { enabled: settings?.minimap ?? true },
        automaticLayout: true,
        smoothScrolling: true,
        cursorBlinking: 'smooth',
        lineNumbers: 'on',
        roundedSelection: false,
      }}
    />
  )
}
