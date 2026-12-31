"use client";

import { useQuery } from "@tanstack/react-query";
import { SchoolShell } from "@/components/school-shell";
import { RegisterRow, StatePanel } from "@/components/ui";
import { useAppUi } from "@/components/providers";
import { ApiError, apiFetch } from "@/lib/api";

interface ThreadItem {
  id: string;
  category: string;
  target_type: string;
  subject: string;
  status: string;
}

export default function MessagesPage() {
  const { t } = useAppUi();
  const query = useQuery({
    queryKey: ["threads"],
    queryFn: () => apiFetch<ThreadItem[]>("/threads"),
  });

  return (
    <SchoolShell schoolName={t.brand}>
      <h1 className="mb-4 px-4 text-2xl font-semibold text-ink md:px-0">
        {t.messages}
      </h1>
      {query.isLoading ? (
        <StatePanel kind="loading" />
      ) : query.isError ? (
        <StatePanel
          kind={
            query.error instanceof ApiError && query.error.status === 403
              ? "forbidden"
              : "error"
          }
          onRetry={() => query.refetch()}
        />
      ) : (query.data ?? []).length === 0 ? (
        <StatePanel kind="empty" message="No messages yet." />
      ) : (
        <section className="border-t border-line bg-surface">
          {(query.data ?? []).map((item) => (
            <RegisterRow
              key={item.id}
              title={item.subject}
              meta={`${item.category} · ${item.target_type.replace("_", " ")}`}
              right={item.status.replace("_", " ")}
              accent={item.status === "open" ? "attention" : "primary"}
            />
          ))}
        </section>
      )}
    </SchoolShell>
  );
}
