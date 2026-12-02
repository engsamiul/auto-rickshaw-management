"use client";

import { useEffect, useMemo, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5274";


type ReportRow = {
  vehicleId: number;
  vehicleNumber: string;
  totalCollection: number;
  totalExpense: number;
  profitLoss: number;
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const bdt = (n: number) =>
  `${n < 0 ? "-" : ""}৳${Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function ReportsTab() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
    try {
        const token = localStorage.getItem("garage_token");
        const res = await fetch(
          `${API_BASE}/api/dailycollections/monthly-report?year=${year}&month=${month}`,
          {
            signal: controller.signal,
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }
        );
        if (!res.ok) throw new Error(`Request failed (${res.status})`);

        const data = await res.json();
        const list: any[] = Array.isArray(data) ? data : data.vehicles ?? data.items ?? [];
        setRows(
          list.map((r) => {
            const totalCollection = Number(r.totalCollection ?? 0);
            const totalExpense = Number(r.totalExpense ?? 0);
            return {
              vehicleId: r.vehicleId,
              vehicleNumber: r.registrationNumber ?? r.vehicleNumber ?? `Vehicle #${r.vehicleId}`,
              totalCollection,
              totalExpense,
              profitLoss: Number(r.netProfit ?? r.profitLoss ?? totalCollection - totalExpense),
            };
          })
        );
      } catch (e: any) {
        if (e.name !== "AbortError") {
          setError(e.message ?? "Failed to load report");
          setRows([]);
        }
      } finally {
        setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [month, year]);

  const totals = useMemo(
    () =>
      rows.reduce(
        (t, r) => ({
          collection: t.collection + r.totalCollection,
          expense: t.expense + r.totalExpense,
          profit: t.profit + r.profitLoss,
        }),
        { collection: 0, expense: 0, profit: 0 }
      ),
    [rows]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="flex flex-col text-sm font-medium text-gray-700">
          Month
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="mt-1 rounded-md border border-gray-300 px-3 py-2"
          >
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
        </label>

        <label className="flex flex-col text-sm font-medium text-gray-700">
          Year
          <input
            type="number"
            min={2000}
            max={2100}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="mt-1 w-28 rounded-md border border-gray-300 px-3 py-2"
          />
        </label>

        <button
          onClick={() => window.print()}
          disabled={loading || rows.length === 0}
          className="ml-auto rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          Print Report
        </button>
      </div>

      <div id="report-area" className="rounded-lg bg-white p-4 shadow print:shadow-none">
        <h2 className="text-lg font-semibold text-gray-900">
          Vehicle-wise Profit / Loss — {MONTHS[month - 1]} {year}
        </h2>

        {loading && <p className="py-6 text-sm text-gray-500">Loading report…</p>}
        {error && <p className="py-6 text-sm text-red-600">{error}</p>}
        {!loading && !error && rows.length === 0 && (
          <p className="py-6 text-sm text-gray-500">No data for this period.</p>
        )}

        {!loading && !error && rows.length > 0 && (
          <table className="mt-3 w-full border-collapse text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-gray-600">
                <th className="px-3 py-2">Vehicle</th>
                <th className="px-3 py-2 text-right">Collection</th>
                <th className="px-3 py-2 text-right">Expenses</th>
                <th className="px-3 py-2 text-right">Profit / Loss</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.vehicleId} className="border-b">
                  <td className="px-3 py-2 font-medium">{r.vehicleNumber}</td>
                  <td className="px-3 py-2 text-right">{bdt(r.totalCollection)}</td>
                  <td className="px-3 py-2 text-right">{bdt(r.totalExpense)}</td>
                  <td
                    className={`px-3 py-2 text-right font-semibold ${
                      r.profitLoss >= 0 ? "text-green-700" : "text-red-600"
                    }`}
                  >
                    {bdt(r.profitLoss)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 font-semibold">
                <td className="px-3 py-2">Total</td>
                <td className="px-3 py-2 text-right">{bdt(totals.collection)}</td>
                <td className="px-3 py-2 text-right">{bdt(totals.expense)}</td>
                <td
                  className={`px-3 py-2 text-right ${
                    totals.profit >= 0 ? "text-green-700" : "text-red-600"
                  }`}
                >
                  {bdt(totals.profit)}
                </td>
              </tr>
            </tfoot>
          </table>
        )}

        <p className="mt-4 hidden text-xs text-gray-500 print:block">
          Printed on {new Date().toLocaleDateString()}
        </p>
      </div>
    </div>
  );
}
