"use client";

import { useState } from "react";
import { Lock, Eye, EyeOff, CheckCircle2, AlertTriangle, KeyRound } from "lucide-react";
import { apiFetch } from "@/lib/apiFetch";

export default function ChangePassword({ onDone }: { onDone?: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError("");

    if (next.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (next !== confirm) {
      setError("New password and confirmation do not match.");
      return;
    }
    if (next === current) {
      setError("New password must be different from the current one.");
      return;
    }

    setSaving(true);
    try {
      const res = await apiFetch("/api/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Could not change password.");
      setDone(true);
      setCurrent(""); setNext(""); setConfirm("");
      onDone?.();
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
        <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-emerald-600" />
        <div>
          <p className="font-semibold">Password updated</p>
          <p className="text-xs text-emerald-700 mt-0.5">
            Your new password is active. Use it the next time you sign in.
          </p>
          <button
            type="button"
            onClick={() => setDone(false)}
            className="mt-2 text-xs font-medium text-emerald-700 underline hover:text-emerald-900"
          >
            Change it again
          </button>
        </div>
      </div>
    );
  }

  const inputType = show ? "text" : "password";
  const fieldClass =
    "w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-sm text-slate-900 placeholder-slate-400 transition";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm border border-red-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1.5">Current Password</label>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            required
            type={inputType}
            value={current}
            onChange={e => setCurrent(e.target.value)}
            placeholder="Your current password"
            className={fieldClass}
            autoComplete="current-password"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1.5">New Password</label>
        <div className="relative">
          <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            required
            type={inputType}
            value={next}
            onChange={e => setNext(e.target.value)}
            placeholder="Min 8 characters"
            minLength={8}
            className={fieldClass}
            autoComplete="new-password"
          />
          <button
            type="button"
            onClick={() => setShow(v => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            title={show ? "Hide passwords" : "Show passwords"}
          >
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1.5">Confirm New Password</label>
        <div className="relative">
          <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            required
            type={inputType}
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            placeholder="Re-enter new password"
            minLength={8}
            className={fieldClass}
            autoComplete="new-password"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {saving ? "Updating…" : "Update Password"}
      </button>
    </form>
  );
}
