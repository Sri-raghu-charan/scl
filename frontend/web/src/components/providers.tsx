"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import enMessages from "../messages/en.json";
import teMessages from "../messages/te.json";

type Locale = "en" | "te";
type Messages = typeof enMessages;

interface AppUiContextValue {
  locale: Locale;
  toggleLocale: () => void;
  t: Messages;
  dark: boolean;
  toggleTheme: () => void;
}

const AppUiContext = createContext<AppUiContextValue | null>(null);

export function useAppUi(): AppUiContextValue {
  const ctx = useContext(AppUiContext);
  if (!ctx) throw new Error("useAppUi must be used within AppProviders");
  return ctx;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  const [locale, setLocale] = useState<Locale>("en");
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const savedLocale = localStorage.getItem("scl_locale");
    if (savedLocale === "te") setLocale("te");
    const savedDark = localStorage.getItem("scl_theme") === "dark";
    setDark(savedDark);
    document.documentElement.classList.toggle("dark", savedDark);
  }, []);

  const toggleLocale = () => {
    setLocale((prev) => {
      const next = prev === "en" ? "te" : "en";
      localStorage.setItem("scl_locale", next);
      document.documentElement.lang = next;
      return next;
    });
  };

  const toggleTheme = () => {
    setDark((prev) => {
      const next = !prev;
      localStorage.setItem("scl_theme", next ? "dark" : "light");
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

  return (
    <QueryClientProvider client={queryClient}>
      <AppUiContext.Provider
        value={{
          locale,
          toggleLocale,
          t: locale === "te" ? teMessages : enMessages,
          dark,
          toggleTheme,
        }}
      >
        {children}
      </AppUiContext.Provider>
    </QueryClientProvider>
  );
}
