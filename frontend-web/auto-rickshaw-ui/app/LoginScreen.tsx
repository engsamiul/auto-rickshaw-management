"use client";

import { useState } from "react";
import Logo from "./Logo";


const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5274";

type Props = {
  onLoginSuccess: (token: string, username: string, role: string) => void;
};

export default function LoginScreen({ onLoginSuccess }: Props) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("Admin123!");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Invalid username or password");
      }

      localStorage.setItem("garage_token", data.token);
      localStorage.setItem("garage_username", data.username);
      localStorage.setItem("garage_role", data.role ?? "Admin");
      onLoginSuccess(data.token, data.username, data.role ?? "Admin");
     
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100 p-4">
     <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex justify-center">
        <Logo size={64} className="text-emerald-700" />
      </div>
   <h1 className="text-xl font-bold text-stone-900">Auto-Rickshaw Garage</h1>
        <p className="mt-1 text-sm text-stone-500">Sign in to manage fleet & accounts</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-800 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
