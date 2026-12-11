import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useMediaQuery } from "../hooks/useMediaQuery";

const THEME_KEY = "devhub-theme";
const PREFERENCE_KEY = "devhub-theme-preference";
const ThemeContext = createContext(null);

const readPreference = () => {
  try {
    const stored = localStorage.getItem(PREFERENCE_KEY);
    if (["light", "dark", "system"].includes(stored)) return stored;
    if (["light", "dark"].includes(localStorage.getItem(THEME_KEY))) {
      return localStorage.getItem(THEME_KEY);
    }
  } catch {
    // localStorage can be unavailable in private browsing.
  }
  return "system";
};

export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState(readPreference);
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");
  const theme = preference === "system" ? (prefersDark ? "dark" : "light") : preference;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage failures; theme still applies for this session.
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFERENCE_KEY, preference);
    } catch {
      // Ignore storage failures.
    }
  }, [preference]);

  const setPreference = useCallback((next) => {
    if (["light", "dark", "system"].includes(next)) setPreferenceState(next);
  }, []);

  const toggle = useCallback(() => {
    setPreferenceState(theme === "dark" ? "light" : "dark");
  }, [theme]);

  const value = useMemo(
    () => ({ theme, preference, setPreference, toggle }),
    [theme, preference, setPreference, toggle]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}

export default ThemeProvider;
