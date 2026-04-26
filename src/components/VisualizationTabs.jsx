import { lazy, Suspense } from 'react'
import OutputConsole from './panels/OutputConsole'
import ExecutionTrace from './panels/ExecutionTrace'
import MemoryInspector from './panels/MemoryInspector'

const DataStructuresPanel = lazy(() => import('./panels/DataStructuresPanel'))

const PANEL_TABS = [
  { id: 'output', label: 'Output' },
  { id: 'trace', label: 'Trace' },
  { id: 'memory', label: 'Memory' },
  { id: 'structures', label: 'Structs' },
]

export default function VisualizationTabs({
  activeTab,
  setActiveTab,
  execution,
  isRunning,
}) {
  return (
    <div className="viz-shell">
      <div className="viz-tab-row">
        {PANEL_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`viz-tab ${activeTab === tab.id ? 'is-active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="viz-content">
        {activeTab === 'output' && (
          <OutputConsole execution={execution} isRunning={isRunning} />
        )}
        {activeTab === 'trace' && (
          <ExecutionTrace
            key={execution?.timestamp ?? 'trace-empty'}
            execution={execution}
            isRunning={isRunning}
          />
        )}
        {activeTab === 'memory' && (
          <MemoryInspector execution={execution} isRunning={isRunning} />
        )}
        {activeTab === 'structures' && (
          <Suspense fallback={<div className="panel-empty">Loading structure renderer...</div>}>
            <DataStructuresPanel execution={execution} isRunning={isRunning} />
          </Suspense>
        )}
      </div>
    </div>
  )
}
