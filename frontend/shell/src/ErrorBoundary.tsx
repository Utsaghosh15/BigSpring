import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }

type State = { hasError: boolean; message: string }

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(err: Error): State {
    return { hasError: true, message: err.message }
  }

  componentDidCatch(err: Error, info: ErrorInfo) {
    console.error('Shell ErrorBoundary:', err, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-full flex-col items-center justify-center bg-slate-100 p-6 text-center">
          <p className="text-sm font-medium text-slate-800">
            Something went wrong in this view.
          </p>
          <p className="mt-2 max-w-md text-xs text-slate-500">{this.state.message}</p>
          <button
            type="button"
            className="mt-6 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700"
            onClick={() => window.location.assign('/')}
          >
            Back to onboarding
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
