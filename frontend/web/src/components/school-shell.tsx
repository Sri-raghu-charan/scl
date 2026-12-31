"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Home,
  IndianRupee,
  MessageSquare,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { useAppUi } from "./providers";

export function SchoolShell({
  schoolName,
  roleLabel,
  children,
}: {
  schoolName: string;
  roleLabel?: string;
  children: ReactNode;
}) {
  const { t, toggleLocale, toggleTheme, dark } = useAppUi();
  const pathname = usePathname();

  const nav = [
    { href: "/home", label: t.home, icon: Home },
    { href: "/homework", label: t.homework, icon: BookOpen },
    { href: "/fees", label: t.fees, icon: IndianRupee },
    { href: "/messages", label: t.messages, icon: MessageSquare },
    { href: "/approvals", label: t.approvals, icon: Users },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-ground md:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-surface md:flex">
        <div className="border-b border-line px-5 py-4">
          <div className="truncate text-lg font-semibold text-primary">
            {schoolName}
          </div>
          <div className="text-xs text-muted">
            {roleLabel ? `${roleLabel} · ` : ""}
            {t.brand}
          </div>
        </div>
        <nav className="flex-1 py-2" aria-label="Primary navigation">
          {nav.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`touch-target flex items-center gap-3 px-5 text-base ${
                  active
                    ? "border-l-2 border-primary bg-ground font-semibold text-primary"
                    : "text-ink hover:bg-ground"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex gap-2 border-t border-line p-4">
          <button
            type="button"
            onClick={toggleLocale}
            className="touch-target flex-1 rounded border border-line text-sm font-medium text-ink hover:bg-ground"
          >
            {t.language}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="touch-target flex-1 rounded border border-line text-sm font-medium text-ink hover:bg-ground"
          >
            {dark ? t.lightMode : t.darkMode}
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-4 py-3 md:hidden">
          <div className="min-w-0">
            <div className="truncate text-base font-semibold text-primary">
              {schoolName}
            </div>
            <div className="text-xs text-muted">{t.brand}</div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              className="touch-target rounded border border-line px-2.5 text-xs font-medium text-ink"
            >
              {t.language}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="touch-target rounded border border-line px-2.5 text-xs font-medium text-ink"
            >
              {dark ? t.lightMode : t.darkMode}
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-0 py-4 md:px-6 md:py-6">
          {children}
        </main>
      </div>

      {/* Mobile bottom tabs */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface md:hidden"
        aria-label="Bottom navigation"
      >
        {nav.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`touch-target flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium ${
                active ? "text-primary" : "text-muted"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
