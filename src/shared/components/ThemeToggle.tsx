import React, { useEffect, useState } from "react";

type Scheme = "light" | "dark";

const getSystemScheme = (): Scheme => {
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
};

const getStoredScheme = (): Scheme | null => {
  try {
    const val = localStorage.getItem("color-scheme");
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
};

const syncMetaColorScheme = (stored: Scheme | null) => {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", stored ?? "light dark");
  }
};

export const ThemeToggle: React.FC<{ className?: string }> = ({ className = "" }) => {
  const [systemScheme, setSystemScheme] = useState<Scheme>(getSystemScheme);
  const [storedScheme, setStoredScheme] = useState<Scheme | null>(getStoredScheme);

  const renderedScheme: Scheme = storedScheme ?? systemScheme;

  useEffect(() => {
    syncMetaColorScheme(storedScheme);
  }, [storedScheme]);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setSystemScheme(e.matches ? "dark" : "light");
    };
    mq.addEventListener("change", handleMediaChange);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") {
        const next = e.newValue === "light" || e.newValue === "dark" ? e.newValue : null;
        setStoredScheme(next);
      }
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      mq.removeEventListener("change", handleMediaChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const handleToggle = () => {
    const target: Scheme = renderedScheme === "dark" ? "light" : "dark";
    if (target === systemScheme) {
      try {
        localStorage.removeItem("color-scheme");
      } catch {
        // Ignore private browsing storage restriction
      }
      setStoredScheme(null);
      syncMetaColorScheme(null);
    } else {
      try {
        localStorage.setItem("color-scheme", target);
      } catch {
        // Ignore private browsing storage restriction
      }
      setStoredScheme(target);
      syncMetaColorScheme(target);
    }
  };

  const isDark = renderedScheme === "dark";

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={`theme-toggle-btn ${className}`.trim()}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
      ) : (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
      <span>{isDark ? "Light" : "Dark"}</span>
    </button>
  );
};

export default ThemeToggle;
