"use client";

import type { ReactNode } from "react";
import { AlertCircle, Lock, RefreshCw, WifiOff } from "lucide-react";
import { useAppUi } from "./providers";

export function StatePanel({
  kind,
  message,
  onRetry,
}: {
  kind: "loading" | "empty" | "error" | "slow" | "forbidden" | "offline";
  message?: string;
  onRetry?: () => void;
}) {
  const { t } = useAppUi();
  const label =
    message ??
    (kind === "loading"
      ? t.loading
      : kind === "empty"
        ? t.empty
        : kind === "forbidden"
          ? t.noPermission
          : kind === "offline"
            ? t.offline
            : t.error);

  return (
    <div
      role={kind === "error" || kind === "forbidden" ? "alert" : "status"}
      className="flex flex-col items-start gap-3 border-y border-line bg-surface px-4 py-6 text-ink"
    >
      <div className="flex items-center gap-2 text-base font-medium">
        {kind === "error" && (
          <AlertCircle className="h-5 w-5 text-danger" aria-hidden="true" />
        )}
        {kind === "forbidden" && (
          <Lock className="h-5 w-5 text-attention" aria-hidden="true" />
        )}
        {kind === "offline" && (
          <WifiOff className="h-5 w-5 text-muted" aria-hidden="true" />
        )}
        <span>{label}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="touch-target inline-flex items-center gap-2 rounded border border-line bg-ground px-4 text-sm font-medium text-ink hover:bg-line/50"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {t.retry}
        </button>
      )}
    </div>
  );
}

export function RegisterRow({
  title,
  meta,
  right,
  accent,
}: {
  title: string;
  meta: string;
  right?: ReactNode;
  accent?: "default" | "attention" | "danger" | "primary";
}) {
  const dot =
    accent === "attention"
      ? "bg-attention"
      : accent === "danger"
        ? "bg-danger"
        : accent === "primary"
          ? "bg-primary"
          : "bg-line";
  return (
    <div className="ruled-row flex min-h-14 items-center justify-between gap-4 bg-surface px-4 py-3">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={`mt-2 h-2 w-2 shrink-0 rounded-full ${dot}`}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <div className="truncate text-base font-medium text-ink">{title}</div>
          <div className="truncate text-sm text-muted">{meta}</div>
        </div>
      </div>
      {right ? (
        <div className="shrink-0 text-sm font-medium text-ink">{right}</div>
      ) : null}
    </div>
  );
}

export function PublicBrandBar() {
  const { t, toggleLocale, toggleTheme, dark } = useAppUi();
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-surface px-4 py-3">
      <a href="/" className="text-lg font-semibold tracking-tight text-primary">
        {t.brand}
      </a>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleLocale}
          className="touch-target rounded border border-line px-3 text-sm font-medium text-ink hover:bg-ground"
        >
          {t.language}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="touch-target rounded border border-line px-3 text-sm font-medium text-ink hover:bg-ground"
        >
          {dark ? t.lightMode : t.darkMode}
        </button>
      </div>
    </header>
  );
}
