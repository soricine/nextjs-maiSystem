
"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Button,
  Card,
  Input,
  Spinner,
} from "@heroui/react";

import { apiFetch } from "@/lib/api/client";

type AuditLog = {
  id: string;
  actorId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  description: string;
  targetType: string | null;
  targetId: string | null;
  targetName: string | null;
  details: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
};

type AuditLogsResponse = {
  logs: AuditLog[];
  total: number;
};

const PAGE_SIZE = 20;

async function fetchAuditLogs(): Promise<AuditLogsResponse> {
  return apiFetch<AuditLogsResponse>("/api/admin/audit-logs", {
    auth: true,
  });
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

function formatAction(action: string) {
  return action.replaceAll("_", " ");
}

function getActionColor(action: string) {
  if (action.includes("FAILED") || action.includes("DELETED")) {
    return "danger";
  }

  if (
    action.includes("CREATED") ||
    action.includes("SUCCESS") ||
    action.includes("UPLOADED")
  ) {
    return "success";
  }

  if (action.includes("BLOCKED") || action.includes("DEMOTED")) {
    return "warning";
  }

  return "default";
}

function parseDetails(details: string | null) {
  if (!details) return null;

  try {
    return JSON.parse(details);
  } catch {
    return details;
  }
}

export default function AuditLogsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [page, setPage] = useState(1);
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  const logsQuery = useQuery({
    queryKey: ["admin", "audit-logs"],
    queryFn: fetchAuditLogs,
    staleTime: 30_000,
  });

  const logs = logsQuery.data?.logs ?? [];

  const filteredLogs = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return logs.filter((log) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          log.actorName,
          log.actorEmail,
          log.actorRole,
          log.action,
          log.description,
          log.targetName,
          log.targetType,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(normalizedSearch),
          );

      const matchesCategory =
        category === "ALL" ||
        (category === "LOGIN" && log.action.startsWith("LOGIN")) ||
        (category === "CUSTOMER" &&
          (log.action.includes("CUSTOMER") ||
            log.targetType === "CUSTOMER")) ||
        (category === "STAFF" &&
          (log.action.includes("STAFF") ||
            log.action.includes("ROLE"))) ||
        (category === "MAIL" &&
          (log.action.includes("MAIL") ||
            log.action.includes("LETTER"))) ||
        (category === "ACCOUNT" &&
          (log.action.includes("BLOCK") ||
            log.action.includes("PROFILE") ||
            log.action.includes("ACCOUNT")));

      return matchesSearch && matchesCategory;
    });
  }, [logs, search, category]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredLogs.length / PAGE_SIZE),
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleCategory = (value: string) => {
    setCategory(value);
    setPage(1);
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold">Audit Logs</h1>
        <p className="mt-1 text-sm text-default-500">
          Track member activity, account changes, logins, and mail uploads.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          
            <p className="text-sm text-default-500">Total events loaded</p>
            <p className="text-2xl font-bold">
              {logsQuery.data?.total ?? 0}
            </p>
          
        </Card>

        <Card>
          
            <p className="text-sm text-default-500">Login events</p>
            <p className="text-2xl font-bold">
              {logs.filter((log) => log.action.startsWith("LOGIN")).length}
            </p>
          
        </Card>

        <Card>
          
            <p className="text-sm text-default-500">Failed logins</p>
            <p className="text-2xl font-bold">
              {
                logs.filter((log) =>
                  log.action.includes("LOGIN_FAILED"),
                ).length
              }
            </p>
          
        </Card>
      </div>

      <Card>
        
          <div className="flex flex-col gap-3 md:flex-row">
            <Input
              aria-label="Search audit logs"
              placeholder="Name, email, action, or description..."
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
              className="flex-1"
            />

            
          </div>

          {logsQuery.isLoading && (
            <div className="flex justify-center p-10">
              <Spinner aria-label="Loading audit logs..." />
            </div>
          )}

          {logsQuery.isError && (
            <div className="space-y-3 rounded-lg bg-danger-50 p-4 text-danger">
              <p>Unable to load audit logs.</p>
              <Button
                size="sm"
                variant="ghost"
                className="text-danger"
                onPress={() => logsQuery.refetch()}
              >
                Try again
              </Button>
            </div>
          )}

          {!logsQuery.isLoading &&
            !logsQuery.isError &&
            paginatedLogs.length === 0 && (
              <div className="py-10 text-center text-default-500">
                No audit events found.
              </div>
            )}

          {paginatedLogs.map((log) => {
            const details = parseDetails(log.details);
            const isExpanded = expandedLog === log.id;
            const actionColor = getActionColor(log.action);

            return (
              <div
                key={log.id}
                className="rounded-lg border border-default-200 p-4"
              >
                <div className="flex flex-col justify-between gap-3 md:flex-row">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-default-100 px-2 py-1 text-xs font-semibold">
                        {formatAction(log.action)}
                      </span>

                      <span
                        className={
                          actionColor === "danger"
                            ? "text-xs font-medium text-danger"
                            : actionColor === "success"
                              ? "text-xs font-medium text-success"
                              : actionColor === "warning"
                                ? "text-xs font-medium text-warning"
                                : "text-xs text-default-500"
                        }
                      >
                        {log.actorRole ?? "SYSTEM"}
                      </span>
                    </div>

                    <p className="font-medium">{log.description}</p>

                    <p className="text-sm text-default-500">
                      By: {log.actorName ?? "System"}
                      {log.actorEmail ? ` (${log.actorEmail})` : ""}
                    </p>

                    {log.targetName && (
                      <p className="text-sm text-default-500">
                        Target: {log.targetName}
                        {log.targetType ? ` · ${log.targetType}` : ""}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 text-sm text-default-500 md:text-right">
                    <p>{formatDate(log.createdAt)}</p>
                    <p>{formatTime(log.createdAt)}</p>
                  </div>
                </div>

                <div className="mt-3 flex justify-end">
                  <Button
                    size="sm"
                    variant="ghost"
                    onPress={() =>
                      setExpandedLog(isExpanded ? null : log.id)
                    }
                  >
                    {isExpanded ? "Hide details" : "View details"}
                  </Button>
                </div>

                {isExpanded && (
                  <div className="mt-3 space-y-2 rounded-md bg-default-50 p-3 text-sm">
                    <p>
                      <strong>Event ID:</strong> {log.id}
                    </p>
                    <p>
                      <strong>Actor ID:</strong> {log.actorId ?? "N/A"}
                    </p>
                    <p>
                      <strong>Target ID:</strong> {log.targetId ?? "N/A"}
                    </p>
                    <p>
                      <strong>IP address:</strong> {log.ipAddress ?? "N/A"}
                    </p>
                    <p className="break-all">
                      <strong>User agent:</strong>{" "}
                      {log.userAgent ?? "N/A"}
                    </p>

                    {details && (
                      <div>
                        <strong>Additional information:</strong>
                        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-default-100 p-3 text-xs">
                          {typeof details === "string"
                            ? details
                            : JSON.stringify(details, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {!logsQuery.isLoading && !logsQuery.isError && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-default-200 pt-4 sm:flex-row">
              <p className="text-sm text-default-500">
                Showing {filteredLogs.length === 0
                  ? 0
                  : (currentPage - 1) * PAGE_SIZE + 1}
                {" - "}
                {Math.min(currentPage * PAGE_SIZE, filteredLogs.length)}
                {" of "}
                {filteredLogs.length} events
              </p>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  isDisabled={currentPage <= 1}
                  onPress={() => setPage((value) => value - 1)}
                >
                  Previous
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  isDisabled={currentPage >= totalPages}
                  onPress={() => setPage((value) => value + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        
      </Card>
    </div>
  );
}
