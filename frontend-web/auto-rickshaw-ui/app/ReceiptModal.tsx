"use client";

import Logo from "./Logo";

type Props = {
  row: Record<string, any>;
  vehicleNumber: string;
  driverName: string;
  onClose: () => void;
};

const bdt = (n: number) =>
  `${n < 0 ? "-" : ""}৳${Math.abs(Number(n ?? 0)).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function ReceiptModal({ row, vehicleNumber, driverName, onClose }: Props) {
  const dateStr = row.collectionDate
    ? new Date(row.collectionDate).toLocaleDateString("en-GB")
    : new Date().toLocaleDateString("en-GB");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:static print:bg-white print:p-0">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl print:max-w-full print:rounded-none print:shadow-none">
        {/* Header with Logo */}
        <div className="flex flex-col items-center border-b border-dashed border-stone-300 pb-4 text-center">
          <Logo size={48} className="text-emerald-800" />
          <h2 className="mt-2 text-lg font-bold text-stone-900">Auto-Rickshaw Garage</h2>
          <p className="text-xs text-stone-500">Daily Rent & Cash Collection Voucher</p>
        </div>

        {/* Voucher Info */}
        <div className="mt-4 flex justify-between text-xs text-stone-600">
          <span>
            <strong>Voucher No:</strong> #RCV-{String(row.id ?? 0).padStart(4, "0")}
          </span>
          <span>
            <strong>Date:</strong> {dateStr}
          </span>
        </div>

        {/* Details Table */}
        <div className="mt-4 space-y-2 border-y border-stone-200 py-3 text-sm">
          <div className="flex justify-between">
            <span className="text-stone-500">Driver Name:</span>
            <span className="font-semibold text-stone-900">{driverName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Vehicle No:</span>
            <span className="font-semibold text-stone-900">{vehicleNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Daily Expected Rent:</span>
            <span className="font-medium text-stone-800">{bdt(row.expectedRent)}</span>
          </div>
          <div className="flex justify-between text-base">
            <span className="font-medium text-stone-700">Amount Paid:</span>
            <span className="font-bold text-emerald-800">{bdt(row.amountCollected)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Remaining Due (This Entry):</span>
            <span
              className={`font-semibold ${
                Number(row.dueAmount ?? 0) > 0 ? "text-red-600" : "text-emerald-700"
              }`}
            >
              {bdt(row.dueAmount)}
            </span>
          </div>
          {row.notes && (
            <div className="pt-1 text-xs text-stone-500">
              <strong>Notes:</strong> {row.notes}
            </div>
          )}
        </div>

        {/* Signatures */}
        <div className="mt-10 flex justify-between px-2 text-xs text-stone-600">
          <div className="border-t border-stone-400 pt-1">Driver Signature</div>
          <div className="border-t border-stone-400 pt-1">Manager / Cashier</div>
        </div>

        {/* Action Buttons (Hidden on Print) */}
        <div className="mt-6 flex justify-end gap-2 print:hidden">
          <button
            onClick={onClose}
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            Close
          </button>
          <button
            onClick={() => window.print()}
            className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
