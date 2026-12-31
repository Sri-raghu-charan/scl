"use client";

import { useQuery } from "@tanstack/react-query";
import { SchoolShell } from "@/components/school-shell";
import { RegisterRow, StatePanel } from "@/components/ui";
import { useAppUi } from "@/components/providers";
import { ApiError, apiFetch } from "@/lib/api";

interface ApprovalItem {
  id: string;
  designation: string;
  full_name: string;
  admission_no: string | null;
  status: string;
}

export default function ApprovalsPage() {
  const { t } = useAppUi();
  const query = useQuery({
    queryKey: ["approvals"],
    queryFn: () => apiFetch<ApprovalItem[]>("/approvals"),
  });

  return (
    <SchoolShell schoolName={t.brand}>
      <h1 className="mb-4 px-4 text-2xl font-semibold text-ink md:px-0">
        {t.approvals}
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
        <StatePanel kind="empty" message="No pending signup requests." />
      ) : (
        <section className="border-t border-line bg-surface">
          {(query.data ?? []).map((item) => (
            <RegisterRow
              key={item.id}
              title={item.full_name}
              meta={`${item.designation.replace("_", " ")}${item.admission_no ? ` · Adm ${item.admission_no}` : ""}`}
              right={item.status}
              accent="attention"
            />
          ))}
        </section>
      )}
    </SchoolShell>
  );
}
