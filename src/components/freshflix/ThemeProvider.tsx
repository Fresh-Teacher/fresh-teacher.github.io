import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type Theme = "light" | "dark";
const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void } | null>(null);
const storageKey = "freshflix-theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const explicitPreference = useRef(false);

  useEffect(() => {
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    let preference: Theme | null = null;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === "light" || saved === "dark") preference = saved;
    } catch { /* Theme switching remains available when storage is blocked. */ }
    explicitPreference.current = preference !== null;
    setTheme(preference ?? (system.matches ? "dark" : "light"));
    const syncSystem = () => {
      if (!explicitPreference.current) setTheme(system.matches ? "dark" : "light");
    };
    const syncStorage = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return;
      preference = event.newValue === "light" || event.newValue === "dark" ? event.newValue : null;
      explicitPreference.current = preference !== null;
      setTheme(preference ?? (system.matches ? "dark" : "light"));
    };
    system.addEventListener("change", syncSystem);
    window.addEventListener("storage", syncStorage);
    return () => {
      system.removeEventListener("change", syncSystem);
      window.removeEventListener("storage", syncStorage);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  // Leaving Entertainment hands the page back to the Library's own theme.
  useEffect(() => () => {
    let libraryDark = false;
    try { libraryDark = localStorage.getItem("ft-theme") === "dark"; } catch { /* storage unavailable */ }
    document.documentElement.classList.toggle("dark", libraryDark);
    document.documentElement.style.colorScheme = "";
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    explicitPreference.current = true;
    setTheme(next);
    try { localStorage.setItem(storageKey, next); } catch { /* Storage is optional. */ }
  };

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}