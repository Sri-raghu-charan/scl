"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ROLE_LABELS, type Role } from "@scl/shared";
import { SchoolShell } from "@/components/school-shell";
import { RegisterRow, StatePanel } from "@/components/ui";
import { useAppUi } from "@/components/providers";
import { ApiError, apiFetch } from "@/lib/api";

interface MeHomeResponse {
  school: {
    name: string;
    code: string;
    accentLightAa: string;
    accentDarkAa: string;
  };
  role: Role;
  counts: {
    students: string;
    pending_approvals: string;
    open_threads: string;
    unread_notifications: string;
    upcoming_homework: string;
  };
}

export default function HomePage() {
  const { t, locale } = useAppUi();
  const query = useQuery({
    queryKey: ["me-home"],
    queryFn: () => apiFetch<MeHomeResponse>("/me/home"),
  });

  if (query.isLoading) {
    return (
      <SchoolShell schoolName={t.brand}>
        <StatePanel kind="loading" />
      </SchoolShell>
    );
  }

  if (query.isError) {
    const status = query.error instanceof ApiError ? query.error.status : 500;
    return (
      <SchoolShell schoolName={t.brand}>
        <StatePanel
          kind={status === 401 || status === 403 ? "forbidden" : "error"}
          message={query.error instanceof Error ? query.error.message : t.error}
          onRetry={() => query.refetch()}
        />
      </SchoolShell>
    );
  }

  const data = query.data!;
  const roleLabel = ROLE_LABELS[data.role]?.[locale] ?? data.role;

  return (
    <SchoolShell schoolName={data.school.name} roleLabel={roleLabel}>
      <section className="mb-4 px-4 md:px-0">
        <h1 className="text-2xl font-semibold text-ink">{t.today}</h1>
        <p className="text-sm text-muted">
          {roleLabel} · {data.school.code}
        </p>
      </section>

      <section className="border-t border-line bg-surface">
        <Link href="/homework">
          <RegisterRow
            title={t.homework}
            meta="Due today or upcoming"
            right={data.counts.upcoming_homework}
            accent={
              Number(data.counts.upcoming_homework) > 0 ? "primary" : "default"
            }
          />
        </Link>
        <Link href="/messages">
          <RegisterRow
            title={t.messages}
            meta="Open parent-school conversations"
            right={data.counts.open_threads}
            accent={
              Number(data.counts.open_threads) > 0 ? "attention" : "default"
            }
          />
        </Link>
        {(data.role === "school_owner" ||
          data.role === "principal" ||
          data.role === "office_admin" ||
          data.role === "teacher") && (
          <Link href="/approvals">
            <RegisterRow
              title={t.approvals}
              meta="Pending signup requests awaiting review"
              right={data.counts.pending_approvals}
              accent={
                Number(data.counts.pending_approvals) > 0 ? "danger" : "default"
              }
            />
          </Link>
        )}
        <RegisterRow
          title="Unread notifications"
          meta="Announcements, replies, and receipts"
          right={data.counts.unread_notifications}
          accent={
            Number(data.counts.unread_notifications) > 0
              ? "attention"
              : "default"
          }
        />
        {(data.role === "school_owner" || data.role === "principal") && (
          <RegisterRow
            title="Active students"
            meta="Current enrolled student count"
            right={data.counts.students}
            accent="primary"
          />
        )}
        {data.role === "parent" && (
          <Link href="/fees">
            <RegisterRow
              title={t.fees}
              meta={t.feesNote}
              right="View"
              accent="primary"
            />
          </Link>
        )}
      </section>
    </SchoolShell>
  );
}
