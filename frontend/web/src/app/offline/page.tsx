export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <h1 className="mb-2 text-2xl font-semibold text-ink">You are offline</h1>
      <p className="text-base text-muted">
        School Connect never caches private student records on shared devices.
        Reconnect to the internet to continue.
      </p>
    </main>
  );
}
