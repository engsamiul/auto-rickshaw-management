'use client';
import LoginScreen from "./LoginScreen";
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import ReportsTab from "./ReportsTab"; 
import UsersTab from "./UsersTab";
import Logo from "./Logo";
import DriverDuesTab from "./DriverDuesTab";
import ReceiptModal from "./ReceiptModal";





const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5274';

/* ───────────── types & helpers ───────────── */

type Row = Record<string, any>;
type Key = 'vehicles' | 'drivers' | 'dailycollections' | 'expenses';
type Tab = 'overview' | Key | 'dues' | 'reports' | 'users';
type Summary = {
  totalVehicles: number;
  totalDrivers: number;
  todayCollection: number;
  todayExpense: number;
  netBalance: number;
};
type Ctx = { vehicle: (r: Row) => string; driver: (r: Row) => string };
type Field = {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'checkbox' | 'select' | 'textarea';
  required?: boolean;
  ref?: 'vehicles' | 'drivers';
  step?: string;
  list?: string[];
  half?: boolean;
};
type Col = { label: string; cell: (r: Row, c: Ctx) => ReactNode; right?: boolean };

const nf = new Intl.NumberFormat('en-BD', { maximumFractionDigits: 2 });
const taka = (v: unknown) => `৳ ${nf.format(Number(v) || 0)}`;
const day = (v?: string) =>
  v ? new Date(v).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const today = () => new Date().toISOString().slice(0, 10);

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('garage_token') : null;
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  if (res.status === 401 && typeof window !== 'undefined') {
    localStorage.removeItem('garage_token');
    window.location.reload();
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed (${res.status})`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}


/* ───────────── entity configuration ───────────── */

const Active = (r: Row) => (
  <span
    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
      r.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'
    }`}
  >
    {r.isActive ? 'Active' : 'Inactive'}
  </span>
);

const ENT: Record<
  Key,
  { title: string; add: string; empty: string; sort: string; fields: Field[]; cols: Col[] }
> = {
  vehicles: {
    title: 'Vehicles',
    add: 'Add vehicle',
    empty: 'No vehicles yet. Add your first auto-rickshaw to start tracking it.',
    sort: 'id',
    fields: [
      { name: 'registrationNumber', label: 'Registration number', type: 'text', required: true },
      { name: 'make', label: 'Make', type: 'text', required: true, half: true },
      { name: 'model', label: 'Model', type: 'text', required: true, half: true },
      { name: 'yearOfManufacture', label: 'Year of manufacture', type: 'number', required: true, half: true },
      { name: 'color', label: 'Color', type: 'text', half: true },
      { name: 'purchasePrice', label: 'Purchase price (৳)', type: 'number', step: '0.01', required: true },
      { name: 'isActive', label: 'Vehicle is in service', type: 'checkbox' },
    ],
    cols: [
      { label: 'Registration', cell: (r) => <span className="font-medium">{r.registrationNumber}</span> },
      { label: 'Make / model', cell: (r) => `${r.make ?? ''} ${r.model ?? ''}` },
      { label: 'Year', cell: (r) => r.yearOfManufacture },
      { label: 'Color', cell: (r) => r.color || '—' },
      { label: 'Purchase price', cell: (r) => taka(r.purchasePrice), right: true },
      { label: 'Status', cell: Active },
    ],
  },
  drivers: {
    title: 'Drivers',
    add: 'Add driver',
    empty: 'No drivers yet. Add a driver to assign collections to them.',
    sort: 'id',
    fields: [
      { name: 'fullName', label: 'Full name', type: 'text', required: true },
      { name: 'phoneNumber', label: 'Phone number', type: 'text', required: true, half: true },
      { name: 'licenseNumber', label: 'License number', type: 'text', required: true, half: true },
      { name: 'address', label: 'Address', type: 'text' },
      { name: 'dailyRent', label: 'Daily rent (৳)', type: 'number', step: '0.01', required: true },
      { name: 'isActive', label: 'Driver is active', type: 'checkbox' },
    ],
    cols: [
      { label: 'Name', cell: (r) => <span className="font-medium">{r.fullName}</span> },
      { label: 'Phone', cell: (r) => r.phoneNumber },
      { label: 'License', cell: (r) => r.licenseNumber },
      { label: 'Address', cell: (r) => r.address || '—' },
      { label: 'Daily rent', cell: (r) => taka(r.dailyRent), right: true },
      { label: 'Status', cell: Active },
    ],
  },
  dailycollections: {
    title: 'Daily collections',
    add: 'Record collection',
    empty: 'No collections recorded yet. Record what a driver handed in today.',
    sort: 'collectionDate',
    fields: [
      { name: 'collectionDate', label: 'Date', type: 'date', required: true, half: true },
      { name: 'amountCollected', label: 'Amount collected (৳)', type: 'number', step: '0.01', required: true, half: true },
      { name: 'vehicleId', label: 'Vehicle', type: 'select', ref: 'vehicles', required: true, half: true },
      { name: 'driverId', label: 'Driver', type: 'select', ref: 'drivers', required: true, half: true },
      { name: 'notes', label: 'Notes', type: 'textarea' },
    ],
    cols: [
      { label: 'Date', cell: (r) => day(r.collectionDate) },
      { label: 'Vehicle', cell: (r, c) => c.vehicle(r) },
      { label: 'Driver', cell: (r, c) => c.driver(r) },
      { label: 'Amount', cell: (r) => <span className="font-medium">{taka(r.amountCollected)}</span>, right: true },
      { label: 'Notes', cell: (r) => r.notes || '—' },
    ],
  },
  expenses: {
    title: 'Expenses',
    add: 'Add expense',
    empty: 'No expenses yet. Log fuel, repairs and other costs as they happen.',
    sort: 'expenseDate',
    fields: [
      { name: 'expenseDate', label: 'Date', type: 'date', required: true, half: true },
      {
        name: 'category',
        label: 'Category',
        type: 'text',
        required: true,
        half: true,
        list: ['Fuel', 'Charging', 'Repair', 'Parts', 'Insurance', 'License & fees', 'Salary', 'Other'],
      },
      { name: 'amount', label: 'Amount (৳)', type: 'number', step: '0.01', required: true, half: true },
      { name: 'vehicleId', label: 'Vehicle (optional)', type: 'select', ref: 'vehicles', half: true },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
    cols: [
      { label: 'Date', cell: (r) => day(r.expenseDate) },
      { label: 'Category', cell: (r) => <span className="font-medium">{r.category}</span> },
      { label: 'Description', cell: (r) => r.description || '—' },
      { label: 'Vehicle', cell: (r, c) => c.vehicle(r) },
      { label: 'Amount', cell: (r) => taka(r.amount), right: true },
    ],
  },
};

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Dashboard overview' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'drivers', label: 'Drivers' },
  { id: 'dailycollections', label: 'Daily collections' },
  { id: 'expenses', label: 'Expenses' },
  {id:   'reports', label: 'Reports' },
  {id:   'users',  label:  'Users'  },
  { id: 'dues', label: 'Driver Dues' },
];

const KEYS = Object.keys(ENT) as Key[];

/* ───────────── small UI pieces ───────────── */

const inputCls =
  'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/25';

function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      <span>{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="shrink-0 font-semibold underline underline-offset-2 hover:text-red-950">
          Try again
        </button>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string | null; tone?: 'lead' | 'neg' }) {
  const lead = tone === 'lead' || tone === 'neg';
  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 ${
        lead ? 'border-emerald-900 bg-emerald-900 text-white sm:col-span-2 lg:col-span-1' : 'border-stone-200 bg-white'
      }`}
    >
      <p className={`text-sm ${lead ? 'text-emerald-100' : 'text-stone-500'}`}>{label}</p>
      {value === null ? (
        <div className={`mt-2 h-8 w-28 animate-pulse rounded ${lead ? 'bg-emerald-800' : 'bg-stone-200'}`} />
      ) : (
        <p
          className={`mt-1 text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl ${
            tone === 'neg' ? 'text-red-200' : ''
          }`}
        >
          {value}
        </p>
      )}
    </div>
  );
}

function DataTable({
  kind,
  rows,
  loading,
  ctx,
  limit,
  onAdd,
  onEdit,
  onDelete,
  onReceipt,
}: {
  kind: Key;
  rows: Row[];
  loading: boolean;
  ctx: Ctx;
  limit?: number;
  onAdd?: () => void;
  onEdit?: (r: Row) => void;
  onDelete?: (r: Row) => void;
  onReceipt?: (r: Row) => void;
}) {
  const cfg = ENT[kind];
  const sorted = useMemo(() => {
    const s = [...rows].sort((a, b) => {
      const x = a[cfg.sort] ?? a.id ?? 0;
      const y = b[cfg.sort] ?? b.id ?? 0;
      if (x === y) return (b.id ?? 0) - (a.id ?? 0);
      return x < y ? 1 : -1;
    });
    return limit ? s.slice(0, limit) : s;
  }, [rows, cfg.sort, limit]);

  if (loading)
    return (
      <div className="space-y-2 p-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-9 animate-pulse rounded bg-stone-100" />
        ))}
      </div>
    );

  if (!sorted.length)
    return (
      <div className="px-6 py-12 text-center">
        <p className="mx-auto max-w-sm text-sm text-stone-500">{cfg.empty}</p>
        {onAdd && (
          <button onClick={onAdd} className="mt-4 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900">
            {cfg.add}
          </button>
        )}
      </div>
    );

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
          <tr>
            {cfg.cols.map((c) => (
              <th key={c.label} className={`px-4 py-2.5 font-medium ${c.right ? 'text-right' : ''}`}>
                {c.label}
              </th>
            ))}
            {(onEdit || onDelete || onReceipt) && <th className="px-4 py-2.5 text-right font-medium">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {sorted.map((r, i) => (
            <tr key={r.id ?? i} className="hover:bg-stone-50">
              {cfg.cols.map((c) => (
                <td key={c.label} className={`px-4 py-2.5 text-stone-700 tabular-nums ${c.right ? 'text-right' : ''}`}>
                  {c.cell(r, ctx)}
                </td>
              ))}
              {(onEdit || onDelete || onReceipt) && (
                <td className="whitespace-nowrap px-4 py-2.5 text-right">
                  {onReceipt && kind === 'dailycollections' && (
                    <button
                      onClick={() => onReceipt(r)}
                      className="mr-1 rounded px-2 py-1 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                    >
                      Receipt
                    </button>
                  )}
                  {onEdit && (
                    <button
                      onClick={() => onEdit(r)}
                      className="rounded px-2 py-1 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
                    >
                      Edit
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={() => onDelete(r)}
                      className="ml-1 rounded px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


function FormModal({
  kind,
  editing,
  data,
  onClose,
  onSaved,
}: {
  kind: Key;
  editing: Row | null;
  data: Record<Key, Row[]>;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const cfg = ENT[kind];
  const heading = editing ? `Edit ${NOUN[kind]}` : cfg.add;
  const [vals, setVals] = useState<Row>(() =>
    Object.fromEntries(
      cfg.fields.map((f) => {
        if (editing) {
          const v = editing[f.name];
          if (f.type === 'checkbox') return [f.name, !!v];
          if (f.type === 'date') return [f.name, v ? String(v).slice(0, 10) : ''];
          return [f.name, v ?? ''];
        }
        return [f.name, f.type === 'checkbox' ? true : f.type === 'date' ? today() : ''];
      }),
    ),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !saving && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  const set = (n: string, v: any) => setVals((p) => ({ ...p, [n]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const body: Row = {};
    for (const f of cfg.fields) {
      const v = vals[f.name];
      if (f.type === 'checkbox') body[f.name] = !!v;
      else if (f.type === 'number' || f.type === 'select') body[f.name] = v === '' ? null : Number(v);
      else body[f.name] = typeof v === 'string' ? v.trim() || (f.required ? v : null) : v;
    }
    try {
      if (editing) {
        body.id = editing.id; // many ASP.NET controllers require body id to match route id
        await api(`/api/${kind}/${editing.id}`, { method: 'PUT', body: JSON.stringify(body) });
      } else {
        await api(`/api/${kind}`, { method: 'POST', body: JSON.stringify(body) });
      }
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while saving.');
      setSaving(false);
    }
  }

  const optionLabel = (ref: 'vehicles' | 'drivers', r: Row) =>
    ref === 'vehicles' ? `${r.registrationNumber}${r.make ? ` · ${r.make} ${r.model ?? ''}` : ''}` : r.fullName;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/50 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-stone-900">{heading}</h2>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="rounded p-1 text-stone-500 hover:bg-stone-100">
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {cfg.fields.map((f) => {
            const span = f.half ? '' : 'sm:col-span-2';
            if (f.type === 'checkbox')
              return (
                <label key={f.name} className={`flex items-center gap-2 text-sm text-stone-700 ${span}`}>
                  <input
                    type="checkbox"
                    checked={!!vals[f.name]}
                    onChange={(e) => set(f.name, e.target.checked)}
                    className="h-4 w-4 rounded border-stone-300 accent-emerald-800"
                  />
                  {f.label}
                </label>
              );
            const needsRef = f.type === 'select' && f.ref && !data[f.ref].length;
            return (
              <label key={f.name} className={`block text-sm font-medium text-stone-700 ${span}`}>
                {f.label}
                <div className="mt-1">
                  {f.type === 'select' ? (
                    <select
                      required={f.required}
                      value={vals[f.name]}
                      onChange={(e) => set(f.name, e.target.value)}
                      className={inputCls}
                    >
                      <option value="">{f.required ? 'Select…' : 'None'}</option>
                      {data[f.ref!].map((r) => (
                        <option key={r.id} value={r.id}>
                          {optionLabel(f.ref!, r)}
                        </option>
                      ))}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      value={vals[f.name]}
                      onChange={(e) => set(f.name, e.target.value)}
                      className={inputCls}
                    />
                  ) : (
                    <input
                      type={f.type}
                      step={f.step}
                      min={f.type === 'number' ? 0 : undefined}
                      required={f.required}
                      list={f.list ? `${f.name}-list` : undefined}
                      value={vals[f.name]}
                      onChange={(e) => set(f.name, e.target.value)}
                      className={inputCls}
                    />
                  )}
                  {f.list && (
                    <datalist id={`${f.name}-list`}>
                      {f.list.map((o) => (
                        <option key={o} value={o} />
                      ))}
                    </datalist>
                  )}
                </div>
                {needsRef && f.required && (
                  <span className="mt-1 block text-xs font-normal text-amber-700">
                    Add a {f.ref === 'vehicles' ? 'vehicle' : 'driver'} first so you can select one here.
                  </span>
                )}
              </label>
            );
          })}
        </div>

        {error && (
          <div className="mt-4">
            <ErrorBanner message={error} />
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
          >
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

const NOUN: Record<Key, string> = {
  vehicles: 'vehicle',
  drivers: 'driver',
  dailycollections: 'collection',
  expenses: 'expense',
};

function rowLabel(kind: Key, r: Row) {
  switch (kind) {
    case 'vehicles':
      return r.registrationNumber;
    case 'drivers':
      return r.fullName;
    case 'dailycollections':
      return `the ${taka(r.amountCollected)} collection from ${day(r.collectionDate)}`;
    case 'expenses':
      return `the ${r.category} expense of ${taka(r.amount)} on ${day(r.expenseDate)}`;
  }
}

function ConfirmModal({
  kind,
  row,
  onClose,
  onDeleted,
}: {
  kind: Key;
  row: Row;
  onClose: () => void;
  onDeleted: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      await api(`/api/${kind}/${row.id}`, { method: 'DELETE' });
      await onDeleted();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while deleting.');
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/50 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={`Delete ${NOUN[kind]}`}
        className="w-full rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-2xl sm:p-6"
      >
        <h2 className="text-lg font-semibold text-stone-900">Delete {NOUN[kind]}?</h2>
        <p className="mt-2 text-sm text-stone-600">
          This permanently removes <span className="font-medium text-stone-900">{rowLabel(kind, row)}</span>. You can't undo it.
        </p>
        {error && (
          <div className="mt-4 space-y-2">
            <ErrorBanner message={error} />
            {(kind === 'vehicles' || kind === 'drivers') && (
              <p className="text-xs text-stone-500">
                If this {NOUN[kind]} has collections or expenses linked to it, delete those first.
              </p>
            )}
          </div>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onClose} disabled={busy} className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
            Cancel
          </button>
          <button
            onClick={confirm}
            disabled={busy}
            className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
          >
            {busy ? 'Deleting…' : `Delete ${NOUN[kind]}`}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────── page ───────────── */

export default function Page() {
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string>('');
  const [authChecked, setAuthChecked] = useState(false);
  const [receiptRow, setReceiptRow] = useState<Row | null>(null);

  const [tab, setTab] = useState<Tab>('overview');
  const [form, setForm] = useState<{ kind: Key; row: Row | null } | null>(null);
  const [del, setDel] = useState<{ kind: Key; row: Row } | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [data, setData] = useState<Record<Key, Row[]>>({
    vehicles: [],
    drivers: [],
    dailycollections: [],
    expenses: [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('garage_token');
    const savedRole = localStorage.getItem('garage_role') ?? '';
    if (savedToken) {
    setToken(savedToken);
    setRole(savedRole); 
    }
      setAuthChecked(true);
    }, []);

   const isAdmin = role === 'Admin';
   
   const load = useCallback(async () => {
    if (!localStorage.getItem('garage_token')) return;
    const results = await Promise.allSettled([
      api<Summary>('/api/dailycollections/summary'),
      ...KEYS.map((k) => api<Row[]>(`/api/${k}`)),
    ]);
    const errs: Record<string, string> = {};
    const [s, ...rest] = results;
    if (s.status === 'fulfilled') setSummary(s.value);
    else errs.summary = s.reason?.message ?? 'Could not load summary.';
    setData((prev) => {
      const next = { ...prev };
      rest.forEach((r, i) => {
        if (r.status === 'fulfilled') next[KEYS[i]] = Array.isArray(r.value) ? r.value : [];
        else errs[KEYS[i]] = r.reason?.message ?? `Could not load ${KEYS[i]}.`;
      });
      return next;
    });
    setErrors(errs);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (token) {
      setLoading(true);
      load();
    }
  }, [token, load]);

  function handleLogout() {
  localStorage.removeItem('garage_token');
  localStorage.removeItem('garage_user');
  localStorage.removeItem('garage_username');
  localStorage.removeItem('garage_role');
  setToken(null);
  setRole('');
}
  const ctx: Ctx = useMemo(() => {
    const v = new Map(data.vehicles.map((r) => [r.id, r.registrationNumber]));
    const d = new Map(data.drivers.map((r) => [r.id, r.fullName]));
    return {
      vehicle: (r) => r.vehicle?.registrationNumber ?? v.get(r.vehicleId) ?? (r.vehicleId ? `#${r.vehicleId}` : '—'),
      driver: (r) => r.driver?.fullName ?? d.get(r.driverId) ?? (r.driverId ? `#${r.driverId}` : '—'),
    };
  }, [data.vehicles, data.drivers]);

  if (!authChecked) return null;
  if (!token) {
  return (
    <LoginScreen
      onLoginSuccess={(newToken, _user, newRole) => {
        setToken(newToken);
        setRole(newRole);
      }}
    />
  );
}
  const fmt = (n?: number) => (loading || !summary ? null : taka(n));
  const net = summary?.netBalance ?? 0;
  const errorList = Object.values(errors);

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900">
      <header className="bg-emerald-950 text-white print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
                    <div className="flex items-center gap-3">
            <Logo size={42} className="text-amber-400" />
            <div>
              <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Auto-Rickshaw Garage</h1>
              <p className="text-sm text-emerald-200">Fleet, drivers and daily cash at a glance</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setLoading(true);
                load();
              }}
              className="rounded-lg border border-emerald-700 px-3 py-1.5 text-sm text-emerald-50 hover:bg-emerald-900"
            >
              Refresh
            </button>
            <button
              onClick={handleLogout}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-medium text-stone-950 hover:bg-amber-400"
            >
              Logout
            </button>
          </div>
        </div>
        <nav className="mx-auto max-w-6xl overflow-x-auto px-4 sm:px-6" aria-label="Sections">
          <div role="tablist" className="flex gap-1">
   {TABS.filter((t) => t.id !== 'users' || isAdmin).map((t) => (


              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                  tab === t.id
                    ? 'border-amber-400 text-white'
                    : 'border-transparent text-emerald-200 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main className={`mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 ${receiptRow ? "print:hidden" : ""}`}>

        {errorList.length > 0 && (
          <ErrorBanner
            message={errorList[0] + (errorList.length > 1 ? ` (${errorList.length - 1} more request(s) also failed.)` : '')}
            onRetry={() => {
              setLoading(true);
              load();
            }}
          />
        )}

        {/* Summary cards: always visible so the day's numbers stay in view */}
        <section aria-label="Today's summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 print:hidden">
          <Stat label="Net balance today" value={fmt(net)} tone={net < 0 ? 'neg' : 'lead'} />
          <Stat label="Today's collection" value={fmt(summary?.todayCollection)} />
          <Stat label="Today's expense" value={fmt(summary?.todayExpense)} />
          <Stat label="Vehicles" value={loading || !summary ? null : nf.format(summary.totalVehicles)} />
          <Stat label="Drivers" value={loading || !summary ? null : nf.format(summary.totalDrivers)} />
        </section>

        {tab === 'users' ? (
           <UsersTab />
          ) : tab === 'dues' ? (
             <DriverDuesTab />
        ) : tab === 'reports' ? (
          <ReportsTab />
        ) : tab === 'overview' ? (

          <div className="grid gap-6 lg:grid-cols-2">
            {(['dailycollections', 'expenses'] as Key[]).map((k) => (
              <section key={k} className="overflow-hidden rounded-xl border border-stone-200 bg-white">
                <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
                  <h2 className="font-semibold">Latest {ENT[k].title.toLowerCase()}</h2>
                  <button onClick={() => setTab(k)} className="text-sm font-medium text-emerald-800 hover:underline">
                    View all
                  </button>
                </div>
                {errors[k] ? (
                  <p className="px-4 py-6 text-sm text-red-700">{errors[k]}</p>
                ) : (
                  <DataTable
                    kind={k}
                    rows={data[k]}
                    loading={loading}
                    ctx={ctx}
                    limit={5}
                    onAdd={() => setForm({ kind: k, row: null })}
                    onEdit={(r) => setForm({ kind: k, row: r })}
                    onDelete={(r) => setDel({ kind: k, row: r })}
                    onReceipt={(r) => setReceiptRow(r)}
                  />
                )}
              </section>
            ))}
          </div>
        ) : (
          <section className="overflow-hidden rounded-xl border border-stone-200 bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3">
              <h2 className="font-semibold">
                {ENT[tab].title}
                {!loading && <span className="ml-2 text-sm font-normal text-stone-500">{data[tab].length}</span>}
              </h2>
              <button
                onClick={() => setForm({ kind: tab, row: null })}
                className="rounded-lg bg-emerald-800 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-900"
              >
                {ENT[tab].add}
              </button>
            </div>
            {errors[tab] ? (
              <p className="px-4 py-8 text-sm text-red-700">{errors[tab]}</p>
            ) : (
              <DataTable
                kind={tab}
                rows={data[tab]}
                loading={loading}
                ctx={ctx}
                onAdd={() => setForm({ kind: tab, row: null })}
                onEdit={(r) => setForm({ kind: tab, row: r })}
                onDelete={(r) => setDel({ kind: tab, row: r })}
                onReceipt={(r) => setReceiptRow(r)}
              />
            )}
          </section>
        )}
      </main>

      {form && (
        <FormModal
          key={`${form.kind}-${form.row?.id ?? 'new'}`}
          kind={form.kind}
          editing={form.row}
          data={data}
          onClose={() => setForm(null)}
          onSaved={load}
        />
      )}
            {del && <ConfirmModal kind={del.kind} row={del.row} onClose={() => setDel(null)} onDeleted={load} />}
      {receiptRow && (
        <ReceiptModal
          row={receiptRow}
          vehicleNumber={ctx.vehicle(receiptRow)}
          driverName={ctx.driver(receiptRow)}
          onClose={() => setReceiptRow(null)}
        />
      )}
    </div>
  );
}



