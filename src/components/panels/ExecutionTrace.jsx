import { useEffect, useRef, useState } from 'react'

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export default function ExecutionTrace({ execution, isRunning }) {
  const [activeStep, setActiveStep] = useState(0)
  const [isStepping, setIsStepping] = useState(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  if (isRunning) {
    return <div className="panel-empty">Preparing execution trace...</div>
  }

  const trace = execution?.result.trace ?? []
  if (!trace.length) {
    return <div className="panel-empty">No trace available for this run.</div>
  }

  const runStepThrough = async () => {
    if (isStepping) {
      return
    }
    setIsStepping(true)
    for (let i = activeStep; i < trace.length; i += 1) {
      if (!mountedRef.current) {
        return
      }
      setActiveStep(i)
      await sleep(500)
    }
    if (mountedRef.current) {
      setIsStepping(false)
    }
  }

  return (
    <div className="trace-panel">
      <div className="trace-controls">
        <button type="button" className="minor-btn" onClick={runStepThrough} disabled={isStepping}>
          Step through
        </button>
        <button
          type="button"
          className="minor-btn"
          onClick={() => {
            setActiveStep(0)
            setIsStepping(false)
          }}
        >
          Reset
        </button>
      </div>
      <div className="trace-list">
        {trace.map((item, index) => (
          <div
            className={`trace-row ${index === activeStep ? 'is-active' : ''}`}
            key={`trace-${item.step}`}
          >
            <span>#{item.step}</span>
            <span>L{item.line}</span>
            <span>{item.description}</span>
            <span className="trace-badges">
              {item.vars_changed.map((varName) => (
                <b key={`${item.step}-${varName}`} className="trace-badge">
                  {varName}
                </b>
              ))}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
