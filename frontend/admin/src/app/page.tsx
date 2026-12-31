export default function AdminHomePage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-8 border-b border-line pb-4">
        <p className="text-xs font-medium uppercase tracking-wide text-primary">
          School Connect · Platform Operations
        </p>
        <h1 className="text-2xl font-semibold text-ink">
          Platform Admin Console
        </h1>
        <p className="text-sm text-muted">
          Aggregate school counts, approvals, app feedback, audit logs, and
          system health only. Student names, marks, fees, and private messages
          are strictly inaccessible to this role.
        </p>
      </header>

      <section className="grid gap-px border border-line bg-line sm:grid-cols-2">
        {[
          {
            title: "Schools & Approvals",
            desc: "Review pending registrations, activate or suspend schools",
          },
          {
            title: "Usage Aggregates",
            desc: "Active student counts, 30-day active users, storage usage",
          },
          {
            title: "App Feedback",
            desc: "Respond to feedback submitted by school management",
          },
          {
            title: "Audit & System Health",
            desc: "Platform security events, Redis & BullMQ queue status",
          },
        ].map((card) => (
          <div key={card.title} className="bg-surface p-5">
            <h2 className="text-base font-semibold text-ink">{card.title}</h2>
            <p className="mt-1 text-sm text-muted">{card.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
