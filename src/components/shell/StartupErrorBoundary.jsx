import { Component } from 'react'

export default class StartupErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    console.error('Startup render failure:', error)
  }

  render() {
    if (!this.state.error) {
      return this.props.children
    }
    return (
      <div className="startup-error-screen">
        <h1>Polyglot IDE failed to start</h1>
        <p>The app hit a startup error instead of loading the interface.</p>
        <pre>{String(this.state.error?.message || this.state.error)}</pre>
      </div>
    )
  }
}
