"use client";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { SIGNUP_DESIGNATIONS } from "@scl/shared";
import { PublicBrandBar, StatePanel } from "@/components/ui";
import { apiFetch } from "@/lib/api";

interface PublicSchool {
  id: string;
  code: string;
  name: string;
}

export default function SignupPage() {
  const schools = useQuery({
    queryKey: ["public-schools"],
    queryFn: () => apiFetch<PublicSchool[]>("/public/schools"),
  });
  const [schoolId, setSchoolId] = useState("");
  const [designation, setDesignation] =
    useState<(typeof SIGNUP_DESIGNATIONS)[number]>("parent");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/onboarding/signups", {
        method: "POST",
        body: JSON.stringify({
          schoolId,
          designation,
          fullName,
          email: email || undefined,
          password,
          admissionNo: admissionNo || undefined,
        }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit signup");
    }
  }

  return (
    <div className="min-h-screen bg-ground">
      <PublicBrandBar />
      <main className="mx-auto max-w-md px-4 py-10">
        <h1 className="mb-2 text-2xl font-semibold text-ink">
          Join your school
        </h1>
        <p className="mb-6 text-sm text-muted">
          Signing up submits a request. Your school approves your account before
          any data is visible.
        </p>
        {done ? (
          <StatePanel
            kind="empty"
            message="Request submitted. You can sign in once your school approves your account."
          />
        ) : (
          <form
            onSubmit={onSubmit}
            className="space-y-4 border border-line bg-surface p-5"
          >
            {error ? <StatePanel kind="error" message={error} /> : null}
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                School
              </span>
              <select
                required
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                className="touch-target w-full rounded border border-line bg-ground px-3 text-base text-ink"
              >
                <option value="">Select school…</option>
                {(schools.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                Designation
              </span>
              <select
                value={designation}
                onChange={(e) =>
                  setDesignation(
                    e.target.value as (typeof SIGNUP_DESIGNATIONS)[number],
                  )
                }
                className="touch-target w-full rounded border border-line bg-ground px-3 text-base text-ink"
              >
                {SIGNUP_DESIGNATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d.replace("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                Full name
              </span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="touch-target w-full rounded border border-line bg-ground px-3 text-base text-ink"
              />
            </label>
            {(designation === "parent" || designation === "student") && (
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
            )}
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                Email {designation === "student" ? "(optional)" : ""}
              </span>
              <input
                type="email"
                required={designation !== "student"}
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
              Submit signup request
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
