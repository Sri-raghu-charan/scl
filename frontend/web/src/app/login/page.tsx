"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PublicBrandBar, StatePanel } from "@/components/ui";
import { apiFetch } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"email" | "student">("email");
  const [email, setEmail] = useState("");
  const [schoolCode, setSchoolCode] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res =
        mode === "email"
          ? await apiFetch<{
              mfaRequired?: boolean;
              mustChangePassword?: boolean;
            }>("/auth/login", {
              method: "POST",
              body: JSON.stringify({ email, password }),
            })
          : await apiFetch<{ mustChangePassword?: boolean }>(
              "/auth/student-login",
              {
                method: "POST",
                body: JSON.stringify({ schoolCode, admissionNo, password }),
              },
            );
      if ("mfaRequired" in res && res.mfaRequired) {
        router.push("/mfa");
      } else {
        router.push("/home");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-ground">
      <PublicBrandBar />
      <main className="mx-auto max-w-md px-4 py-10">
        <h1 className="mb-6 text-2xl font-semibold text-ink">Sign in</h1>
        <div className="mb-6 grid grid-cols-2 border border-line bg-surface">
          <button
            type="button"
            onClick={() => setMode("email")}
            className={`touch-target text-sm font-medium ${mode === "email" ? "bg-primary text-primary-ink" : "text-ink"}`}
          >
            Email &amp; password
          </button>
          <button
            type="button"
            onClick={() => setMode("student")}
            className={`touch-target text-sm font-medium ${mode === "student" ? "bg-primary text-primary-ink" : "text-ink"}`}
          >
            Student admission no.
          </button>
        </div>

        <form
          onSubmit={onSubmit}
          className="space-y-4 border border-line bg-surface p-5"
        >
          {error ? <StatePanel kind="error" message={error} /> : null}
          {mode === "email" ? (
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                Email
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="touch-target w-full rounded border border-line bg-ground px-3 text-base text-ink"
              />
            </label>
          ) : (
            <>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-ink">
                  School code
                </span>
                <input
                  type="text"
                  required
                  value={schoolCode}
                  onChange={(e) => setSchoolCode(e.target.value)}
                  className="touch-target w-full rounded border border-line bg-ground px-3 text-base text-ink"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-ink">
                  Admission number
                </span>
                <input
                  type="text"
                  required
                  value={admissionNo}
                  onChange={(e) => setAdmissionNo(e.target.value)}
                  className="touch-target w-full rounded border border-line bg-ground px-3 text-base text-ink"
                />
              </label>
            </>
          )}
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink">
              Password
            </span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="touch-target w-full rounded border border-line bg-ground px-3 text-base text-ink"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="touch-target w-full rounded bg-primary px-4 py-3 text-base font-medium text-primary-ink disabled:opacity-60"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-4 text-sm text-muted">
          New to School Connect?{" "}
          <Link href="/signup" className="text-primary underline">
            Sign up
          </Link>{" "}
          or{" "}
          <Link href="/register-school" className="text-primary underline">
            register a school
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
