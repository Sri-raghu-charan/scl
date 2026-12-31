"use client";

import { useQuery } from "@tanstack/react-query";
import { SchoolShell } from "@/components/school-shell";
import { RegisterRow, StatePanel } from "@/components/ui";
import { useAppUi } from "@/components/providers";
import { ApiError, apiFetch } from "@/lib/api";

interface FeeSummaryRow {
  entry_type: string;
  total: string;
}

export default function FeesPage() {
  const { t } = useAppUi();
  const query = useQuery({
    queryKey: ["fees-summary"],
    queryFn: () => apiFetch<FeeSummaryRow[]>("/fees/summary"),
  });

  return (
    <SchoolShell schoolName={t.brand}>
      <div className="mb-4 px-4 md:px-0">
        <h1 className="text-2xl font-semibold text-ink">{t.fees}</h1>
        <p className="text-sm text-muted">{t.feesNote}</p>
      </div>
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
        <StatePanel kind="empty" message="No fee entries recorded yet." />
      ) : (
        <section className="border-t border-line bg-surface">
          {(query.data ?? []).map((row) => (
            <RegisterRow
              key={row.entry_type}
              title={row.entry_type.toUpperCase()}
              meta="Calculated ledger total (INR)"
              right={`₹${row.total}`}
              accent={row.entry_type === "due" ? "attention" : "primary"}
            />
          ))}
        </section>
      )}
    </SchoolShell>
  );
}
