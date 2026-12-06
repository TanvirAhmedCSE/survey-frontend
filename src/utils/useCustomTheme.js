import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';

const KEY = 'customThemeUpdated';

// Saved Custom template settings ({ color, logo }). Reloads when the tab regains focus
// or another tab saves, so Builder updates after the user edits in the preview tab.
export function useCustomTheme() {
  const [custom, setCustom] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(() => {
    api
      .get('/auth/custom-theme')
      .then((c) => setCustom(c || {}))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    load();
    const onStorage = (e) => e.key === KEY && load();
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', load);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', load);
    };
  }, [load]);

  const save = useCallback(async (patch) => {
    const next = await api.patch('/auth/custom-theme', patch);
    setCustom(next);
    localStorage.setItem(KEY, String(Date.now()));
    return next;
  }, []);

  return { custom, loaded, save };
}