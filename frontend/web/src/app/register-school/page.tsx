"use client";

import { useState, type FormEvent } from "react";
import { PublicBrandBar, StatePanel } from "@/components/ui";
import { apiFetch } from "@/lib/api";

export default function RegisterSchoolPage() {
  const [schoolName, setSchoolName] = useState("");
  const [address, setAddress] = useState("");
  const [managerName, setManagerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/onboarding/school-registrations", {
        method: "POST",
        body: JSON.stringify({
          schoolName,
          address,
          managerName,
          email,
          password,
        }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    }
  }

  return (
    <div className="min-h-screen bg-ground">
      <PublicBrandBar />
      <main className="mx-auto max-w-md px-4 py-10">
        <h1 className="mb-2 text-2xl font-semibold text-ink">
          Register a school
        </h1>
        <p className="mb-6 text-sm text-muted">
          Pending School Connect approval before staff, parents, and students
          can join.
        </p>
        {done ? (
          <StatePanel
            kind="empty"
            message="Registration received. Our team will review and approve your school."
          />
        ) : (
          <form
            onSubmit={onSubmit}
            className="space-y-4 border border-line bg-surface p-5"
          >
            {error ? <StatePanel kind="error" message={error} /> : null}
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                School name
              </span>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="touch-target w-full rounded border border-line bg-ground px-3 text-base text-ink"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                Address
              </span>
              <textarea
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows={3}
                className="w-full rounded border border-line bg-ground px-3 py-2 text-base text-ink"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                Chairman / manager name
              </span>
              <input
                type="text"
                required
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                className="touch-target w-full rounded border border-line bg-ground px-3 text-base text-ink"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                Manager email
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="touch-target w-full rounded border border-line bg-ground px-3 text-base text-ink"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                Password (10+ characters)
              </span>
              <input
                type="password"
                minLength={10}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="touch-target w-full rounded border border-line bg-ground px-3 text-base text-ink"
              />
            </label>
            <button
              type="submit"
              className="touch-target w-full rounded bg-primary px-4 py-3 text-base font-medium text-primary-ink"
            >
              Submit school registration
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
