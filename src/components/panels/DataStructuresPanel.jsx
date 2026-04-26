import { useEffect, useMemo, useRef } from 'react'

function magnitudeColor(value, max) {
  if (typeof value !== 'number') {
    return '#3a3d41'
  }
  const ratio = max === 0 ? 0 : Math.min(value / max, 1)
  const hue = 210 - Math.round(ratio * 120)
  return `hsl(${hue} 70% 55%)`
}

function renderTreeStructure(structure) {
  const nodes = structure.data?.nodes ?? []
  const edges = structure.data?.edges ?? []
  if (!nodes.length) return null
  return (
    <svg className="diagram-svg" viewBox="0 0 320 190" role="img" aria-label={`${structure.name} tree`}>
      {edges.map((edge, idx) => {
        const from = nodes.find((node) => node.id === edge[0])
        const to = nodes.find((node) => node.id === edge[1])
        if (!from || !to) return null
        return (
          <line
            key={`tree-edge-${idx}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke="#5a5d61"
            strokeWidth="2"
          />
        )
      })}
      {nodes.map((node) => (
        <g key={`tree-node-${node.id}`}>
          <circle cx={node.x} cy={node.y} r="16" fill="#007acc" />
          <text x={node.x} y={node.y + 5} textAnchor="middle" fill="#ffffff" fontSize="12">
            {node.value}
          </text>
        </g>
      ))}
    </svg>
  )
}

function renderGraphStructure(structure) {
  const nodes = structure.data?.nodes ?? []
  const edges = structure.data?.edges ?? []
  if (!nodes.length) return null
  return (
    <svg className="diagram-svg" viewBox="0 0 320 190" role="img" aria-label={`${structure.name} graph`}>
      {edges.map((edge, idx) => {
        const from = nodes.find((node) => node.id === edge.from)
        const to = nodes.find((node) => node.id === edge.to)
        if (!from || !to) return null
        return (
          <g key={`graph-edge-${idx}`}>
            <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#4f5256" strokeWidth="2" />
            {edge.weight != null && (
              <text
                x={(from.x + to.x) / 2}
                y={(from.y + to.y) / 2 - 6}
                fill="#dcdcaa"
                fontSize="11"
                textAnchor="middle"
              >
                {edge.weight}
              </text>
            )}
          </g>
        )
      })}
      {nodes.map((node) => (
        <g key={`graph-node-${node.id}`}>
          <circle cx={node.x} cy={node.y} r="14" fill="#0e639c" />
          <text x={node.x} y={node.y + 4} textAnchor="middle" fill="#ffffff" fontSize="11">
            {node.label ?? node.id}
          </text>
        </g>
      ))}
    </svg>
  )
}

export default function DataStructuresPanel({ execution, isRunning }) {
  const canvasRef = useRef(null)
  const chartRef = useRef(null)

  const structures = useMemo(
    () => execution?.result.structures ?? [],
    [execution?.result.structures],
  )
  const chartData = useMemo(
    () => execution?.result.chart_data ?? null,
    [execution?.result.chart_data],
  )
  const maxArrayValue = useMemo(() => {
    const arrayValues = structures
      .filter((structure) => structure.type === 'array')
      .flatMap((structure) => structure.data)
      .filter((value) => typeof value === 'number')
    return Math.max(...arrayValues, 1)
  }, [structures])

  useEffect(() => {
    let cancelled = false

    if (chartRef.current) {
      chartRef.current.destroy()
      chartRef.current = null
    }
    if (!chartData || !canvasRef.current) {
      return
    }

    const renderChart = async () => {
      const { default: Chart } = await import('chart.js/auto')
      if (cancelled || !canvasRef.current) {
        return
      }

      const chartType = chartData.chart_type || 'bar'
      const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: chartType === 'pie' } },
      }

      if (chartType !== 'pie') {
        options.scales = {
          x: { ticks: { color: '#9fa6ad' }, grid: { color: '#2f3236' } },
          y: { ticks: { color: '#9fa6ad' }, grid: { color: '#2f3236' } },
        }
      }

      chartRef.current = new Chart(canvasRef.current, {
        type: chartType,
        data: {
          labels: chartData.labels,
          datasets: [
            {
              label: 'Values',
              data: chartData.values,
              borderColor: '#007acc',
              backgroundColor: ['#007acc', '#0e639c', '#1177bb', '#569cd6', '#3e8ed0'],
              tension: 0.3,
            },
          ],
        },
        options,
      })
    }

    renderChart()

    return () => {
      cancelled = true
    }
  }, [chartData])

  useEffect(() => () => {
    if (chartRef.current) {
      chartRef.current.destroy()
    }
  }, [])

  if (isRunning) {
    return <div className="panel-empty">Preparing data structure visuals...</div>
  }

  if (!structures.length && !chartData) {
    return <div className="panel-empty">No structures or chart data available.</div>
  }

  return (
    <div className="structures-panel">
      {structures.map((structure) => (
        <section className="structure-block" key={`structure-${structure.name}`}>
          <h4>{structure.name}</h4>
          {structure.type === 'array' && (
            <div className="array-row">
              {structure.data.map((value, index) => (
                <div
                  key={`${structure.name}-${index}`}
                  className="array-cell"
                  style={{ borderColor: magnitudeColor(value, maxArrayValue) }}
                >
                  <small>{index}</small>
                  <strong>{String(value)}</strong>
                </div>
              ))}
            </div>
          )}
          {structure.type === 'dict' && (
            <div className="dict-row">
              {Object.entries(structure.data).map(([key, value]) => (
                <span className="dict-pill" key={`${structure.name}-${key}`}>
                  {key}: {String(value)}
                </span>
              ))}
            </div>
          )}
          {structure.type === 'tree' && renderTreeStructure(structure)}
          {structure.type === 'graph' && renderGraphStructure(structure)}
        </section>
      ))}

      {chartData && (
        <section className="structure-block">
          <h4>Chart</h4>
          <div className="chart-wrap">
            <canvas ref={canvasRef} />
          </div>
        </section>
      )}
    </div>
  )
}
