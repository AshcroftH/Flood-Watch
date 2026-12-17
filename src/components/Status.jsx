// Shows loading, error and empty messages in a consistent way (announced to screen readers).
export default function Status({ state, empty, children }) {
  if (state.status === 'loading' && !state.data) {
    return <p className="status" role="status">Loading data from the Environment Agency&hellip;</p>;
  }
  if (state.status === 'error') {
    return <p className="status status-error" role="alert">{state.error}</p>;
  }
  if (state.status === 'ready' && empty) {
    return <p className="status">{empty}</p>;
  }
  return children || null;
}
