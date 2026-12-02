'use client';

import { useCallback, useEffect, useState } from 'react';

const API_URL = `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5274'}/api/users`;

const ROLES = ['Admin', 'Manager', 'Accountant'] as const;
type Role = (typeof ROLES)[number];

interface AppUser {
  id: number;
  username: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt?: string;
}

interface NewUserForm {
  username: string;
  fullName: string;
  password: string;
  role: Role;
}

const emptyForm: NewUserForm = {
  username: '',
  fullName: '',
  password: '',
  role: 'Manager',
};

export default function UsersTab() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<NewUserForm>(emptyForm);

  // Name of the logged-in user, used to stop admins from locking themselves out.
  const [currentUser, setCurrentUser] = useState('');

  const authHeaders = useCallback((): HeadersInit => {
    const token = localStorage.getItem('garage_token') ?? '';
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  }, []);

  // Turns a failed response into a readable message.
  const readError = async (res: Response, fallback: string) => {
    if (res.status === 401) return 'Your session has expired. Please sign in again.';
    if (res.status === 403) return 'Only administrators can manage users.';
    try {
      const body = await res.json();
      if (typeof body === 'string') return body;
      if (body?.message) return body.message as string;
      if (body?.title) return body.title as string;
    } catch {
      /* body was not JSON */
    }
    return `${fallback} (HTTP ${res.status})`;
  };

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(API_URL, { headers: authHeaders() });
      if (!res.ok) throw new Error(await readError(res, 'Could not load users'));
      setUsers(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    setCurrentUser(localStorage.getItem('garage_username') ?? '');
    loadUsers();
  }, [loadUsers]);

  const flash = (message: string) => {
    setSuccess(message);
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleCreate = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          username: form.username.trim(),
          fullName: form.fullName.trim(),
          password: form.password,
          role: form.role,
        }),
      });
      if (!res.ok) throw new Error(await readError(res, 'Could not create user'));
      setForm(emptyForm);
      setShowForm(false);
      flash('User created.');
      await loadUsers();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the server.');
    } finally {
      setSaving(false);
    }
  };

  // PUT sends the full editable shape of the user with the changed fields applied.
  const updateUser = async (user: AppUser, changes: Partial<AppUser>, message: string) => {
    setBusyId(user.id);
    setError('');
    try {
      const updated = { ...user, ...changes };
      const res = await fetch(`${API_URL}/${user.id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          fullName: updated.fullName,
          role: updated.role,
          isActive: updated.isActive,
        }),
      });
      if (!res.ok) throw new Error(await readError(res, 'Could not update user'));
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
      flash(message);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the server.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (user: AppUser) => {
    if (!window.confirm(`Delete user "${user.username}"? This cannot be undone.`)) return;
    setBusyId(user.id);
    setError('');
    try {
      const res = await fetch(`${API_URL}/${user.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(await readError(res, 'Could not delete user'));
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      flash('User deleted.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the server.');
    } finally {
      setBusyId(null);
    }
  };

  const inputClass =
    'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Users</h2>
          <p className="text-sm text-gray-500">
            Control who can sign in and what they can do.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowForm((v) => !v);
            setError('');
          }}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'Add user'}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="rounded-md border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-700">
          {success}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="grid gap-4 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-2"
        >
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">Username</span>
            <input
              required
              minLength={3}
              autoComplete="off"
              className={inputClass}
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">Full name</span>
            <input
              required
              className={inputClass}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">Password</span>
            <input
              required
              type="password"
              autoComplete="new-password"
              className={inputClass}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">Role</span>
            <select
              className={inputClass}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Creating…' : 'Create user'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50 text-left text-gray-600">
            <tr>
              <th className="px-4 py-3 font-medium">Username</th>
              <th className="px-4 py-3 font-medium">Full name</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                  Loading users…
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                  No users yet. Use “Add user” to create the first one.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isSelf = u.username === currentUser;
                const busy = busyId === u.id;
                return (
                  <tr key={u.id} className={u.isActive ? '' : 'bg-gray-50 text-gray-400'}>
                    <td className="px-4 py-3 font-medium">
                      {u.username}
                      {isSelf && <span className="ml-2 text-xs text-gray-400">(you)</span>}
                    </td>
                    <td className="px-4 py-3">{u.fullName}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Role for ${u.username}`}
                        value={u.role}
                        disabled={busy || isSelf}
                        title={isSelf ? 'You cannot change your own role' : undefined}
                        onChange={(e) =>
                          updateUser(u, { role: e.target.value as Role }, `${u.username} is now ${e.target.value}.`)
                        }
                        className="rounded-md border border-gray-300 px-2 py-1 text-sm disabled:bg-gray-100"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          u.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          disabled={busy || isSelf}
                          title={isSelf ? 'You cannot deactivate your own account' : undefined}
                          onClick={() =>
                            updateUser(
                              u,
                              { isActive: !u.isActive },
                              u.isActive ? `${u.username} deactivated.` : `${u.username} activated.`
                            )
                          }
                          className="text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-gray-300 disabled:no-underline"
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          disabled={busy || isSelf}
                          title={isSelf ? 'You cannot delete your own account' : undefined}
                          onClick={() => handleDelete(u)}
                          className="text-red-600 hover:underline disabled:cursor-not-allowed disabled:text-gray-300 disabled:no-underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
