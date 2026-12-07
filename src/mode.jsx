import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const KEY = 'appMode';
const Ctx = createContext(null);
export const useMode = () => useContext(Ctx);

// UI text: survey -> question
export const word = (isQuestion, s) =>
  isQuestion
    ? s.replace(/Surveys/g, 'Questions').replace(/surveys/g, 'questions')
        .replace(/Survey/g, 'Question').replace(/survey/g, 'question')
    : s;

export function ModeProvider({ children }) {
  const [mode, setModeRaw] = useState(() =>
    localStorage.getItem(KEY) === 'question' ? 'question' : 'survey'
  );
  const setMode = useCallback((m) => {
    setModeRaw(m);
    try { localStorage.setItem(KEY, m); } catch { /* ignore */ }
  }, []);
  const value = useMemo(() => {
    const isQuestion = mode === 'question';
    return { mode, isQuestion, setMode, tr: (s) => word(isQuestion, s) };
  }, [mode, setMode]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}