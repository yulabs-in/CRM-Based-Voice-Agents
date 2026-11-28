import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { TableSkeleton } from "@/components/app/TableSkeleton";
import { isAdmin, useOrg } from "@/lib/org";
import { pageHead } from "@/lib/seo";
import { listCreditTransactions, type CreditTransaction } from "@/lib/billing.functions";
import { formatRupees } from "@/lib/pricing";
import { shortDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/_app/credit-usage")({
  head: () =>
    pageHead("Credit Usage", "Every credit top-up and per-call deduction, with running balance."),
  component: CreditUsagePage,
});

const PAGE_SIZE = 50;
const KINDS = [
  ["all", "All activity"],
  ["usage", "Call usage"],
  ["topup", "Top-ups"],
  ["plan", "Plan purchases"],
  ["bonus", "Bonuses"],
  ["refund", "Refunds"],
  ["adjustment", "Adjustments"],
] as const;

function csvEscape(value: unknown): string {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function CreditUsagePage() {
  const { org, role } = useOrg();
  const listFn = useServerFn(listCreditTransactions);
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("all");
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: ["credit-transactions", org.id, kind, page],
    queryFn: () =>
      listFn({
        data: { organizationId: org.id, kind, limit: PAGE_SIZE, offset: page * PAGE_SIZE },
      }),
    enabled: isAdmin(role),
  });

  if (!isAdmin(role))
    return (
      <p className="text-sm text-muted-foreground">Only owners and admins can see credit usage.</p>
    );

  const rows = query.data?.rows ?? [];
  const total = query.data?.total ?? 0;

  function exportCsv() {
    const header = "Date,Type,Description,Amount (Rs),Balance after (Rs),Call ID\n";
    const body = rows
      .map((row: CreditTransaction) =>
        [
          new Date(row.created_at).toISOString(),
          row.kind,
          row.description,
          row.amount_paise / 100,
          row.balance_after_paise / 100,
          row.call_id ?? "",
        ]
          .map(csvEscape)
          .join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob(["﻿" + header + body], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `credit-usage-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Credit Usage"
        description="Every top-up and per-call deduction, with the running balance."
      >
        <Button variant="outline" asChild>
          <Link to="/billing">
            <Wallet /> Credits & billing
          </Link>
        </Button>
        <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
          <Download /> Export page CSV
        </Button>
      </PageHeader>
      <Select
        value={kind}
        onValueChange={(value) => {
          setKind(value as typeof kind);
          setPage(0);
        }}
      >
        <SelectTrigger className="w-52" aria-label="Activity type">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {KINDS.map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {query.isLoading ? (
        <TableSkeleton />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !rows.length ? (
        <EmptyState
          icon={Wallet}
          title="No credit activity yet"
          description="Top-ups and call charges will appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="whitespace-nowrap">{shortDate(row.created_at)}</TableCell>
                  <TableCell>
                    <Badge
                      variant={row.amount_paise < 0 ? "outline" : "secondary"}
                      className="capitalize"
                    >
                      {row.kind}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-xs truncate" title={row.description ?? ""}>
                    {row.description}
                  </TableCell>
                  <TableCell
                    className={`text-right font-medium tabular-nums ${row.amount_paise < 0 ? "text-destructive" : "text-emerald-600"}`}
                  >
                    {row.amount_paise < 0 ? "-" : "+"}
                    {formatRupees(Math.abs(row.amount_paise))}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatRupees(row.balance_after_paise)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {page * PAGE_SIZE + 1}–{Math.min(total, (page + 1) * PAGE_SIZE)} of {total}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={(page + 1) * PAGE_SIZE >= total}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
