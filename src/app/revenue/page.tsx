"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  revenueFilterQuery,
  useGetRevenueContentDetailQuery,
  useGetRevenueOverviewQuery,
  useGetRevenueSettingsQuery,
  useUpdateRevenueSettingsMutation,
} from "@/api/revenue";
import { MAIN_API_BASE_URL } from "@/config/api";
import {
  RevenueFilters,
  RevenueMoneyTotals,
  RevenueSettings,
  RevenueTitleRow,
} from "@/types/api/revenue.types";

const number = new Intl.NumberFormat("en-NG");
const amount = new Intl.NumberFormat("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const initialFilters: RevenueFilters = {
  days: 30,
  provider: "all",
  contentType: "all",
  status: "all",
};

const emptySettings: RevenueSettings = {
  taxPercent: 0,
  appleStoreFeePercent: 30,
  googleStoreFeePercent: 15,
  reeplayPercent: 100,
  contentOwnerPercent: 0,
  distributorPercent: 0,
};

function Metric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#11151d] p-4">
      <p className="text-xs uppercase tracking-[0.12em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
      {note ? <p className="mt-1 text-xs text-slate-500">{note}</p> : null}
    </div>
  );
}

function CurrencySummary({ total }: { total: RevenueMoneyTotals }) {
  return (
    <article className="rounded-2xl border border-white/10 bg-[#11151d] p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
            Verified gross
          </p>
          <p className="mt-1 text-2xl font-semibold text-white">
            {total.currency} {amount.format(total.grossAmount)}
          </p>
        </div>
        <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
          {total.currency}
        </span>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3 text-sm">
        <div>
          <dt className="text-slate-500">Tax estimate</dt>
          <dd className="mt-1 text-slate-200">
            {amount.format(total.taxAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Store fee estimate</dt>
          <dd className="mt-1 text-slate-200">
            {amount.format(total.storeFeeAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Reeplay allocation</dt>
          <dd className="mt-1 text-slate-200">
            {amount.format(total.reeplayAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Owner allocation</dt>
          <dd className="mt-1 text-slate-200">
            {amount.format(total.contentOwnerAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Distributor</dt>
          <dd className="mt-1 text-slate-200">
            {amount.format(total.distributorAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Distributable</dt>
          <dd className="mt-1 font-medium text-emerald-300">
            {amount.format(total.distributableAmount)}
          </dd>
        </div>
      </dl>
    </article>
  );
}

function SettingsPanel({
  settings,
  saving,
  onSave,
}: {
  settings: RevenueSettings;
  saving: boolean;
  onSave: (settings: RevenueSettings) => Promise<void>;
}) {
  const [form, setForm] = useState(settings);
  useEffect(() => setForm(settings), [settings]);
  const allocationTotal =
    form.reeplayPercent + form.contentOwnerPercent + form.distributorPercent;
  const fields: Array<{ key: keyof RevenueSettings; label: string }> = [
    { key: "taxPercent", label: "Tax estimate" },
    { key: "appleStoreFeePercent", label: "Apple fee estimate" },
    { key: "googleStoreFeePercent", label: "Google fee estimate" },
    { key: "reeplayPercent", label: "Reeplay share" },
    { key: "contentOwnerPercent", label: "Content owner share" },
    { key: "distributorPercent", label: "Distributor share" },
  ];

  return (
    <details className="rounded-2xl border border-white/10 bg-[#11151d] p-5">
      <summary className="cursor-pointer list-none text-sm font-semibold text-white">
        Reconciliation assumptions
        <span className="ml-2 text-xs font-normal text-slate-500">
          Applied to future purchase snapshots
        </span>
      </summary>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {fields.map(({ key, label }) => (
          <label key={key} className="text-sm text-slate-300">
            {label}
            <span className="mt-2 flex items-center rounded-xl border border-white/10 bg-black/30 px-3 focus-within:border-red-500/60">
              <input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={Number(form[key] ?? 0)}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    [key]: Number(event.target.value),
                  }))
                }
                className="min-w-0 flex-1 bg-transparent py-2.5 text-white outline-none"
              />
              <span className="text-slate-500">%</span>
            </span>
          </label>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
        <p
          className={`text-sm ${Math.abs(allocationTotal - 100) < 0.001 ? "text-emerald-300" : "text-amber-300"}`}
        >
          Stakeholder allocation total: {allocationTotal}% (must equal 100%)
        </p>
        <button
          type="button"
          disabled={saving || Math.abs(allocationTotal - 100) >= 0.001}
          onClick={() => void onSave(form)}
          className="rounded-xl bg-red_500 px-4 py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? "Saving…" : "Save assumptions"}
        </button>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">
        Store fees and tax are estimates for reconciliation. Each verified
        purchase permanently keeps the percentages active when it was recorded,
        so later settings changes do not rewrite history.
      </p>
    </details>
  );
}

function MoneyCell({ row }: { row: RevenueTitleRow }) {
  if (!row.totalsByCurrency.length)
    return <span className="text-slate-600">—</span>;
  return (
    <div className="space-y-1">
      {row.totalsByCurrency.map((total) => (
        <p
          key={total.currency}
          className="whitespace-nowrap text-sm text-slate-200"
        >
          {total.currency} {amount.format(total.grossAmount)}
        </p>
      ))}
    </div>
  );
}

function DetailDrawer({
  videoId,
  filters,
  onClose,
}: {
  videoId: string;
  filters: RevenueFilters;
  onClose: () => void;
}) {
  const { data, isLoading, isError } = useGetRevenueContentDetailQuery({
    videoId,
    filters,
  });
  const detail = data?.data;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchase-detail-title"
    >
      <button
        type="button"
        className="flex-1 cursor-default"
        onClick={onClose}
        aria-label="Close purchase details"
      />
      <section className="h-full w-full max-w-3xl overflow-y-auto border-l border-white/10 bg-[#0b0e13] p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-red-400">
              Purchase history
            </p>
            <h2
              id="purchase-detail-title"
              className="mt-1 text-xl font-semibold text-white"
            >
              {detail?.content.title ?? "Loading title…"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
          >
            Close
          </button>
        </div>
        {isLoading ? (
          <p className="mt-8 text-sm text-slate-500">Loading transactions…</p>
        ) : null}
        {isError ? (
          <p className="mt-8 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            Purchase details could not be loaded.
          </p>
        ) : null}
        {detail ? (
          <>
            {detail.seasons.length ? (
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {detail.seasons.map((season) => (
                  <Metric
                    key={String(season.seasonNumber)}
                    label={
                      season.seasonNumber
                        ? `Season ${season.seasonNumber}`
                        : "Title"
                    }
                    value={`${season.purchases} purchases`}
                    note={`${season.refunds} revoked/refunded`}
                  />
                ))}
              </div>
            ) : null}
            <div className="mt-7 overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead className="bg-white/[0.035] text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th>Customer</th>
                    <th>Store</th>
                    <th>Status</th>
                    <th>Gross</th>
                    <th>Net estimate</th>
                    <th>Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.transactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="border-t border-white/[0.07] text-slate-300"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        {new Date(transaction.purchasedAt).toLocaleString()}
                      </td>
                      <td className="max-w-[180px] pr-4">
                        <p className="truncate text-white">
                          {transaction.user?.name || "Unknown user"}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {transaction.user?.email}
                        </p>
                      </td>
                      <td className="capitalize">{transaction.provider}</td>
                      <td>
                        <span
                          className={
                            transaction.status === "verified"
                              ? "text-emerald-300"
                              : "text-amber-300"
                          }
                        >
                          {transaction.status}
                        </span>
                      </td>
                      <td>
                        {transaction.currency}{" "}
                        {amount.format(transaction.accounting.grossAmount)}
                      </td>
                      <td>
                        {amount.format(
                          transaction.accounting.distributableAmount,
                        )}
                      </td>
                      <td
                        className="max-w-[180px] truncate pr-4 text-xs text-slate-500"
                        title={
                          transaction.storeOrderId ?? transaction.transactionId
                        }
                      >
                        {transaction.storeOrderId ?? transaction.transactionId}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!detail.transactions.length ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No matching purchases for this period.
                </p>
              ) : null}
            </div>
          </>
        ) : null}
      </section>
    </div>
  );
}

export default function RevenuePage() {
  const [filters, setFilters] = useState<RevenueFilters>(initialFilters);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const { data, isLoading, isFetching, isError, refetch } =
    useGetRevenueOverviewQuery(filters);
  const { data: settingsResponse, refetch: refetchSettings } =
    useGetRevenueSettingsQuery();
  const [updateSettings, { isLoading: savingSettings }] =
    useUpdateRevenueSettingsMutation();
  const report = data?.data;
  const settings = settingsResponse?.data ?? emptySettings;
  const hasEstimates = useMemo(
    () => report?.titles.some((row) => row.hasHistoricalEstimates) ?? false,
    [report?.titles],
  );

  const saveSettings = async (nextSettings: RevenueSettings) => {
    try {
      await updateSettings(nextSettings).unwrap();
      await Promise.all([refetchSettings(), refetch()]);
      toast.success("Reconciliation assumptions updated");
    } catch (error: any) {
      toast.error(error?.data?.message ?? "Settings could not be updated");
    }
  };

  const exportCsv = async () => {
    try {
      const response = await fetch(
        `${MAIN_API_BASE_URL}/superadmin/revenue/export.csv?${revenueFilterQuery(filters)}`,
        {
          headers: {
            "superadmin-auth": `${localStorage.getItem("superadmin_token")}`,
          },
        },
      );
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
    <div className="min-h-full pb-12 text-white">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            Verified App Store and Google Play purchase records
          </p>
          {hasEstimates ? (
            <p className="mt-1 text-xs text-amber-300">
              Some older rows use current assumptions because they predate
              immutable accounting snapshots.
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Reconciliation period"
            value={filters.days}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                days: Number(event.target.value),
              }))
            }
            className="rounded-xl border border-white/10 bg-[#11151d] px-3 py-2.5 text-sm"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last year</option>
            <option value={3650}>All available history</option>
          </select>
          <select
            aria-label="Store provider"
            value={filters.provider}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                provider: event.target.value as RevenueFilters["provider"],
              }))
            }
            className="rounded-xl border border-white/10 bg-[#11151d] px-3 py-2.5 text-sm"
          >
            <option value="all">All stores</option>
            <option value="apple">Apple</option>
            <option value="google">Google</option>
          </select>
          <select
            aria-label="Content type"
            value={filters.contentType}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                contentType: event.target
                  .value as RevenueFilters["contentType"],
              }))
            }
            className="rounded-xl border border-white/10 bg-[#11151d] px-3 py-2.5 text-sm"
          >
            <option value="all">All content</option>
            <option value="movie">Movies</option>
            <option value="series">Series</option>
            <option value="music-video">Music videos</option>
            <option value="skit">Skits</option>
          </select>
          <select
            aria-label="Purchase status"
            value={filters.status}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                status: event.target.value as RevenueFilters["status"],
              }))
            }
            className="rounded-xl border border-white/10 bg-[#11151d] px-3 py-2.5 text-sm"
          >
            <option value="all">All statuses</option>
            <option value="verified">Verified only</option>
            <option value="revoked">Revoked only</option>
          </select>
          <button
            type="button"
            onClick={() => void exportCsv()}
            className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-sm hover:bg-white/10"
          >
            Export CSV
          </button>
        </div>
      </div>

      {isError ? (
        <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
          Reconciliation data could not be loaded.{" "}
          <button
            type="button"
            onClick={() => void refetch()}
            className="underline"
          >
            Try again
          </button>
        </div>
      ) : null}
      {isLoading || isFetching ? (
        <p className="mb-4 text-sm text-slate-500">
          Refreshing verified purchases…
        </p>
      ) : null}

      {report ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label="Verified purchases"
              value={number.format(report.summary.purchases)}
            />
            <Metric
              label="Revoked / refunded"
              value={number.format(report.summary.refunds)}
            />
            <Metric
              label="Unique buyers"
              value={number.format(report.summary.uniqueBuyers)}
            />
            <Metric
              label="Titles purchased"
              value={number.format(report.summary.purchasedTitles)}
              note={`Across the last ${report.periodDays} days`}
            />
          </div>
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            {report.summary.totalsByCurrency.map((total) => (
              <CurrencySummary key={total.currency} total={total} />
            ))}
            {!report.summary.totalsByCurrency.length ? (
              <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-500">
                No verified purchase revenue in this period.
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      <div className="mt-6">
        <SettingsPanel
          settings={settings}
          saving={savingSettings}
          onSave={saveSettings}
        />
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#0f131a]">
        <div className="border-b border-white/10 px-5 py-4">
          <h2 className="font-semibold text-white">Purchases by title</h2>
          <p className="mt-1 text-xs text-slate-500">
            Series totals combine seasons; open a title to see its season and
            transaction breakdown.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] text-left text-sm">
            <thead className="bg-white/[0.025] text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Title</th>
                <th>Type</th>
                <th>Purchases</th>
                <th>Revoked</th>
                <th>Buyers</th>
                <th>Apple / Google</th>
                <th>Gross</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {report?.titles.map((row) => (
                <tr
                  key={row.videoId}
                  className="border-t border-white/[0.07] text-slate-300"
                >
                  <td className="max-w-[260px] px-5 py-4">
                    <p className="truncate font-medium text-white">
                      {row.title}
                    </p>
                    {row.hasHistoricalEstimates ? (
                      <p className="mt-1 text-xs text-amber-300">
                        Includes historical estimate
                      </p>
                    ) : null}
                  </td>
                  <td className="capitalize">
                    {row.contentType.replace("-", " ")}
                  </td>
                  <td>{number.format(row.purchases)}</td>
                  <td>{number.format(row.refunds)}</td>
                  <td>{number.format(row.uniqueBuyers)}</td>
                  <td>
                    {row.providers.apple} / {row.providers.google}
                  </td>
                  <td>
                    <MoneyCell row={row} />
                  </td>
                  <td className="pr-5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedVideoId(row.videoId)}
                      className="rounded-lg border border-white/10 px-3 py-2 text-xs text-white hover:bg-white/5"
                    >
                      View details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {report && !report.titles.length ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No matching title purchases were found.
            </p>
          ) : null}
        </div>
      </section>

      {selectedVideoId ? (
        <DetailDrawer
          videoId={selectedVideoId}
          filters={filters}
          onClose={() => setSelectedVideoId(null)}
        />
      ) : null}
    </div>
  );
}
