import { Component } from "react";
import { AlertCircle } from "lucide-react";
import Button from "./ui/Button";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("DevHub render error:", error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="error-state max-w-md">
          <span className="error-state-icon text-danger"><AlertCircle size={24} /></span>
          <h1 className="text-xl font-bold text-ink">This page hit an unexpected error</h1>
          <p className="text-sm text-muted">Reload DevHub to continue from a clean state.</p>
          <Button variant="primary" className="mt-3" onClick={() => window.location.reload()}>
            Reload application
          </Button>
        </div>
      </div>
    );
  }
}
