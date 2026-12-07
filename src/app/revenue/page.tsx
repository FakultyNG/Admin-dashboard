"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  revenueFilterQuery,
  useGetRevenueContentDetailQuery,
  useGetRevenueOverviewQuery,
  useGetRevenueSettingsQuery,
  useReconcileRevenuePricingMutation,
  useUpdateRevenueSettingsMutation,
} from "@/api/revenue";
import { MAIN_API_BASE_URL } from "@/config/api";
import {
  RevenueFilters,
  RevenueMoneyTotals,
  RevenueOverviewResponse,
  RevenuePricingEvidence,
  RevenueSettings,
  RevenueTitleRow,
  RevenueTransaction,
} from "@/types/api/revenue.types";

const number = new Intl.NumberFormat("en-NG");
const currencyFormatters = new Map<string, Intl.NumberFormat>();

const money = (currency: string, value: number) => {
  try {
    let formatter = currencyFormatters.get(currency);
    if (!formatter) {
      formatter = new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      currencyFormatters.set(currency, formatter);
    }
    return formatter.format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
};

const initialFilters: RevenueFilters = {
  days: 30,
  provider: "all",
  contentType: "all",
  status: "all",
  environment: "production",
  classification: "sales",
};

const emptySettings: RevenueSettings = {
  taxPercent: 0,
  appleStoreFeePercent: 30,
  googleStoreFeePercent: 15,
  reeplayPercent: 100,
  contentOwnerPercent: 0,
  distributorPercent: 0,
};

const evidenceCopy: Record<
  RevenuePricingEvidence,
  { label: string; className: string }
> = {
  "store-confirmed": {
    label: "Store confirmed",
    className: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  },
  "regional-estimate": {
    label: "Regional estimate",
    className: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  },
  reference: {
    label: "Reference price",
    className: "border-slate-400/20 bg-slate-400/10 text-slate-300",
  },
};

function EvidenceBadge({ evidence }: { evidence: RevenuePricingEvidence }) {
  const copy = evidenceCopy[evidence];
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-1 text-[10px] font-medium ${copy.className}`}
    >
      {copy.label}
    </span>
  );
}

function Metric({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/10 bg-[#11151d] p-3">
      <p className="truncate text-[10px] uppercase tracking-[0.11em] text-slate-500">{label}</p>
      <p className="mt-1.5 truncate text-lg font-semibold text-white">{value}</p>
      {note ? <p className="mt-1 text-[11px] text-slate-500">{note}</p> : null}
    </div>
  );
}

function CurrencySummary({ total, evidence }: { total: RevenueMoneyTotals; evidence: RevenuePricingEvidence }) {
  const allocations = [
    ["Tax estimate", total.taxAmount],
    ["Store fee", total.storeFeeAmount],
    ["Reeplay", total.reeplayAmount],
    ["Content owner", total.contentOwnerAmount],
    ["Distributor", total.distributorAmount],
    ["Distributable", total.distributableAmount],
  ] as const;
  return (
    <article className="min-w-0 rounded-xl border border-white/10 bg-[#11151d] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Recorded gross</p>
          <p className="mt-1 truncate text-xl font-semibold text-white">{money(total.currency, total.grossAmount)}</p>
        </div>
        <EvidenceBadge evidence={evidence} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs md:grid-cols-3">
        {allocations.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="truncate text-slate-500">{label}</dt>
            <dd className="mt-0.5 truncate text-slate-200">{money(total.currency, value)}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

function SettlementSummary({
  total,
}: {
  total: {
    currency: string;
    customerGrossAmount: number;
    storeFeeAmount: number;
    taxAmount: number;
    netProceedsAmount: number;
  };
}) {
  return (
    <article className="min-w-0 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-4">
      <p className="text-[10px] uppercase tracking-[0.12em] text-emerald-300">
        Provider-settled proceeds
      </p>
      <p className="mt-1 truncate text-xl font-semibold text-white">
        {money(total.currency, total.netProceedsAmount)}
      </p>
      <dl className="mt-4 grid grid-cols-3 gap-3 text-xs">
        <div className="min-w-0">
          <dt className="truncate text-slate-500">Customer gross</dt>
          <dd className="mt-0.5 truncate text-slate-200">
            {money(total.currency, total.customerGrossAmount)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="truncate text-slate-500">Store fee</dt>
          <dd className="mt-0.5 truncate text-slate-200">
            {money(total.currency, total.storeFeeAmount)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="truncate text-slate-500">Tax</dt>
          <dd className="mt-0.5 truncate text-slate-200">
            {money(total.currency, total.taxAmount)}
          </dd>
        </div>
      </dl>
    </article>
  );
}

function StatementSummary({
  total,
}: {
  total: {
    currency: string;
    grossCredits: number;
    storeFees: number;
    taxes: number;
    adjustments: number;
    netAmount: number;
  };
}) {
  return (
    <article className="rounded-xl border border-sky-400/20 bg-sky-400/[0.04] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.12em] text-sky-300">
            Statement net
          </p>
          <p className="mt-1 text-xl font-semibold text-white">
            {money(total.currency, total.netAmount)}
          </p>
        </div>
        <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-1 text-[10px] text-amber-200">
          Test data
        </span>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        <div><dt className="text-slate-500">Gross credits</dt><dd className="mt-0.5 text-slate-200">{money(total.currency, total.grossCredits)}</dd></div>
        <div><dt className="text-slate-500">Store fees</dt><dd className="mt-0.5 text-slate-200">{money(total.currency, total.storeFees)}</dd></div>
        <div><dt className="text-slate-500">Tax</dt><dd className="mt-0.5 text-slate-200">{money(total.currency, total.taxes)}</dd></div>
        <div><dt className="text-slate-500">Adjustments</dt><dd className="mt-0.5 text-slate-200">{money(total.currency, total.adjustments)}</dd></div>
      </dl>
    </article>
  );
}

function StatementLedger({
  entries,
}: {
  entries: NonNullable<RevenueOverviewResponse["data"]>["statementEntries"];
}) {
  if (!entries.length) return null;
  const labels = {
    "gross-credit": "Gross credit",
    "store-fee": "Store fee",
    tax: "Tax",
    adjustment: "Adjustment",
  } as const;

  return (
    <section className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#0f131a]">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Provider statement ledger</h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Exact credits and debits from provider documents. These rows do not increase purchase counts.
          </p>
        </div>
        <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-1 text-[10px] text-amber-200">
          Test payments
        </span>
      </div>
      <div className="divide-y divide-white/[0.07] md:hidden">
        {entries.map((entry) => (
          <article key={entry.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
            <div className="min-w-0">
              <p className="truncate font-medium text-white">{labels[entry.entryType]}</p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {new Date(entry.transactionDate).toLocaleDateString()} · Movie · Google Play
              </p>
            </div>
            <p className={`whitespace-nowrap font-semibold ${entry.amount < 0 ? "text-rose-300" : "text-emerald-300"}`}>
              {money(entry.currency, entry.amount)}
            </p>
          </article>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="bg-white/[0.025] text-[10px] uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-2.5">Date</th><th>Description</th><th>Scope</th><th>Entry</th><th>Environment</th><th className="pr-4 text-right">Amount</th></tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id} className="border-t border-white/[0.07] text-slate-300">
                <td className="whitespace-nowrap px-4 py-3">{new Date(entry.transactionDate).toLocaleDateString()}</td>
                <td>{entry.description}</td>
                <td className="capitalize">{entry.contentScope}</td>
                <td>{labels[entry.entryType]}</td>
                <td><span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-2 py-1 text-[10px] text-amber-200">Test</span></td>
                <td className={`whitespace-nowrap pr-4 text-right font-semibold ${entry.amount < 0 ? "text-rose-300" : "text-emerald-300"}`}>{money(entry.currency, entry.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SettingsPanel({
  settings,
  saving,
  reconciling,
  onSave,
  onReconcile,
}: {
  settings: RevenueSettings;
  saving: boolean;
  reconciling: boolean;
  onSave: (settings: RevenueSettings) => Promise<void>;
  onReconcile: () => Promise<void>;
}) {
  const [form, setForm] = useState(settings);
  useEffect(() => setForm(settings), [settings]);
  const allocationTotal = form.reeplayPercent + form.contentOwnerPercent + form.distributorPercent;
  const fields: Array<{ key: keyof RevenueSettings; label: string }> = [
    { key: "taxPercent", label: "Tax estimate" },
    { key: "appleStoreFeePercent", label: "Apple fee" },
    { key: "googleStoreFeePercent", label: "Google fee" },
    { key: "reeplayPercent", label: "Reeplay share" },
    { key: "contentOwnerPercent", label: "Owner share" },
    { key: "distributorPercent", label: "Distributor share" },
  ];

  return (
    <details className="rounded-xl border border-white/10 bg-[#11151d] p-4">
      <summary className="cursor-pointer list-none text-sm font-semibold text-white">
        Reconciliation assumptions
        <span className="ml-2 text-[11px] font-normal text-slate-500">Future purchase snapshots</span>
      </summary>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {fields.map(({ key, label }) => (
          <label key={key} className="min-w-0 text-xs text-slate-300">
            {label}
            <span className="mt-1.5 flex rounded-lg border border-white/10 bg-black/30 px-2 focus-within:border-red-500/60">
              <input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={Number(form[key] ?? 0)}
                onChange={(event) => setForm((current) => ({ ...current, [key]: Number(event.target.value) }))}
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white outline-none"
              />
              <span className="py-2 text-slate-500">%</span>
            </span>
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
        <p className={`text-xs ${Math.abs(allocationTotal - 100) < 0.001 ? "text-emerald-300" : "text-amber-300"}`}>
          Stakeholder allocation: {allocationTotal}% (must equal 100%)
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={reconciling} onClick={() => void onReconcile()} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 disabled:opacity-40">
            {reconciling ? "Refreshing…" : "Refresh storefront prices"}
          </button>
          <button type="button" disabled={saving || Math.abs(allocationTotal - 100) >= 0.001} onClick={() => void onSave(form)} className="rounded-lg bg-red_500 px-3 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-40">
            {saving ? "Saving…" : "Save assumptions"}
          </button>
        </div>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-slate-500">
        Store fees and tax remain reconciliation assumptions. Refreshing prices upgrades unresolved records without converting USD using live exchange rates.
      </p>
    </details>
  );
}

function MoneyCell({ row }: { row: RevenueTitleRow }) {
  if (!row.totalsByCurrency.length) return <span className="text-slate-600">—</span>;
  return (
    <div className="space-y-0.5">
      {row.totalsByCurrency.map((total) => <p key={total.currency} className="whitespace-nowrap text-xs text-slate-200">{money(total.currency, total.grossAmount)}</p>)}
    </div>
  );
}

function TransactionCard({ transaction }: { transaction: RevenueTransaction }) {
  return (
    <article className="rounded-xl border border-white/10 bg-white/[0.025] p-3 text-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className="truncate font-medium text-white">{transaction.user?.name || "Unknown user"}</p><p className="truncate text-slate-500">{transaction.user?.email}</p></div>
        <EvidenceBadge evidence={transaction.pricingEvidence} />
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-slate-400">
        <div><dt>Gross</dt><dd className="text-slate-200">{money(transaction.currency, transaction.accounting.grossAmount)}</dd></div>
        <div><dt>Net estimate</dt><dd className="text-slate-200">{money(transaction.currency, transaction.accounting.distributableAmount)}</dd></div>
        <div><dt>Store</dt><dd className="capitalize text-slate-200">{transaction.provider} {transaction.storefront ? `· ${transaction.storefront}` : ""}</dd><dd className="mt-0.5 text-[10px] text-slate-500">{transaction.isTestTransaction ? "Test" : "Production"} · {transaction.classification === "duplicate-active-entitlement" ? "Duplicate review" : "Sale"}</dd></div>
        <div><dt>Date</dt><dd className="text-slate-200">{new Date(transaction.purchasedAt).toLocaleDateString()}</dd></div>
      </dl>
      <p className="mt-3 break-all border-t border-white/10 pt-2 text-[10px] text-slate-500">{transaction.storeOrderId ?? transaction.transactionId}</p>
    </article>
  );
}

function DetailDrawer({ videoId, filters, onClose }: { videoId: string; filters: RevenueFilters; onClose: () => void }) {
  const { data, isLoading, isError } = useGetRevenueContentDetailQuery({ videoId, filters });
  const detail = data?.data;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/70 sm:items-stretch sm:justify-end" role="dialog" aria-modal="true" aria-labelledby="purchase-detail-title">
      <button type="button" className="hidden flex-1 cursor-default sm:block" onClick={onClose} aria-label="Close purchase details" />
      <section className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-white/10 bg-[#0b0e13] p-4 shadow-2xl sm:h-full sm:max-h-none sm:max-w-2xl sm:rounded-none sm:border-y-0 sm:border-r-0 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><p className="text-[10px] uppercase tracking-[0.12em] text-red-400">Purchase history</p><h2 id="purchase-detail-title" className="mt-1 truncate text-lg font-semibold text-white">{detail?.content.title ?? "Loading title…"}</h2></div>
          <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Close</button>
        </div>
        {isLoading ? <p className="mt-6 text-xs text-slate-500">Loading transactions…</p> : null}
        {isError ? <p className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">Purchase details could not be loaded.</p> : null}
        {detail ? (
          <>
            {detail.seasons.length ? <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">{detail.seasons.map((season) => <Metric key={String(season.seasonNumber)} label={season.seasonNumber ? `Season ${season.seasonNumber}` : "Title"} value={`${season.purchases} purchases`} note={`${season.refunds} revoked/refunded`} />)}</div> : null}
            <div className="mt-5 grid gap-2 md:hidden">{detail.transactions.map((transaction) => <TransactionCard key={transaction.id} transaction={transaction} />)}</div>
            <div className="mt-5 hidden overflow-x-auto rounded-xl border border-white/10 md:block">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="bg-white/[0.035] text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2.5">Date</th><th>Customer</th><th>Store</th><th>Evidence</th><th>Gross</th><th>Net estimate</th><th>Reference</th></tr></thead>
                <tbody>{detail.transactions.map((transaction) => <tr key={transaction.id} className="border-t border-white/[0.07] text-slate-300"><td className="whitespace-nowrap px-3 py-3">{new Date(transaction.purchasedAt).toLocaleDateString()}</td><td className="max-w-[140px] pr-3"><p className="truncate text-white">{transaction.user?.name || "Unknown"}</p><p className="truncate text-[10px] text-slate-500">{transaction.user?.email}</p></td><td className="capitalize">{transaction.provider}<p className="text-[10px] uppercase text-slate-500">{transaction.storefront}</p><p className="text-[10px] text-slate-500">{transaction.isTestTransaction ? "Test" : "Production"} · {transaction.classification === "duplicate-active-entitlement" ? "Duplicate review" : "Sale"}</p></td><td><EvidenceBadge evidence={transaction.pricingEvidence} /></td><td>{money(transaction.currency, transaction.accounting.grossAmount)}</td><td>{money(transaction.currency, transaction.accounting.distributableAmount)}</td><td className="max-w-[120px] truncate pr-3 text-[10px] text-slate-500" title={transaction.storeOrderId ?? transaction.transactionId}>{transaction.storeOrderId ?? transaction.transactionId}</td></tr>)}</tbody>
              </table>
            </div>
            {!detail.transactions.length ? <p className="py-8 text-center text-xs text-slate-500">No matching purchases for this period.</p> : null}
          </>
        ) : null}
      </section>
    </div>
  );
}

function FilterBar({ filters, onChange, onExport }: { filters: RevenueFilters; onChange: (next: RevenueFilters) => void; onExport: () => Promise<void> }) {
  const selectClass = "min-w-0 w-full rounded-lg border border-white/10 bg-[#11151d] px-2 py-2 text-xs text-white";
  return (
    <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 xl:w-auto xl:grid-cols-7">
      <select aria-label="Reconciliation period" value={filters.days} onChange={(event) => onChange({ ...filters, days: Number(event.target.value) })} className={selectClass}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option><option value={365}>Last year</option><option value={3650}>All history</option></select>
      <select aria-label="Store provider" value={filters.provider} onChange={(event) => onChange({ ...filters, provider: event.target.value as RevenueFilters["provider"] })} className={selectClass}><option value="all">All stores</option><option value="apple">Apple</option><option value="google">Google</option></select>
      <select aria-label="Content type" value={filters.contentType} onChange={(event) => onChange({ ...filters, contentType: event.target.value as RevenueFilters["contentType"] })} className={selectClass}><option value="all">All content</option><option value="movie">Movies</option><option value="series">Series</option><option value="music-video">Music videos</option><option value="skit">Skits</option></select>
      <select aria-label="Purchase status" value={filters.status} onChange={(event) => onChange({ ...filters, status: event.target.value as RevenueFilters["status"] })} className={selectClass}><option value="all">All statuses</option><option value="verified">Verified only</option><option value="revoked">Revoked only</option></select>
      <select aria-label="Purchase environment" value={filters.environment} onChange={(event) => onChange({ ...filters, environment: event.target.value as RevenueFilters["environment"] })} className={selectClass}><option value="production">Production revenue</option><option value="test">Test transactions</option><option value="all">All environments</option></select>
      <select aria-label="Ledger classification" value={filters.classification} onChange={(event) => onChange({ ...filters, classification: event.target.value as RevenueFilters["classification"] })} className={selectClass}><option value="sales">Normal sales</option><option value="duplicates">Duplicate purchases</option><option value="all">All ledger rows</option></select>
      <button type="button" onClick={() => void onExport()} className="rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2 text-xs hover:bg-white/10">Export CSV</button>
    </div>
  );
}

function TitleCard({ row, onOpen }: { row: RevenueTitleRow; onOpen: () => void }) {
  const evidence: RevenuePricingEvidence = row.hasUnconfirmedPricing ? (row.pricingEvidence.regionalEstimate ? "regional-estimate" : "reference") : "store-confirmed";
  return (
    <article className="rounded-xl border border-white/10 bg-[#0f131a] p-3">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-white">{row.title}</p><p className="mt-0.5 text-[10px] capitalize text-slate-500">{row.contentType.replace("-", " ")}</p></div><EvidenceBadge evidence={evidence} /></div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-xs"><div><dt className="text-slate-500">Purchases</dt><dd className="text-white">{number.format(row.purchases)}</dd></div><div><dt className="text-slate-500">Buyers</dt><dd className="text-white">{number.format(row.uniqueBuyers)}</dd></div><div><dt className="text-slate-500">Gross</dt><dd><MoneyCell row={row} /></dd></div></dl>
      <button type="button" onClick={onOpen} className="mt-3 w-full rounded-lg border border-white/10 py-2 text-xs text-white">View details</button>
    </article>
  );
}

export default function RevenuePage() {
  const [filters, setFilters] = useState<RevenueFilters>(initialFilters);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const { data, isLoading, isFetching, isError, refetch } = useGetRevenueOverviewQuery(filters);
  const { data: settingsResponse, refetch: refetchSettings } = useGetRevenueSettingsQuery();
  const [updateSettings, { isLoading: savingSettings }] = useUpdateRevenueSettingsMutation();
  const [reconcilePricing, { isLoading: reconciling }] = useReconcileRevenuePricingMutation();
  const report = data?.data;
  const settings = settingsResponse?.data ?? emptySettings;
  const hasUnconfirmed = report ? report.summary.pricingEvidence.regionalEstimate + report.summary.pricingEvidence.reference > 0 : false;

  const saveSettings = async (nextSettings: RevenueSettings) => {
    try {
      await updateSettings(nextSettings).unwrap();
      await Promise.all([refetchSettings(), refetch()]);
      toast.success("Reconciliation assumptions updated");
    } catch (error: any) {
      toast.error(error?.data?.message ?? "Settings could not be updated");
    }
  };

  const refreshPricing = async () => {
    try {
      const response = await reconcilePricing().unwrap();
      await refetch();
      toast.success(`${response.data.confirmed + response.data.regionalEstimates} purchase prices refreshed`);
    } catch (error: any) {
      toast.error(error?.data?.message ?? "Storefront prices could not be refreshed");
    }
  };

  const exportCsv = async () => {
    try {
      const response = await fetch(`${MAIN_API_BASE_URL}/superadmin/revenue/export.csv?${revenueFilterQuery(filters)}`, { headers: { "superadmin-auth": `${localStorage.getItem("superadmin_token")}` } });
      if (!response.ok) throw new Error("Export failed");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `reeplay-reconciliation-${filters.days}d.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("The reconciliation export could not be downloaded");
    }
  };

  return (
    <div className="mx-auto min-h-full w-full min-w-0 max-w-[1500px] px-1 pb-10 text-white sm:px-2">
      <div className="mb-4 flex min-w-0 flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0"><p className="text-xs text-slate-500">App Store and Google Play purchase reconciliation</p>{hasUnconfirmed ? <p className="mt-1 text-[11px] text-amber-300">Regional estimates and reference prices are separated from store-confirmed amounts.</p> : null}</div>
        <FilterBar filters={filters} onChange={setFilters} onExport={exportCsv} />
      </div>
      {isError ? <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-100">Reconciliation data could not be loaded. <button type="button" onClick={() => void refetch()} className="underline">Try again</button></div> : null}
      {isLoading || isFetching ? <p className="mb-3 text-xs text-slate-500">Refreshing verified purchases…</p> : null}
      {report ? <><div className="grid grid-cols-2 gap-2 lg:grid-cols-4"><Metric label="Verified purchases" value={number.format(report.summary.purchases)} /><Metric label="Revoked / refunded" value={number.format(report.summary.refunds)} /><Metric label="Unique buyers" value={number.format(report.summary.uniqueBuyers)} /><Metric label="Titles purchased" value={number.format(report.summary.purchasedTitles)} note={`Last ${report.periodDays} days`} /></div><div className="mt-3 grid gap-3 lg:grid-cols-2">{report.summary.confirmedTotalsByCurrency.map((total) => <CurrencySummary key={`confirmed-${total.currency}`} total={total} evidence="store-confirmed" />)}{report.summary.regionalEstimateTotalsByCurrency.map((total) => <CurrencySummary key={`regional-${total.currency}`} total={total} evidence="regional-estimate" />)}{report.summary.referenceTotalsByCurrency.map((total) => <CurrencySummary key={`reference-${total.currency}`} total={total} evidence="reference" />)}{!report.summary.totalsByCurrency.length ? <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-500">No verified purchase revenue in this period.</div> : null}</div></> : null}
      {report?.summary.settlementTotalsByCurrency.length ? (
        <section className="mt-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-white">Official provider settlement</h2>
            <p className="text-[10px] text-slate-500">
              {number.format(report.summary.settledTransactions)} matched transactions
            </p>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {report.summary.settlementTotalsByCurrency.map((total) => (
              <SettlementSummary key={total.currency} total={total} />
            ))}
          </div>
        </section>
      ) : null}
      {report?.summary.statementTotalsByCurrency.length ? (
        <section className="mt-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold text-white">Imported provider statement</h2>
              <p className="mt-0.5 text-[10px] text-slate-500">Statement amounts are kept separate from purchase-derived estimates.</p>
            </div>
            <p className="text-[10px] text-slate-500">{number.format(report.statementEntries.length)} ledger entries</p>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {report.summary.statementTotalsByCurrency.map((total) => <StatementSummary key={total.currency} total={total} />)}
          </div>
        </section>
      ) : null}
      {report ? <StatementLedger entries={report.statementEntries} /> : null}
      <div className="mt-4"><SettingsPanel settings={settings} saving={savingSettings} reconciling={reconciling} onSave={saveSettings} onReconcile={refreshPricing} /></div>
      <section className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#0f131a]">
        <div className="border-b border-white/10 px-4 py-3"><h2 className="text-sm font-semibold text-white">Purchases by title</h2><p className="mt-0.5 text-[11px] text-slate-500">Series combine seasons. Open a title for season and transaction details.</p></div>
        <div className="grid gap-2 p-3 lg:hidden">{report?.titles.map((row) => <TitleCard key={row.videoId} row={row} onOpen={() => setSelectedVideoId(row.videoId)} />)}</div>
        <div className="hidden overflow-x-auto lg:block"><table className="w-full min-w-[820px] text-left text-xs"><thead className="bg-white/[0.025] text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2.5">Title</th><th>Type</th><th>Purchases</th><th>Revoked</th><th>Buyers</th><th>Apple / Google</th><th>Gross</th><th>Evidence</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{report?.titles.map((row) => { const evidence: RevenuePricingEvidence = row.hasUnconfirmedPricing ? (row.pricingEvidence.regionalEstimate ? "regional-estimate" : "reference") : "store-confirmed"; return <tr key={row.videoId} className="border-t border-white/[0.07] text-slate-300"><td className="max-w-[220px] px-3 py-3"><p className="truncate font-medium text-white">{row.title}</p>{row.hasHistoricalEstimates ? <p className="mt-0.5 text-[10px] text-amber-300">Historical allocation</p> : null}</td><td className="capitalize">{row.contentType.replace("-", " ")}</td><td>{number.format(row.purchases)}</td><td>{number.format(row.refunds)}</td><td>{number.format(row.uniqueBuyers)}</td><td>{row.providers.apple} / {row.providers.google}</td><td><MoneyCell row={row} /></td><td><EvidenceBadge evidence={evidence} /></td><td className="pr-3 text-right"><button type="button" onClick={() => setSelectedVideoId(row.videoId)} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-white hover:bg-white/5">View</button></td></tr>; })}</tbody></table></div>
        {report && !report.titles.length ? <p className="py-8 text-center text-xs text-slate-500">No matching title purchases were found.</p> : null}
      </section>
      {selectedVideoId ? <DetailDrawer videoId={selectedVideoId} filters={filters} onClose={() => setSelectedVideoId(null)} /> : null}
    </div>
  );
}
