import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const detail = this.state.error?.message || String(this.state.error || '');
      return (
        <div className="error-boundary-fallback" role="alert">
          <h2>Algo salió mal</h2>
          <p>Recarga la página o vuelve al panel principal.</p>
          {detail ? (
            <p style={{ color: 'var(--text-tertiary)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
              {detail}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.assign('/panel');
            }}
          >
            Ir al panel
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
