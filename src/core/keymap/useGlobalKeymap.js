import { useEffect } from 'react'

function isInputLike(target) {
  const tag = target?.tagName?.toLowerCase()
  return tag === 'input' || tag === 'textarea' || target?.isContentEditable
}

export function useGlobalKeymap({
  onSave,
  onRun,
  onCommandPalette,
  onQuickOpen,
  onSearchInFiles,
}) {
  useEffect(() => {
    const onKeyDown = (event) => {
      const lowerKey = event.key.toLowerCase()
      const mod = event.ctrlKey || event.metaKey
      if (mod && lowerKey === 's') {
        event.preventDefault()
        onSave?.()
        return
      }
      if (event.key === 'F5') {
        event.preventDefault()
        onRun?.()
        return
      }
      if (mod && event.shiftKey && lowerKey === 'p') {
        event.preventDefault()
        onCommandPalette?.()
        return
      }
      if (mod && lowerKey === 'p') {
        event.preventDefault()
        onQuickOpen?.()
        return
      }
      if (mod && event.shiftKey && lowerKey === 'f') {
        event.preventDefault()
        onSearchInFiles?.()
        return
      }
      if (isInputLike(event.target) && lowerKey !== 'escape') {
        return
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onSave, onRun, onCommandPalette, onQuickOpen, onSearchInFiles])
}
