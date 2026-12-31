"use client";

import { useQuery } from "@tanstack/react-query";
import { SchoolShell } from "@/components/school-shell";
import { RegisterRow, StatePanel } from "@/components/ui";
import { useAppUi } from "@/components/providers";
import { ApiError, apiFetch } from "@/lib/api";

interface HomeworkItem {
  id: string;
  subject_name: string;
  title: string;
  due_date: string;
  status: string;
  attachment_count: number;
  view_count: number;
}

export default function HomeworkPage() {
  const { t } = useAppUi();
  const query = useQuery({
    queryKey: ["homework"],
    queryFn: () => apiFetch<HomeworkItem[]>("/homework"),
  });

  return (
    <SchoolShell schoolName={t.brand}>
      <h1 className="mb-4 px-4 text-2xl font-semibold text-ink md:px-0">
        {t.homework}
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
        <StatePanel kind="empty" message="No homework assigned yet." />
      ) : (
        <section className="border-t border-line bg-surface">
          {(query.data ?? []).map((item) => (
            <RegisterRow
              key={item.id}
              title={item.title}
              meta={`${item.subject_name} · Due ${item.due_date} · ${item.attachment_count} files · ${item.view_count} viewed`}
              right={item.status}
              accent="primary"
            />
          ))}
        </section>
      )}
    </SchoolShell>
  );
}
