import { useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';

export type Theme = 'light' | 'dark';

/** Light, until the person chooses dark in this browser. */
export function useTheme() {
  const [stored, setTheme] = useLocalStorage('theme', 'light');
  const theme: Theme = stored === 'dark' ? 'dark' : 'light';
  return { theme, setTheme: (next: Theme) => setTheme(next) };
}

/** Call once, in App. public/theme.js sets it before the first paint. */
export function useApplyTheme() {
  const { theme } = useTheme();
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
}
