"use client";

import Link from "next/link";
import { PublicBrandBar } from "@/components/ui";
import { useAppUi } from "@/components/providers";

export default function LaunchPage() {
  const { t } = useAppUi();
  return (
    <div className="flex min-h-screen flex-col">
      <PublicBrandBar />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-12">
        <p className="mb-2 text-sm font-medium uppercase tracking-wide text-primary">
          {t.brand}
        </p>
        <h1 className="mb-4 text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
          {t.tagline}
        </h1>
        <p className="mb-8 max-w-prose text-base text-muted">
          Built for rural schools across India. Daily homework, exam marks,
          two-way parent-teacher threads, and clear fee balances in English and
          Telugu.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/login"
            className="touch-target inline-flex items-center justify-center rounded bg-primary px-6 py-3 text-base font-medium text-primary-ink hover:opacity-90"
          >
            {t.signIn}
          </Link>
          <Link
            href="/signup"
            className="touch-target inline-flex items-center justify-center rounded border border-line bg-surface px-6 py-3 text-base font-medium text-ink hover:bg-ground"
          >
            {t.signUp}
          </Link>
          <Link
            href="/register-school"
            className="touch-target inline-flex items-center justify-center rounded border border-line bg-surface px-6 py-3 text-base font-medium text-ink hover:bg-ground"
          >
            {t.registerSchool}
          </Link>
        </div>
        <footer className="mt-12 flex flex-wrap gap-6 border-t border-line pt-6 text-sm text-muted">
          <Link href="/privacy" className="underline-offset-4 hover:underline">
            {t.privacy}
          </Link>
          <Link href="/terms" className="underline-offset-4 hover:underline">
            {t.terms}
          </Link>
          <Link href="/guide" className="underline-offset-4 hover:underline">
            {t.guide}
          </Link>
        </footer>
      </main>
    </div>
  );
}
