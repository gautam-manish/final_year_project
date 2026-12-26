import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';

const NOTHING = { path: null, data: null, error: null };

// Loads `path` and, with `everySeconds`, loads it again and again.
// Returns { data, error, reload }. After a failed refresh the old data stays, with the error.
export function useLoad(path, everySeconds = 0) {
  const [state, setState] = useState(NOTHING);
  const newestRequest = useRef(0);

  const reload = useCallback(async () => {
    if (!path) return;
    newestRequest.current += 1;
    const request = newestRequest.current;
    // A slow old answer must not replace a newer one, for example while typing a search.
    const isNewest = () => request === newestRequest.current;
    try {
      const data = await api.get(path);
      if (isNewest()) setState({ path, data, error: null });
    } catch (error) {
      if (isNewest())
        setState((old) => ({ path, data: isSamePage(old.path, path) ? old.data : null, error }));
    }
  }, [path]);

  useEffect(() => {
    let timer;
    let stopped = false;
    // The next request waits for the last answer, so a slow server is never asked twice at once.
    async function loadAndRepeat() {
      await reload();
      if (everySeconds && !stopped) timer = setTimeout(loadAndRepeat, everySeconds * 1000);
    }
    loadAndRepeat();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [reload, everySeconds]);

  const current = isSamePage(state.path, path) ? state : NOTHING;
  return { data: current.data, error: current.error, reload };
}

// While a search changes, the old list stays on screen. For another record it must not.
function isSamePage(oldPath, newPath) {
  return oldPath?.split('?')[0] === newPath?.split('?')[0];
}
