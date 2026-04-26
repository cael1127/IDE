import { useRef } from 'react'

export default function ResizableSplit({ direction = 'horizontal', onResize, className = '' }) {
  const draggingRef = useRef(false)

  const onMouseDown = (event) => {
    event.preventDefault()
    draggingRef.current = true
    let lastX = event.clientX
    let lastY = event.clientY

    const onMove = (moveEvent) => {
      if (!draggingRef.current) return
      const dx = moveEvent.clientX - lastX
      const dy = moveEvent.clientY - lastY
      lastX = moveEvent.clientX
      lastY = moveEvent.clientY
      onResize?.({
        dx,
        dy,
        delta: direction === 'horizontal' ? dx : dy,
      })
    }

    const onUp = () => {
      draggingRef.current = false
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return (
    <div
      role="separator"
      aria-orientation={direction === 'horizontal' ? 'vertical' : 'horizontal'}
      className={`resizable-split ${direction} ${className}`.trim()}
      onMouseDown={onMouseDown}
    />
  )
}
