import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="mb-2 text-2xl font-semibold text-ink">Page not found</h1>
      <p className="mb-6 text-base text-muted">
        The school register page you requested does not exist or moved.
      </p>
      <Link
        href="/"
        className="touch-target inline-flex w-fit items-center rounded bg-primary px-5 text-base font-medium text-primary-ink"
      >
        Go to home
      </Link>
    </main>
  );
}
