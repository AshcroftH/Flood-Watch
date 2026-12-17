import { useEffect, useState } from 'react';

/**
 * Runs an async function whenever the dependencies change, cancelling the previous request.
 * Pass null instead of a function to stay idle (for calls that depend on an earlier choice).
 */
export function useAsync(fn, deps) {
  const [state, setState] = useState({ status: 'idle', data: null, error: null });

  useEffect(() => {
    if (!fn) {
      setState({ status: 'idle', data: null, error: null });
      return undefined;
    }
    const controller = new AbortController();
    setState((prev) => ({ status: 'loading', data: prev.data, error: null }));
    fn(controller.signal)
      .then((data) => setState({ status: 'ready', data, error: null }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setState({ status: 'error', data: null, error: err.message || 'Something went wrong.' });
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
