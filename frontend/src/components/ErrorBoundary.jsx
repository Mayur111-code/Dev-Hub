import { Component } from "react";
import { AlertCircle } from "lucide-react";
import Button from "./ui/Button";

const MAX_RETRIES = 2;

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, info: null, retryCount: 0 };
    this.handleRetry = this.handleRetry.bind(this);
    this.handleReload = this.handleReload.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("DevHub render error:", {
      message: error?.message,
      stack: error?.stack,
      componentStack: info?.componentStack,
      resetKey: this.props.resetKey,
    });
    this.setState({ info });
  }

  componentDidUpdate(previousProps) {
    if (this.state.error && previousProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null, info: null, retryCount: 0 });
    }
  }

  handleRetry() {
    this.setState((state) => ({
      error: null,
      info: null,
      retryCount: state.retryCount + 1,
    }));
  }

  handleReload() {
    window.location.reload();
  }

  render() {
    const { error, info, retryCount } = this.state;
    if (!error) return this.props.children;

    const canRetry = retryCount < MAX_RETRIES;

    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
        <div className="error-state max-w-lg" role="alert">
          <span className="error-state-icon text-danger"><AlertCircle size={24} /></span>
          <h1 className="text-xl font-bold text-ink">This page hit an unexpected error</h1>
          <p className="max-w-md text-sm leading-6 text-muted">
            We logged the details. Try rendering this section again, or reload DevHub to continue from a clean state.
          </p>

          <div className="mt-3 w-full rounded-xl border border-line bg-surface2 p-3 text-left">
            <p className="text-xs font-semibold text-ink">{error.name || "Error"}</p>
            <p className="mt-0.5 break-words text-xs text-muted">{error.message || "An unknown runtime error occurred."}</p>
          </div>

          {info?.componentStack && (
            <details className="mt-3 w-full rounded-xl border border-line bg-surface2 p-3 text-left">
              <summary className="cursor-pointer text-xs font-semibold text-ink">Technical component stack</summary>
              <pre className="scrollbar-thin mt-2 max-h-40 overflow-auto whitespace-pre-wrap text-[0.68rem] leading-5 text-muted">
                {info.componentStack}
              </pre>
            </details>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {canRetry && (
              <Button variant="secondary" onClick={this.handleRetry}>
                Try again
              </Button>
            )}
            <Button variant="primary" onClick={this.handleReload}>
              Reload application
            </Button>
          </div>

          {!canRetry && (
            <p className="mt-3 text-xs text-warning">
              This section failed after {MAX_RETRIES} retries. Reloading is recommended.
            </p>
          )}
        </div>
      </div>
    );
  }
}
