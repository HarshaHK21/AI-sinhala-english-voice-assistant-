import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** Rendered instead of the children after an error. */
  fallback?: ReactNode;
}

/** Keeps one failing widget (e.g. the waveform) from blanking the whole app. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ui] component error', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      this.props.fallback ?? (
        <div role="alert" className="m-4 rounded-xl border border-refuted/30 bg-refuted-bg p-4">
          <p className="m-0 font-semibold text-refuted">Something went wrong.</p>
          <button
            type="button"
            className="btn btn-outline mt-2"
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
        </div>
      )
    );
  }
}
