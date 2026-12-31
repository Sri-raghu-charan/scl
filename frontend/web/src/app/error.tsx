"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <p className="text-sm font-medium text-danger">500</p>
      <h1 className="mb-2 text-2xl font-semibold text-ink">
        Something went wrong
      </h1>
      <p className="mb-6 text-base text-muted">
        An unexpected error occurred while loading this page. Your school
        records are safe.
      </p>
      <button
        type="button"
        onClick={reset}
        className="touch-target w-fit rounded bg-primary px-5 text-base font-medium text-primary-ink"
      >
        Try again
      </button>
    </main>
  );
}
