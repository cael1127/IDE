import { useMemo, useRef } from 'react'
import hljs from '../lib/highlightSetup'

function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function getCursorPosition(text, index) {
  const before = text.slice(0, index)
  const lines = before.split('\n')
  return {
    line: lines.length,
    col: lines[lines.length - 1].length + 1,
  }
}

export default function CodeEditor({
  code,
  language,
  onCodeChange,
  onRun,
  onCursorChange,
}) {
  const textareaRef = useRef(null)
  const lineRef = useRef(null)
  const highlightRef = useRef(null)

  const highlightedCode = useMemo(() => {
    if (!code) {
      return ''
    }
    try {
      return hljs.highlight(code, {
        language: language.highlight,
        ignoreIllegals: true,
      }).value
    } catch {
      return escapeHtml(code)
    }
  }, [code, language.highlight])

  const lineCount = useMemo(() => Math.max(code.split('\n').length, 1), [code])

  const syncScroll = () => {
    const textarea = textareaRef.current
    if (!textarea) {
      return
    }
    if (lineRef.current) {
      lineRef.current.scrollTop = textarea.scrollTop
    }
    if (highlightRef.current) {
      highlightRef.current.scrollTop = textarea.scrollTop
      highlightRef.current.scrollLeft = textarea.scrollLeft
    }
  }

  const updateCursor = () => {
    const textarea = textareaRef.current
    if (!textarea || !onCursorChange) {
      return
    }
    onCursorChange(getCursorPosition(code, textarea.selectionStart))
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Tab') {
      event.preventDefault()
      const textarea = textareaRef.current
      if (!textarea) {
        return
      }
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const next = `${code.slice(0, start)}  ${code.slice(end)}`
      onCodeChange(next)
      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 2
        updateCursor()
      })
      return
    }

    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      onRun()
    }
  }

  return (
    <div className="editor-shell">
      <div className="editor-header">{language.name}</div>
      <div className="editor-grid">
        <div className="line-gutter" ref={lineRef}>
          {Array.from({ length: lineCount }).map((_, idx) => (
            <div key={`line-${idx + 1}`} className="line-number">
              {idx + 1}
            </div>
          ))}
        </div>
        <div className="editor-stack">
          <pre className="highlight-layer" ref={highlightRef} aria-hidden="true">
            <code dangerouslySetInnerHTML={{ __html: `${highlightedCode}\n` }} />
          </pre>
          <textarea
            ref={textareaRef}
            className="code-input"
            value={code}
            spellCheck={false}
            onChange={(event) => onCodeChange(event.target.value)}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            onKeyUp={updateCursor}
            onClick={updateCursor}
            onSelect={updateCursor}
            aria-label={`${language.name} editor`}
          />
        </div>
      </div>
    </div>
  )
}
