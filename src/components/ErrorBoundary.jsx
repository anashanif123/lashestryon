import React from "react";

// Keeps a crash in one part of the page from blanking the whole site, and offers a reload.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error(error, info?.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    const debug = typeof location !== "undefined" && /[?&]debug\b/.test(location.search);
    return (
      <div className="crash" role="alert">
        <h1>Something went wrong on this page.</h1>
        <p>Reload to try again. Your photo was never uploaded, so nothing is lost.</p>
        <button type="button" className="primary-btn" onClick={() => location.reload()}>
          Reload
        </button>
        {debug && <pre>{String(this.state.error?.stack || this.state.error)}</pre>}
      </div>
    );
  }
}
