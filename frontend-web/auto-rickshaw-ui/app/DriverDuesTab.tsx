"use client";

import { useEffect, useMemo, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5274";

type DriverDueRow = {
  driverId: number;
  fullName: string;
  phoneNumber?: string;
  totalExpectedRent: number;
  totalPaid: number;
  totalDue: number;
};

const bdt = (n: number) =>
  `${n < 0 ? "-" : ""}৳${Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function DriverDuesTab() {
  const [rows, setRows] = useState<DriverDueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDues() {
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem("garage_token");
        const res = await fetch(`${API_BASE}/api/drivers/dues-summary`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error(`Failed to load dues (${res.status})`);
        const data = await res.json();
        setRows(Array.isArray(data) ? data : []);
      } catch (err: any) {
        setError(err.message ?? "Could not load driver dues.");
      } finally {
        setLoading(false);
      }
    }
    loadDues();
  }, []);

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({
          expected: acc.expected + Number(r.totalExpectedRent ?? 0),
          paid: acc.paid + Number(r.totalPaid ?? 0),
          due: acc.due + Number(r.totalDue ?? 0),
        }),
        { expected: 0, paid: 0, due: 0 }
      ),
    [rows]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Driver Dues Summary</h2>
          <p className="text-sm text-stone-500">Total expected rent vs. paid collections per driver</p>
        </div>
        <button
          onClick={() => window.print()}
          disabled={loading || rows.length === 0}
          className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
        >
          Print Dues List
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white print:border-none">
        {loading && <p className="p-6 text-sm text-stone-500">Loading driver dues...</p>}
        {error && <p className="p-6 text-sm text-red-600">{error}</p>}
        {!loading && !error && rows.length === 0 && (
          <p className="p-6 text-sm text-stone-500">No collection records found yet.</p>
        )}

        {!loading && !error && rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b bg-stone-50 text-left text-stone-600">
                  <th className="px-4 py-3">Driver Name</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3 text-right">Total Expected Rent</th>
                  <th className="px-4 py-3 text-right">Total Paid</th>
                  <th className="px-4 py-3 text-right">Remaining Due</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.driverId} className="border-b hover:bg-stone-50">
                    <td className="px-4 py-3 font-medium text-stone-900">{r.fullName}</td>
                    <td className="px-4 py-3 text-stone-600">{r.phoneNumber || "—"}</td>
                    <td className="px-4 py-3 text-right">{bdt(r.totalExpectedRent)}</td>
                    <td className="px-4 py-3 text-right text-emerald-700">{bdt(r.totalPaid)}</td>
                    <td
                      className={`px-4 py-3 text-right font-semibold ${
                        r.totalDue > 0 ? "text-red-600" : "text-emerald-700"
                      }`}
                    >
                      {bdt(r.totalDue)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-stone-100 font-semibold text-stone-900">
                  <td colSpan={2} className="px-4 py-3">Grand Total</td>
                  <td className="px-4 py-3 text-right">{bdt(totals.expected)}</td>
                  <td className="px-4 py-3 text-right text-emerald-800">{bdt(totals.paid)}</td>
                  <td className="px-4 py-3 text-right text-red-700">{bdt(totals.due)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
