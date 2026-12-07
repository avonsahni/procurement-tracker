"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthContext";
import ChangePassword from "@/components/ChangePassword";
import { LogoMark } from "@/components/Logo";
import SiteFooter from "@/components/SiteFooter";
import { apiFetch } from "@/lib/apiFetch";
import {
  ArrowLeft, User, Mail, Briefcase, Shield, KeyRound,
  Check, Loader2, AlertTriangle,
} from "lucide-react";

export default function ProfilePanel({ onBack }: { onBack: () => void }) {
  const { user, refreshUser } = useAuth();

  const [fullName, setFullName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/profile", { headers: { "X-Requested-With": "fetch" }, credentials: "same-origin" })
      .then(r => r.json())
      .then(d => {
        setFullName(d.fullName || "");
        setJobTitle(d.jobTitle || "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError("");
    if (!fullName.trim()) { setError("Name cannot be empty."); return; }
    setSaving(true);
    setSaved(false);
    try {
      const res = await apiFetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: fullName.trim(), jobTitle: jobTitle.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Could not save profile.");
      setSaved(true);
      await refreshUser();
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const initial = (fullName || user?.fullName || "?").charAt(0).toUpperCase();
  const roleLabel = user?.role === "admin" ? "Admin" : user?.canEdit ? "Editor" : "Viewer";

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top bar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4 sticky top-0 z-10">
        <button onClick={onBack} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 transition">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>
        <div className="h-5 w-px bg-slate-200" />
        <div className="flex items-center gap-2.5">
          <a href="/" className="hover:opacity-80 transition" title="Home"><LogoMark size={28} /></a>
          <span className="text-sm font-semibold text-slate-900">My Profile</span>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-6 sm:p-8">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Identity header */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-blue-600 text-white flex items-center justify-center text-2xl font-semibold flex-shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold text-slate-900 truncate">{fullName || user?.fullName}</h1>
              <p className="text-sm text-slate-500 truncate">{user?.username}</p>
              <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-violet-50 text-violet-700 border border-violet-200">
                  <Shield className="w-2.5 h-2.5" /> {roleLabel}
                </span>
                {user?.canEdit && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Can Edit
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Profile details */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-1 flex items-center gap-2">
              <User className="w-4 h-4 text-blue-600" /> Profile Details
            </h2>
            <p className="text-sm text-slate-500 mb-5">Your name and job title, shown across the app.</p>

            {loading ? (
              <div className="flex items-center justify-center h-32"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
            ) : (
              <form onSubmit={handleSave} className="space-y-4">
                {error && (
                  <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm border border-red-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-sm text-slate-900 placeholder-slate-400 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">Job Title</label>
                  <div className="relative">
                    <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      value={jobTitle}
                      onChange={e => setJobTitle(e.target.value)}
                      placeholder="e.g. Procurement Manager"
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-sm text-slate-900 placeholder-slate-400 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      value={user?.username || ""}
                      disabled
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-500 cursor-not-allowed"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">Email can&apos;t be changed here — contact your administrator.</p>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <User className="w-4 h-4" />}
                  {saving ? "Saving…" : saved ? "Saved!" : "Save Profile"}
                </button>
              </form>
            )}
          </div>

          {/* Change password */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-1 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-blue-600" /> Change Password
            </h2>
            <p className="text-sm text-slate-500 mb-5">Update the password you use to sign in.</p>
            <ChangePassword />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
