"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Users, Settings, Tag, Shield, BarChart3,
  Plus, Trash2, X, RefreshCw, Edit2, Crown, Eye,
  Building2, Palette, AlertTriangle, Check, Search,
  ChevronRight, Loader2, Globe, Key, UserPlus, Lock,
  Download, FileSpreadsheet, Package, Layers, Receipt, Activity,
  Clock, FolderOpen, UserCheck, UserMinus, Database, Zap,
  TrendingUp, TrendingDown, CreditCard, MessageSquare, ClipboardList, Mail,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import {
  getUsers, addUser, updateUser, deleteUser, updateCompanyInfo,
  fetchProjects, addProject, deleteProject, updateProject,
  UserAccount, CompanyInfo, NewProjectInput,
} from "@/lib/store";
import { CURRENCY_LABELS, formatCurrency } from "@/lib/types";
import { LogoMark } from "@/components/Logo";
import HelpButton from "@/components/HelpButton";
import SiteFooter from "@/components/SiteFooter";
import ChangePassword from "@/components/ChangePassword";

const API = (path: string, opts?: RequestInit) => {
  const headers = new Headers(opts?.headers);
  headers.set('X-Requested-With', 'fetch');
  return fetch(path, { ...opts, headers }).then(r => r.json());
};

// ─────────────────────── small sub-components ───────────────────────

function NavItem({
  icon: Icon, label, active, onClick,
}: { icon: any; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
        active
          ? "bg-blue-50 text-blue-700 border border-blue-200"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      <Icon className="w-4 h-4 flex-shrink-0" />
      {label}
    </button>
  );
}

function StatCard({ label, value, sub, color = "blue" }: { label: string; value: string | number; sub?: string; color?: string }) {
  const colors: Record<string, string> = {
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    violet: "bg-violet-50 border-violet-200 text-violet-700",
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-700",
    amber: "bg-amber-50 border-amber-200 text-amber-700",
  };
  return (
    <div className={`rounded-xl border p-5 ${colors[color]}`}>
      <p className="text-xs font-medium uppercase tracking-wide opacity-70 mb-1">{label}</p>
      <p className="text-3xl font-bold">{value}</p>
      {sub && <p className="text-xs opacity-60 mt-1">{sub}</p>}
    </div>
  );
}

function Toggle({ on, onChange, disabled }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`w-10 h-5 rounded-full p-0.5 transition flex-shrink-0 ${on ? "bg-blue-600" : "bg-slate-300"} ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform ${on ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

// ─────────────────────── sections ───────────────────────

function OverviewSection({ users, orgName }: { users: UserAccount[]; orgName: string }) {
  const admins  = users.filter(u => u.role === "admin").length;
  const members = users.filter(u => u.role === "user").length;
  const viewers = users.filter(u => u.role === "viewer").length;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 mb-1">Organisation Overview</h2>
        <p className="text-sm text-slate-500">{orgName}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Users"   value={users.length} color="blue"    sub="in this org" />
        <StatCard label="Admins"        value={admins}       color="violet"   sub="full control" />
        <StatCard label="Users"         value={members}      color="emerald"  sub="edit, no project create" />
        <StatCard label="Viewers"       value={viewers}      color="amber"    sub="read-only access" />
      </div>

      {/* Plan validity */}
      <PlanValidityCard />

      {/* Storage usage */}
      <StorageUsageCard />

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">User Breakdown</h3>
        <div className="space-y-2">
          {users.map(u => (
            <div key={u.id} className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white flex-shrink-0 ${u.role === "admin" ? "bg-violet-600" : u.role === "user" ? "bg-blue-500" : "bg-slate-400"}`}>
                {u.fullName?.charAt(0)?.toUpperCase() ?? "?"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{u.fullName}</p>
                <p className="text-xs text-slate-500 truncate">{u.username}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ring-1 ${
                u.role === "admin"  ? "bg-violet-50 text-violet-700 ring-violet-200" :
                u.role === "user"   ? "bg-blue-50 text-blue-700 ring-blue-200" :
                                     "bg-slate-100 text-slate-500 ring-slate-200"
              }`}>
                {u.role === "admin" ? "Admin" : u.role === "user" ? "User" : "Viewer"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const PLAN_LABELS: Record<string, string> = { trial: 'Trial', starter: 'Starter', pro: 'Pro', enterprise: 'Enterprise' };
const PLAN_COLORS: Record<string, string> = {
  trial:      'bg-slate-100 text-slate-600 border-slate-200',
  starter:    'bg-blue-50 text-blue-700 border-blue-200',
  pro:        'bg-violet-50 text-violet-700 border-violet-200',
  enterprise: 'bg-amber-50 text-amber-700 border-amber-200',
};

function PlanUsageCard({ userCount }: { userCount: number }) {
  const { user } = useAuth();
  const plan = user?.orgPlan ?? 'trial';

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4">
      <div className="flex items-center gap-3">
        <Users className="w-5 h-5 flex-shrink-0 text-slate-400" />
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-slate-800">{userCount} team member{userCount !== 1 ? 's' : ''}</p>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${PLAN_COLORS[plan]}`}>
              {PLAN_LABELS[plan]}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Billed per user — add as many as you need</p>
        </div>
      </div>
    </div>
  );
}


function PlanValidityCard() {
  const { user } = useAuth();
  const plan   = user?.orgPlan   ?? 'trial';
  const status = user?.orgStatus ?? 'trial';
  const expiryStr = user?.trialEndsAt ?? null;
  const [contactFlash, setContactFlash] = useState(false);
  const showContactMsg = () => { setContactFlash(true); setTimeout(() => setContactFlash(false), 5000); };
  const fmtExpiry = (s: string) =>
    new Date(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const daysLeft = expiryStr
    ? Math.ceil((new Date(expiryStr).getTime() - Date.now()) / 86_400_000)
    : null;

  const expired = daysLeft !== null && daysLeft < 0;
  const urgent  = !expired && daysLeft !== null && daysLeft <= 7;

  const canUpgrade = plan === 'trial' || plan === 'starter' || status === 'canceled';

  const STATUS_COLORS: Record<string, string> = {
    trial:    'bg-slate-100 text-slate-600 border-slate-200',
    active:   'bg-emerald-50 text-emerald-700 border-emerald-200',
    paused:   'bg-amber-50 text-amber-700 border-amber-200',
    canceled: 'bg-red-50 text-red-700 border-red-200',
  };

  return (
    <>
      <div className={`rounded-xl border px-5 py-4 ${expired ? 'bg-red-50 border-red-200' : urgent ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Shield className={`w-5 h-5 flex-shrink-0 ${expired ? 'text-red-500' : urgent ? 'text-amber-500' : 'text-slate-400'}`} />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold text-slate-800">Subscription</p>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${PLAN_COLORS[plan]}`}>
                  {PLAN_LABELS[plan]}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${STATUS_COLORS[status] ?? STATUS_COLORS['trial']}`}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </span>
              </div>
              {expiryStr ? (
                <p className={`text-xs mt-0.5 ${expired ? 'text-red-600 font-semibold' : urgent ? 'text-amber-600 font-medium' : 'text-slate-500'}`}>
                  {expired
                    ? `Expired ${fmtExpiry(expiryStr)} — renew below`
                    : `Valid until ${fmtExpiry(expiryStr)} · ${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining`}
                </p>
              ) : (
                <p className="text-xs text-slate-400 mt-0.5">No expiry date set</p>
              )}
            </div>
          </div>
          {canUpgrade && (
            <button
              onClick={showContactMsg}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition flex-shrink-0"
            >
              <CreditCard className="w-3.5 h-3.5" />
              {plan === 'trial' || status === 'canceled' ? 'Subscribe' : 'Upgrade Plan'}
            </button>
          )}
        </div>
      </div>
      {contactFlash && (
        <div className="mt-3 flex items-center gap-2 px-4 py-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-sm">
          <Mail className="w-4 h-4 flex-shrink-0 text-blue-500" />
          <span>Contact ProcureTrack to activate or upgrade — <a href="mailto:admin@procuretrack.in" className="font-semibold underline">admin@procuretrack.in</a></span>
        </div>
      )}
    </>
  );
}

function StorageUsageCard() {
  const [data, setData] = useState<{
    usedBytes: number; limitBytes: number; remainingBytes: number;
    pct: number; usedLabel: string; limitLabel: string; remainingLabel: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/storage/usage', {
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'fetch' },
    })
      .then(r => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) return null;

  const nearLimit = data.pct >= 80;
  const atLimit   = data.pct >= 100;

  return (
    <div className={`rounded-xl border px-5 py-4 ${atLimit ? 'bg-red-50 border-red-200' : nearLimit ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Database className={`w-5 h-5 flex-shrink-0 ${atLimit ? 'text-red-500' : nearLimit ? 'text-amber-500' : 'text-slate-400'}`} />
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-slate-800">
                {data.usedLabel} / {data.limitLabel} storage used
              </p>
              {atLimit && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide bg-red-100 text-red-700 border-red-200">
                  Full
                </span>
              )}
            </div>
            <p className={`text-xs mt-0.5 ${atLimit ? 'text-red-600 font-medium' : nearLimit ? 'text-amber-600' : 'text-slate-500'}`}>
              {atLimit
                ? 'Storage limit reached — no further uploads allowed'
                : `${data.remainingLabel} remaining (${data.pct}% used)`}
            </p>
          </div>
        </div>
        {(atLimit || nearLimit) && (
          <span className="text-xs text-blue-600 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Contact support to expand
          </span>
        )}
      </div>

      <div className="mt-3">
        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${atLimit ? 'bg-red-500' : nearLimit ? 'bg-amber-500' : 'bg-blue-500'}`}
            style={{ width: `${data.pct}%` }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[10px] text-slate-400">0</span>
          <span className="text-[10px] text-slate-400">{data.limitLabel} max</span>
        </div>
      </div>
    </div>
  );
}

function UsersSection({ users, onRefresh, onUserAdded }: { users: UserAccount[]; onRefresh: () => void; onUserAdded: (u: UserAccount) => void }) {
  const { user: me } = useAuth();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "admin" | "user" | "viewer">("all");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "user" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [seatInfo, setSeatInfo] = useState<{ seatCount: number | null; memberCount: number } | null>(null);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [editForm, setEditForm] = useState({ fullName: "", email: "", password: "" });
  const [editSaving, setEditSaving] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [editError, setEditError] = useState("");

  useEffect(() => {
    fetch('/api/org/seats', { headers: { 'X-Requested-With': 'fetch' } })
      .then(r => r.json())
      .then(d => { if (d.seatCount !== undefined) setSeatInfo(d); })
      .catch(() => {});
  }, [users.length]);

  const openEdit = (u: UserAccount) => {
    setEditingUser(u);
    setEditForm({ fullName: u.fullName, email: u.username, password: "" });
    setEditError("");
  };

  const handleSaveEdit = async () => {
    if (!editingUser || editSaving) return;
    if (editForm.password && editForm.password.length < 8) { setEditError("Password must be at least 8 characters"); return; }
    setEditSaving(true); setEditError("");
    try {
      const updates: Record<string, any> = {};
      if (editForm.fullName !== editingUser.fullName) updates.fullName = editForm.fullName;
      if (editForm.email !== editingUser.username) updates.email = editForm.email;
      if (editForm.password) updates.password = editForm.password;
      if (Object.keys(updates).length === 0) { setEditingUser(null); return; }
      await updateUser(editingUser.id, updates);
      onRefresh();
      setEditingUser(null);
    } catch (e: any) {
      setEditError(e.message || "Failed to update user");
    } finally {
      setEditSaving(false);
    }
  };

  const filtered = users.filter(u => {
    const matchesFilter = filter === "all" || u.role === filter;
    const matchesSearch = !search ||
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleAdd = async () => {
    if (saving) return;
    if (!form.email || !form.password) { setError("Email and password required"); return; }
    if (form.password.length < 8) { setError("Password must be at least 8 characters"); return; }
    setSaving(true); setError("");
    try {
      const created = await addUser({ username: form.email, fullName: form.fullName, password: form.password, role: form.role as "admin" | "user" | "viewer", canEdit: form.role !== "viewer" });
      setForm({ fullName: "", email: "", password: "", role: "user" });
      setShowAdd(false);
      onUserAdded(created);
    } catch (e: any) {
      setError(e.message || "Failed to create user");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (busyUserId) return;
    if (!confirm("Remove this user from the organisation? This cannot be undone.")) return;
    setBusyUserId(id);
    try {
      await deleteUser(id);
      onRefresh();
    } catch (e: any) {
      alert(e.message || "Delete failed");
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRoleChange = async (u: UserAccount, newRole: "admin" | "user" | "viewer") => {
    if (busyUserId) return;
    setBusyUserId(u.id);
    try {
      await updateUser(u.id, { role: newRole });
      onRefresh();
    } catch (e: any) { alert(e.message); }
    finally { setBusyUserId(null); }
  };

  const atSeatLimit = seatInfo !== null && seatInfo.seatCount !== null && users.length >= seatInfo.seatCount;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">User Management</h2>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <p className="text-sm text-slate-500">{users.length} account{users.length !== 1 ? "s" : ""} in this organisation</p>
            {seatInfo?.seatCount !== null && seatInfo?.seatCount !== undefined && (
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
                atSeatLimit
                  ? "bg-red-50 text-red-700 border-red-200"
                  : users.length >= (seatInfo.seatCount ?? 0) * 0.8
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-slate-100 text-slate-600 border-slate-200"
              }`}>
                {users.length} / {seatInfo.seatCount} seats
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => { if (atSeatLimit) return; setShowAdd(true); setError(""); }}
          disabled={atSeatLimit}
          title={atSeatLimit ? `Seat limit reached (${users.length}/${seatInfo?.seatCount}). Upgrade your subscription to add more users.` : undefined}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            atSeatLimit
              ? "bg-slate-200 text-slate-400 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-700 text-white"
          }`}
        >
          <UserPlus className="w-4 h-4" /> New User
        </button>
      </div>

      {/* Seat limit warning */}
      {atSeatLimit && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-red-700">
            <span className="font-semibold">Seat limit reached</span> — your plan allows {seatInfo?.seatCount} seat{seatInfo?.seatCount !== 1 ? 's' : ''} and all are in use.
            Go to <strong>Subscription</strong> to purchase more seats.
          </div>
        </div>
      )}

      {/* Plan usage */}
      <PlanUsageCard userCount={users.length} />

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search users…"
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
        </div>
        {(["all", "admin", "user", "viewer"] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${filter === f ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}
          >
            {f === "all" ? "All" : f === "admin" ? "Admins" : f === "user" ? "Users" : "Viewers"}
          </button>
        ))}
      </div>

      {/* Add user form */}
      {showAdd && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-semibold text-blue-900 flex items-center gap-2"><UserPlus className="w-4 h-4" /> Add New User</h3>
            <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
          </div>
          {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} placeholder="Full Name" className="px-3 py-2 border border-blue-200 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500/30" />
            <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Email address" type="email" className="px-3 py-2 border border-blue-200 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500/30" />
            <input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Password (min 8 chars)" type="password" className="px-3 py-2 border border-blue-200 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500/30" />
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="px-3 py-2 border border-blue-200 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500/30">
              <option value="user">User — edit, add, delete (no project create/delete)</option>
              <option value="admin">Admin — full control including projects</option>
              <option value="viewer">Viewer — read only</option>
            </select>
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={handleAdd} disabled={saving} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {saving ? "Creating…" : "Create User"}
            </button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm hover:bg-white transition">Cancel</button>
          </div>
        </div>
      )}

      {/* Edit user modal */}
      {editingUser && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={() => !editSaving && setEditingUser(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Edit User — {editingUser.fullName}</h3>
              <button onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
                <input value={editForm.fullName} onChange={e => setEditForm(f => ({ ...f, fullName: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Email (login)</label>
                <input type="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">New Password <span className="text-slate-400 font-normal">(leave blank to keep current)</span></label>
                <input type="password" value={editForm.password} onChange={e => setEditForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="Min 8 characters"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
            </div>
            {editError && <p className="text-xs text-red-600">{editError}</p>}
            <div className="flex gap-2 justify-end pt-1">
              <button onClick={() => setEditingUser(null)} disabled={editSaving} className="px-4 py-2 text-sm border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition">Cancel</button>
              <button onClick={handleSaveEdit} disabled={editSaving} className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-60">
                {editSaving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">User</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Role</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Permissions</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr><td colSpan={4} className="text-center py-10 text-slate-400 text-sm">No users found</td></tr>
            ) : filtered.map(u => {
              const isMe = u.id === me?.id;
              return (
                <tr key={u.id} className="hover:bg-slate-50 transition">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold text-white flex-shrink-0 ${u.role === "admin" ? "bg-blue-600" : "bg-slate-400"}`}>
                        {u.fullName?.charAt(0)?.toUpperCase() ?? "?"}
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{u.fullName} {isMe && <span className="text-xs text-slate-400 font-normal">(you)</span>}</p>
                        <p className="text-xs text-slate-500">{u.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ring-1 ${
                      u.role === "admin"  ? "bg-violet-50 text-violet-700 ring-violet-200" :
                      u.role === "user"   ? "bg-blue-50 text-blue-700 ring-blue-200" :
                                           "bg-slate-100 text-slate-500 ring-slate-200"
                    }`}>
                      {u.role === "admin" ? <Crown className="w-3 h-3" /> : u.role === "user" ? <Edit2 className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      {u.role === "admin" ? "Admin" : u.role === "user" ? "User" : "Viewer"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    {isMe ? (
                      <span className="text-xs text-slate-400 italic">own account</span>
                    ) : (
                      <select
                        value={u.role}
                        disabled={busyUserId === u.id}
                        onChange={e => handleRoleChange(u, e.target.value as "admin" | "user" | "viewer")}
                        className="px-2 py-1 border border-slate-200 rounded-lg text-xs bg-white outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50"
                      >
                        <option value="admin">Admin — full control</option>
                        <option value="user">User — edit, no project create</option>
                        <option value="viewer">Viewer — read only</option>
                      </select>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {!isMe && (
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(u)}
                          className="p-1.5 text-slate-300 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition"
                          title="Edit user"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(u.id)}
                          disabled={busyUserId === u.id}
                          className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition disabled:opacity-50"
                          title="Remove user"
                        >
                          {busyUserId === u.id
                            ? <span className="block w-4 h-4 border-2 border-slate-200 border-t-red-500 rounded-full animate-spin" />
                            : <Trash2 className="w-4 h-4" />}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </div>

      {/* Permission guide */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: Crown, color: "violet", title: "Admin", desc: "Full control — create/delete projects, manage users, settings, and all packages" },
          { icon: Edit2, color: "blue",   title: "User",  desc: "Edit, add and delete packages, vendors, documents and remarks — cannot create or delete projects" },
          { icon: Eye,   color: "slate",  title: "Viewer", desc: "Read-only access throughout the entire app" },
        ].map(({ icon: Icon, color, title, desc }) => (
          <div key={title} className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex gap-3">
            <Icon className={`w-5 h-5 flex-shrink-0 text-${color}-500 mt-0.5`} />
            <div>
              <p className="text-sm font-semibold text-slate-800">{title}</p>
              <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BrandingSection({ onSaved }: { onSaved: () => void }) {
  const [form, setForm] = useState<CompanyInfo>({ name: "", tagline: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/company").then(r => r.json()).then(d => {
      setForm({ name: d.name || "", tagline: d.tagline || "", contactEmail: d.contactEmail || "", primaryColor: d.primaryColor || "", defaultCurrency: d.defaultCurrency || "INR" });
      setLoading(false);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true); setSaved(false);
    try {
      await updateCompanyInfo(form);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      onSaved();
    } finally { setSaving(false); }
  };

  if (loading) return <div className="flex items-center justify-center h-48"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>;

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Company Branding</h2>
        <p className="text-sm text-slate-500 mt-0.5">Displayed on the login page and throughout the app — shared across your organisation.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Company Name</label>
          <input
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            placeholder="Acme Construction Ltd"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Tagline</label>
          <input
            value={form.tagline}
            onChange={e => setForm({ ...form, tagline: e.target.value })}
            className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            placeholder="Enterprise Source of Truth"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Contact Email</label>
          <input
            value={form.contactEmail || ""}
            onChange={e => setForm({ ...form, contactEmail: e.target.value })}
            type="email"
            className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            placeholder="admin@company.com"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Default Currency</label>
          <select
            value={form.defaultCurrency || "INR"}
            onChange={e => setForm({ ...form, defaultCurrency: e.target.value })}
            className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          >
            {(Object.entries(CURRENCY_LABELS) as [string, string][]).map(([code, label]) => (
              <option key={code} value={code}>{label}</option>
            ))}
          </select>
          <p className="text-xs text-slate-400 mt-1">Used as the default when creating new packages. Can be overridden per package.</p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50 mt-2"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
          {saving ? "Saving…" : saved ? "Saved!" : "Save Branding"}
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
        <p className="font-medium mb-1">🔒 Org-wide setting</p>
        <p className="text-xs text-blue-700">This branding applies to every user in your organisation. Changes are reflected immediately after the next page load.</p>
      </div>
    </div>
  );
}

interface OrgDetailsForm {
  contact_name: string;
  contact_title: string;
  contact_email: string;
  phone: string;
  org_type: string;
  website: string;
  address_line1: string;
  city: string;
  state_region: string;
  country: string;
}

const EMPTY_ORG_DETAILS: OrgDetailsForm = {
  contact_name: "", contact_title: "", contact_email: "", phone: "", org_type: "",
  website: "", address_line1: "", city: "", state_region: "", country: "",
};

const ORG_DETAIL_FIELDS: { key: keyof OrgDetailsForm; label: string; placeholder: string; type?: string; full?: boolean }[] = [
  { key: "contact_name",  label: "Contact Name",   placeholder: "Jane Doe" },
  { key: "contact_title", label: "Contact Title",  placeholder: "Procurement Manager" },
  { key: "contact_email", label: "Contact Email",  placeholder: "jane@company.com", type: "email" },
  { key: "phone",         label: "Phone",          placeholder: "+91 98765 43210" },
  { key: "org_type",      label: "Org Type",       placeholder: "Private Limited" },
  { key: "website",       label: "Website",        placeholder: "https://company.com" },
  { key: "address_line1", label: "Address",        placeholder: "123 Industrial Estate", full: true },
  { key: "city",          label: "City",           placeholder: "Mumbai" },
  { key: "state_region",  label: "State / Region",  placeholder: "Maharashtra" },
  { key: "country",       label: "Country",        placeholder: "India" },
];

function OrgDetailsSection() {
  const [form, setForm] = useState<OrgDetailsForm>(EMPTY_ORG_DETAILS);
  const [orgNumber, setOrgNumber] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/organization", { headers: { "X-Requested-With": "fetch" } })
      .then(r => r.json())
      .then(d => {
        setForm({
          contact_name:  d.contact_name  || "",
          contact_title: d.contact_title || "",
          contact_email: d.contact_email || "",
          phone:         d.phone         || "",
          org_type:      d.org_type      || "",
          website:       d.website       || "",
          address_line1: d.address_line1 || "",
          city:          d.city          || "",
          state_region:  d.state_region  || "",
          country:       d.country       || "",
        });
        setOrgNumber(d.org_number ?? null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true); setSaved(false); setError("");
    try {
      const res = await fetch("/api/admin/organization", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Save failed");
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e: any) {
      setError(e.message || "Save failed");
    } finally { setSaving(false); }
  };

  if (loading) return <div className="flex items-center justify-center h-48"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-xl font-semibold text-slate-900">Organisation Details</h2>
          {orgNumber != null && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-medium text-slate-600">
              <span className="uppercase tracking-wide text-[10px] text-slate-400">Org ID</span>
              <span className="font-mono text-slate-800">{orgNumber}</span>
            </span>
          )}
        </div>
        <p className="text-sm text-slate-500 mt-0.5">Registration and contact information for your organisation. Visible to platform administrators.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
          {ORG_DETAIL_FIELDS.map(f => (
            <div key={f.key} className={f.full ? "sm:col-span-2" : undefined}>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">{f.label}</label>
              <input
                value={form[f.key]}
                onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                type={f.type || "text"}
                placeholder={f.placeholder}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 mt-5">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
            {saving ? "Saving…" : saved ? "Saved!" : "Save Details"}
          </button>
          {error && <span className="text-sm font-medium text-red-600">{error}</span>}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
        <p className="font-medium mb-1">🔒 Org-wide setting</p>
        <p className="text-xs text-blue-700">These details apply to your whole organisation and are shared with platform administrators for support and billing.</p>
      </div>
    </div>
  );
}

function CategoriesSection() {
  const [cats, setCats] = useState<string[]>([]);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetch("/api/categories").then(r => r.json());
    setCats(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!newName.trim() || adding) return;
    setAdding(true);
    try {
      await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      setNewName("");
      await load();
    } finally { setAdding(false); }
  };

  const handleDelete = async (name: string) => {
    await fetch(`/api/categories/${encodeURIComponent(name)}`, { method: "DELETE" });
    await load();
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Package Categories</h2>
        <p className="text-sm text-slate-500 mt-0.5">Shared across your organisation — used to classify procurement packages.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex gap-2 mb-5">
          <input
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleAdd()}
            placeholder="New category name…"
            className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
          <button
            onClick={handleAdd}
            disabled={adding || !newName.trim()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50 flex items-center gap-2"
          >
            {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
        ) : cats.length === 0 ? (
          <p className="text-center text-slate-400 text-sm py-8">No categories yet. Add your first one above.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {cats.map(c => (
              <div key={c} className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-700 transition group">
                <Tag className="w-3 h-3 text-slate-400" />
                {c}
                <button
                  onClick={() => handleDelete(c)}
                  className="text-slate-300 hover:text-red-500 transition ml-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function DangerSection({ onReset, sampleCount: initialSampleCount }: { onReset: () => void; sampleCount: number }) {
  const [seeding, setSeeding]       = useState(false);
  const [resetting, setResetting]   = useState(false);
  const [deletingSample, setDeletingSample] = useState(false);
  const [sampleCount, setSampleCount] = useState(initialSampleCount);

  // Keep in sync if parent refreshes
  useEffect(() => { setSampleCount(initialSampleCount); }, [initialSampleCount]);

  const handleSeed = async () => {
    if (seeding) return;
    if (!confirm("Load 5 sample projects (21 packages each) into your workspace?")) return;
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", {
        method: "POST",
        headers: { 'X-Requested-With': 'fetch' },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(body.error || `Seed failed (${res.status})`);
        return;
      }
      setSampleCount(5);
      onReset();
    } finally { setSeeding(false); }
  };

  // Deletes ONLY sample/demo projects — real user projects are never touched.
  const handleDeleteSampleData = async () => {
    if (deletingSample) return;
    if (!confirm("Delete the sample/demo projects? Your own projects will not be affected.")) return;
    setDeletingSample(true);
    try {
      const res = await fetch("/api/seed", { method: "DELETE", headers: { 'X-Requested-With': 'fetch' } });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(body.error || `Delete failed (${res.status})`);
        return;
      }
      setSampleCount(0);
      onReset();
    } finally { setDeletingSample(false); }
  };

  const handleReset = async () => {
    if (resetting) return;
    const confirmed = prompt('Type "WIPE" to delete all projects and packages permanently:');
    if (confirmed !== "WIPE") return;
    setResetting(true);
    try {
      await fetch("/api/reset", { method: "POST", headers: { 'X-Requested-With': 'fetch' } });
      setSampleCount(0);
      onReset();
    } finally { setResetting(false); }
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Danger Zone</h2>
        <p className="text-sm text-slate-500 mt-0.5">Irreversible actions. Use with caution.</p>
      </div>

      <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
        {/* Sample data toggle */}
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            {sampleCount > 0 ? (
              <>
                <p className="text-sm font-semibold text-slate-900">Delete Sample Data</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Removes the {sampleCount} demo project{sampleCount !== 1 ? 's' : ''} loaded for exploring the app.
                  Your own projects are not affected.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-slate-900">Load Sample Data</p>
                <p className="text-xs text-slate-500 mt-0.5">Adds 5 realistic demo projects with 21 packages each for exploring the app.</p>
              </>
            )}
          </div>
          {sampleCount > 0 ? (
            <button
              onClick={handleDeleteSampleData}
              disabled={deletingSample}
              className="flex items-center gap-2 px-4 py-2 border border-red-200 text-red-600 hover:bg-red-50 rounded-lg text-sm font-medium transition disabled:opacity-50 flex-shrink-0"
            >
              {deletingSample ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              {deletingSample ? "Deleting…" : "Delete Sample Data"}
            </button>
          ) : (
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-sm font-medium transition disabled:opacity-50 flex-shrink-0"
            >
              {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              {seeding ? "Loading…" : "Load Sample Data"}
            </button>
          )}
        </div>

        <div className="p-5 flex items-center justify-between gap-4 bg-red-50">
          <div>
            <p className="text-sm font-semibold text-red-700 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Wipe All Data</p>
            <p className="text-xs text-red-600 mt-0.5">Permanently deletes all projects, packages, vendors, documents and invoices. Cannot be undone.</p>
          </div>
          <button
            onClick={handleReset}
            disabled={resetting}
            className="flex items-center gap-2 px-4 py-2 border border-red-300 text-red-700 hover:bg-red-100 rounded-lg text-sm font-medium transition disabled:opacity-50 flex-shrink-0"
          >
            {resetting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            {resetting ? "Wiping…" : "Wipe Database"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────── audit log section ───────────────────────

type AuditEntry = {
  id: string;
  user_name: string;
  action: string;
  category: string;
  entity_name: string | null;
  details: Record<string, any> | null;
  created_at: string;
};

const CATEGORY_STYLES: Record<string, { color: string; icon: any }> = {
  user_mgmt: { color: 'text-violet-600 bg-violet-50 border-violet-200', icon: Users },
  project:   { color: 'text-blue-600 bg-blue-50 border-blue-200',       icon: FolderOpen },
  package:   { color: 'text-emerald-600 bg-emerald-50 border-emerald-200', icon: Package },
  cashflow:  { color: 'text-teal-600 bg-teal-50 border-teal-200',       icon: TrendingUp },
  milestone: { color: 'text-indigo-600 bg-indigo-50 border-indigo-200', icon: ClipboardList },
  remark:    { color: 'text-sky-600 bg-sky-50 border-sky-200',          icon: MessageSquare },
  settings:  { color: 'text-amber-600 bg-amber-50 border-amber-200',    icon: Settings },
  admin:     { color: 'text-red-600 bg-red-50 border-red-200',          icon: Database },
  general:   { color: 'text-slate-600 bg-slate-100 border-slate-200',   icon: Activity },
};

const ACTION_ICONS: Record<string, any> = {
  'User Invited':         UserPlus,
  'User Updated':         UserCheck,
  'User Removed':         UserMinus,
  'Project Created':      FolderOpen,
  'Project Deleted':      Trash2,
  'Package Awarded':      Zap,
  'Branding Updated':     Globe,
  'Category Added':       Tag,
  'Category Renamed':     Tag,
  'Category Deleted':     Trash2,
  'Data Exported':        Download,
  'Data Wiped':           AlertTriangle,
  'Sample Data Loaded':   RefreshCw,
  'Cash Receipt Recorded':TrendingUp,
  'Cash Receipt Deleted': Trash2,
  'Payment Recorded':     TrendingDown,
  'Payment Deleted':      Trash2,
  'Remark Posted':        MessageSquare,
  'Remark Edited':        Edit2,
  'Remark Deleted':       Trash2,
  'Task Added':           Plus,
  'Task Updated':         ClipboardList,
  'Task Deleted':         Trash2,
  'Vendor Updated':       Edit2,
};

function fmtRelativeAudit(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)   return 'just now';
  if (mins < 60)  return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)   return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30)  return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function AuditLogSection() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetch('/api/admin/audit').then(r => r.json());
      setEntries(Array.isArray(data) ? data : []);
    } catch { /* silent */ } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const categories = ['all', 'user_mgmt', 'project', 'package', 'cashflow', 'milestone', 'remark', 'settings', 'admin'];
  const CAT_LABELS: Record<string, string> = {
    all: 'All', user_mgmt: 'Users', project: 'Projects', package: 'Packages',
    cashflow: 'Cash Flow', milestone: 'Milestones', remark: 'Remarks',
    settings: 'Settings', admin: 'Admin',
  };

  const filtered = entries.filter(e => {
    const matchCat = filter === 'all' || e.category === filter;
    const q = search.toLowerCase();
    const matchSearch = !q ||
      e.action.toLowerCase().includes(q) ||
      e.user_name.toLowerCase().includes(q) ||
      (e.entity_name || '').toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Audit Log</h2>
          <p className="text-sm text-slate-500 mt-0.5">Every add, edit and delete across your organisation — who did what, and when (last 500).</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-3 py-2 border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 rounded-lg text-xs font-medium transition">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search action, user, entity…"
            className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 w-64"
          />
        </div>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              filter === cat ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {CAT_LABELS[cat] ?? cat}
          </button>
        ))}
      </div>

      {/* Result count */}
      {!loading && filtered.length > 0 && (
        <p className="text-xs text-slate-400">
          Showing {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
          {filter !== 'all' || search ? ' (filtered)' : ''}
        </p>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No audit entries yet</p>
            <p className="text-xs mt-1">Adds, edits and deletes across the app will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="bg-slate-50 text-left border-b border-slate-200">
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">When</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wide">User</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Action</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Item</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(entry => {
                  const style = CATEGORY_STYLES[entry.category] || CATEGORY_STYLES.general;
                  const ActionIcon = ACTION_ICONS[entry.action] || Activity;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50 transition align-top">
                      {/* When */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-xs font-medium text-slate-600">{fmtRelativeAudit(entry.created_at)}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {new Date(entry.created_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </td>

                      {/* User */}
                      <td className="px-4 py-3 text-slate-700 font-medium whitespace-nowrap">{entry.user_name}</td>

                      {/* Action (icon chip + label) */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className={`w-6 h-6 rounded-md border flex items-center justify-center flex-shrink-0 ${style.color}`}>
                            <ActionIcon className="w-3 h-3" />
                          </span>
                          <span className="text-sm font-medium text-slate-900 whitespace-nowrap">{entry.action}</span>
                        </div>
                      </td>

                      {/* Item / entity */}
                      <td className="px-4 py-3 text-slate-600">
                        {entry.entity_name || <span className="text-slate-300">—</span>}
                      </td>

                      {/* Details */}
                      <td className="px-4 py-3 text-xs text-slate-500 max-w-[320px]">
                        {entry.details && Object.keys(entry.details).length > 0
                          ? Object.entries(entry.details).map(([k, v]) => `${k}: ${v}`).join(' · ')
                          : <span className="text-slate-300">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────── export section ───────────────────────

const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (s?: string) => s ? new Date(s).toLocaleDateString('en-GB') : '';

function ExportSection({ orgName }: { orgName: string }) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ projects: number; packages: number; vendors: number; invoices: number; milestones: number; cashInflows: number; cashOutflows: number } | null>(null);

  const fetchPreview = useCallback(async () => {
    try {
      const data = await fetch('/api/export').then(r => r.json());
      setPreview({
        projects:     (data.projects     || []).length,
        packages:     (data.packages     || []).length,
        vendors:      (data.vendors      || []).length,
        invoices:     (data.invoices     || []).length,
        milestones:   (data.milestones   || []).length,
        cashInflows:  (data.cashInflows  || []).length,
        cashOutflows: (data.cashOutflows || []).length,
      });
    } catch { /* silent */ }
  }, []);

  useEffect(() => { fetchPreview(); }, [fetchPreview]);

  const handleExport = async () => {
    setLoading(true);
    setStatus('Fetching data…');
    try {
      const data = await fetch('/api/export').then(r => r.json());
      if (data.error) { setStatus(`Error: ${data.error}`); return; }

      setStatus('Building spreadsheet…');
      const XLSX = await import('xlsx');

      const wb = XLSX.utils.book_new();
      const now = new Date();

      // ── Sheet 1: Projects ───────────────────────────────
      const projectRows = [
        ['Project Name', 'Client', 'Budget (INR)', 'Status', 'Total Packages', 'Awarded Packages', 'Total Award Value', 'Total Billed', 'Created Date'],
        ...(data.projects || []).map((p: any) => {
          const pkgs = (data.packages || []).filter((pk: any) => pk.project_id === p.id);
          const awarded = pkgs.filter((pk: any) => pk.current_stage === 'Award');
          const awardVal = awarded.reduce((s: number, pk: any) => s + (Number(pk.award_value) || 0), 0);
          const billed   = awarded.reduce((s: number, pk: any) => s + (Number(pk.billedAmount) || 0), 0);
          return [
            p.name, p.client || '', Number(p.budget) || 0, p.status,
            pkgs.length, awarded.length,
            awardVal, billed,
            fmtDate(p.created_at),
          ];
        }),
      ];
      const wsProjects = XLSX.utils.aoa_to_sheet(projectRows);
      wsProjects['!cols'] = [30,25,18,12,16,18,20,18,14].map(w => ({ wch: w }));
      XLSX.utils.book_append_sheet(wb, wsProjects, 'Projects');

      // ── Sheet 2: Packages ───────────────────────────────
      const pkgRows = [
        ['Project', 'Client', 'Package Name', 'Category', 'Origin', 'Currency', 'Stage', 'Awarded Vendor', 'Award Value', 'Billed Amount', 'Created Date'],
        ...(data.packages || []).map((pk: any) => [
          pk.projectName, projectClientById(data.projects, pk.project_id),
          pk.name, pk.category || '', pk.origin || '', pk.currency || '',
          pk.current_stage || '', pk.awardedVendorName || '',
          Number(pk.award_value) || 0, Number(pk.billedAmount) || 0,
          fmtDate(pk.created_at),
        ]),
      ];
      const wsPkgs = XLSX.utils.aoa_to_sheet(pkgRows);
      wsPkgs['!cols'] = [25,20,30,16,12,10,22,25,18,18,14].map(w => ({ wch: w }));
      XLSX.utils.book_append_sheet(wb, wsPkgs, 'Packages');

      // ── Sheet 3: Vendors ────────────────────────────────
      const vendorRows = [
        ['Project', 'Package', 'Vendor Name', 'Quoted Amount', 'Revised Amount'],
        ...(data.vendors || []).map((v: any) => [
          v.projectName, v.packageName, v.name,
          Number(v.quoted_amount) || 0, Number(v.revised_amount) || 0,
        ]),
      ];
      const wsVendors = XLSX.utils.aoa_to_sheet(vendorRows);
      wsVendors['!cols'] = [25,30,30,18,18].map(w => ({ wch: w }));
      XLSX.utils.book_append_sheet(wb, wsVendors, 'Vendors');

      // ── Sheet 4: Invoices ───────────────────────────────
      const invoiceRows = [
        ['Project', 'Package', 'Invoice No.', 'Amount', 'Invoice Date', 'Notes', 'Uploaded By'],
        ...(data.invoices || []).map((inv: any) => [
          inv.projectName, inv.packageName,
          inv.invoice_number || '', Number(inv.amount) || 0,
          fmtDate(inv.invoice_date), inv.notes || '', inv.username || '',
        ]),
      ];
      const wsInvoices = XLSX.utils.aoa_to_sheet(invoiceRows);
      wsInvoices['!cols'] = [25,30,16,18,14,30,20].map(w => ({ wch: w }));
      XLSX.utils.book_append_sheet(wb, wsInvoices, 'Invoices');

      // ── Sheet 5: Milestones ─────────────────────────────
      const milestoneRows = [
        ['Project', 'Package', 'Milestone', 'Progress %', 'Completed At', 'Completed By'],
        ...(data.milestones || []).map((m: any) => [
          m.projectName, m.packageName,
          m.milestone_name, Number(m.progress) || 0,
          fmtDate(m.completed_at), m.completed_by || '',
        ]),
      ];
      const wsMilestones = XLSX.utils.aoa_to_sheet(milestoneRows);
      wsMilestones['!cols'] = [25,30,28,14,16,20].map(w => ({ wch: w }));
      XLSX.utils.book_append_sheet(wb, wsMilestones, 'Milestones');

      // ── Sheet 6: Cash Flow ──────────────────────────────
      const cashFlowRows = [
        ['Type', 'Project', 'Package', 'On Account Of', 'From / To Party', 'Date', 'Amount', 'Remarks', 'Recorded By'],
        ...(data.cashInflows || []).map((r: any) => [
          'Cash Inflow', r.projectName, r.packageName,
          r.on_account || '', r.from_party || '',
          fmtDate(r.date_received), Number(r.amount) || 0,
          r.remarks || '', r.created_by || '',
        ]),
        ...(data.cashOutflows || []).map((r: any) => [
          'Cash Outflow', r.projectName, r.packageName,
          r.on_account_of || '', r.to_whom || '',
          fmtDate(r.date_paid), Number(r.amount) || 0,
          r.remarks || '', r.created_by || '',
        ]),
      ];
      const wsCashFlow = XLSX.utils.aoa_to_sheet(cashFlowRows);
      wsCashFlow['!cols'] = [14,25,30,28,25,14,18,28,20].map(w => ({ wch: w }));
      XLSX.utils.book_append_sheet(wb, wsCashFlow, 'Cash Flow');

      // ── Sheet 7: Summary ────────────────────────────────
      const totalBudget  = (data.projects || []).reduce((s: number, p: any) => s + (Number(p.budget) || 0), 0);
      const totalAwarded = (data.packages || []).filter((pk: any) => pk.current_stage === 'Award').reduce((s: number, pk: any) => s + (Number(pk.award_value) || 0), 0);
      const totalBilled  = (data.packages || []).reduce((s: number, pk: any) => s + (Number(pk.billedAmount) || 0), 0);
      const totalInflows  = (data.cashInflows  || []).reduce((s: number, r: any) => s + (Number(r.amount) || 0), 0);
      const totalOutflows = (data.cashOutflows || []).reduce((s: number, r: any) => s + (Number(r.amount) || 0), 0);
      const summaryRows = [
        ['Export Summary', ''],
        ['Exported At', now.toLocaleString('en-GB')],
        ['Organisation', orgName],
        ['', ''],
        ['Metric', 'Value'],
        ['Total Projects', (data.projects || []).length],
        ['Total Packages', (data.packages || []).length],
        ['Awarded Packages', (data.packages || []).filter((pk: any) => pk.current_stage === 'Award').length],
        ['Total Vendors', (data.vendors || []).length],
        ['Total Invoices', (data.invoices || []).length],
        ['Cash Receipts (Inflow entries)', (data.cashInflows || []).length],
        ['Cash Payments (Outflow entries)', (data.cashOutflows || []).length],
        ['Total Budget (INR)', totalBudget],
        ['Total Award Value (INR)', totalAwarded],
        ['Total Billed (INR)', totalBilled],
        ['Billing Rate (%)', totalAwarded > 0 ? +((totalBilled / totalAwarded) * 100).toFixed(1) : 0],
        ['Total Cash Received', totalInflows],
        ['Total Cash Paid Out', totalOutflows],
        ['Net Cash Flow', totalInflows - totalOutflows],
      ];
      const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
      wsSummary['!cols'] = [28, 30].map(w => ({ wch: w }));
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

      // ── Download ─────────────────────────────────────────
      const dateStr = now.toISOString().slice(0, 10);
      const fileName = `${orgName.replace(/[^a-zA-Z0-9]/g, '_')}_export_${dateStr}.xlsx`;
      XLSX.writeFile(wb, fileName);
      setStatus(`✓ Downloaded: ${fileName}`);
      setTimeout(() => setStatus(null), 5000);
    } catch (e: any) {
      setStatus(`Failed: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Export Data</h2>
        <p className="text-sm text-slate-500 mt-0.5">Download a complete Excel workbook of all your organisation's procurement data.</p>
      </div>

      {/* Preview cards */}
      {preview && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[
            { icon: Layers,          label: 'Projects',        value: preview.projects },
            { icon: Package,         label: 'Packages',        value: preview.packages },
            { icon: Users,           label: 'Vendors',         value: preview.vendors },
            { icon: Receipt,         label: 'Invoices',        value: preview.invoices },
            { icon: Activity,        label: 'Milestones',      value: preview.milestones },
            { icon: TrendingUp,      label: 'Cash Receipts',   value: preview.cashInflows },
            { icon: TrendingDown,    label: 'Cash Payments',   value: preview.cashOutflows },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="bg-white border border-slate-200 rounded-xl p-4 text-center">
              <Icon className="w-5 h-5 text-blue-500 mx-auto mb-1.5" />
              <p className="text-2xl font-bold text-slate-900">{value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Sheets breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Workbook Contents (7 sheets)
          </h3>
        </div>
        <div className="divide-y divide-slate-100">
          {[
            { sheet: 'Summary',    desc: 'High-level totals — budget, award value, billing rate, cash flow, record counts' },
            { sheet: 'Projects',   desc: 'All projects with budget, status, awarded package count, billed amount' },
            { sheet: 'Packages',   desc: 'Every package — stage, category, origin, currency, award value, billed' },
            { sheet: 'Vendors',    desc: 'All vendor quotes (quoted and revised amounts) per package' },
            { sheet: 'Invoices',   desc: 'All invoice records with date, amount, invoice number and notes' },
            { sheet: 'Milestones', desc: 'Execution milestone progress per package (0–100% per milestone)' },
            { sheet: 'Cash Flow',  desc: 'All cash inflow and outflow entries with party, date, amount and remarks' },
          ].map(({ sheet, desc }) => (
            <div key={sheet} className="px-5 py-3 flex items-start gap-3">
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-mono mt-0.5 flex-shrink-0">{sheet}</span>
              <p className="text-sm text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Download button */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleExport}
          disabled={loading}
          className="flex items-center gap-2.5 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition disabled:opacity-50 shadow-sm"
        >
          {loading
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <Download className="w-4 h-4" />}
          {loading ? 'Generating…' : 'Download Excel (.xlsx)'}
        </button>
        {status && (
          <p className={`text-sm font-medium ${status.startsWith('✓') ? 'text-emerald-600' : status.startsWith('Failed') ? 'text-red-600' : 'text-slate-500'}`}>
            {status}
          </p>
        )}
      </div>

      <p className="text-xs text-slate-400">
        All amounts in the base currency of each package. Export includes all data visible to your organisation only.
      </p>
    </div>
  );
}

// Helper used inside ExportSection
function projectClientById(projects: any[], projectId: string): string {
  return projects.find((p: any) => p.id === projectId)?.client || '';
}

// ─────────────────────── projects section ───────────────────────

const STATUS_BADGE: Record<string, string> = {
  Active:     'bg-blue-50 text-blue-700 ring-blue-200',
  Paused:     'bg-orange-50 text-orange-700 ring-orange-200',
  'On Hold':  'bg-amber-50 text-amber-700 ring-amber-200',
  Completed:  'bg-slate-100 text-slate-600 ring-slate-200',
};

const EMPTY_PROJ_FORM = {
  name: '', client: '', budget: '',
  address: '', projectType: '', builtUpArea: '',
  estimatedStartDate: '', estimatedDurationMonths: '', tenderedCost: '',
  projectManager: '',
  clientContactName: '', clientContactEmail: '', clientContactPhone: '',
  projectRemarks: '',
};

function ProjectsSection() {
  const { isOrgBlocked } = useAuth();
  const router = useRouter();

  const [projects, setProjects]   = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'Active' | 'Paused' | 'On Hold' | 'Completed'>('all');
  const [detailProject, setDetailProject] = useState<any | null>(null);
  const [editingDetail, setEditingDetail] = useState(false);
  const [detailForm, setDetailForm]       = useState(EMPTY_PROJ_FORM);
  const [detailSaving, setDetailSaving]   = useState(false);
  const [detailError, setDetailError]     = useState('');

  // Two-step delete confirmation
  const [deleteTarget, setDeleteTarget]       = useState<{ id: string; name: string } | null>(null);
  const [deleteStep, setDeleteStep]           = useState<1 | 2>(1);
  const [deleteWord, setDeleteWord]           = useState('');
  const [deleting, setDeleting]               = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating]     = useState(false);
  const creatingRef                 = useRef(false);
  const [createError, setCreateError] = useState('');
  const [form, setForm]             = useState(EMPTY_PROJ_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchProjects();
      setProjects(Array.isArray(data) ? data : []);
    } catch { /* silent */ } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const closeCreate = () => { if (!creating) { setShowCreate(false); setCreateError(''); } };

  const handleCreate = async () => {
    if (!form.name.trim()) return;
    if (creatingRef.current) return;
    creatingRef.current = true;
    setCreating(true);
    try {
      await addProject({
        name:                    form.name.trim(),
        client:                  form.client.trim()             || undefined,
        budget:                  form.budget ? parseFloat(form.budget) : 0,
        address:                 form.address.trim()            || undefined,
        projectType:             form.projectType               || undefined,
        builtUpArea:             form.builtUpArea.trim()        || undefined,
        estimatedStartDate:      form.estimatedStartDate        || null,
        estimatedDurationMonths: form.estimatedDurationMonths ? parseInt(form.estimatedDurationMonths) : null,
        tenderedCost:            form.tenderedCost ? parseFloat(form.tenderedCost) : null,
        projectManager:          form.projectManager.trim()     || undefined,
        clientContactName:       form.clientContactName.trim()  || undefined,
        clientContactEmail:      form.clientContactEmail.trim() || undefined,
        clientContactPhone:      form.clientContactPhone.trim() || undefined,
        projectRemarks:          form.projectRemarks.trim()     || undefined,
      } as NewProjectInput);
      setShowCreate(false);
      setForm(EMPTY_PROJ_FORM);
      setCreateError('');
      load();
    } catch (err: any) {
      setCreateError(err?.message || 'Failed to create project');
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  };

  const openDeleteModal = (id: string, name: string) => {
    setDeleteTarget({ id, name });
    setDeleteStep(1);
    setDeleteWord('');
  };
  const closeDeleteModal = () => { if (!deleting) { setDeleteTarget(null); setDeleteWord(''); } };
  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteWord !== 'DELETE' || deleting) return;
    setDeleting(true);
    try { await deleteProject(deleteTarget.id); setDeleteTarget(null); setDeleteWord(''); load(); }
    catch (e: any) { alert(e.message || 'Delete failed'); }
    finally { setDeleting(false); }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try { await updateProject(id, { status: status as any }); load(); }
    catch (e: any) { alert(e.message || 'Update failed'); }
  };

  const openDetailEdit = (p: any) => {
    setDetailForm({
      name:                    p.name || '',
      client:                  p.client || '',
      budget:                  p.budget != null ? String(p.budget) : '',
      address:                 p.address || '',
      projectType:             p.projectType || '',
      builtUpArea:             p.builtUpArea || '',
      estimatedStartDate:      p.estimatedStartDate || '',
      estimatedDurationMonths: p.estimatedDurationMonths != null ? String(p.estimatedDurationMonths) : '',
      tenderedCost:            p.tenderedCost != null ? String(p.tenderedCost) : '',
      projectManager:          p.projectManager || '',
      clientContactName:       p.clientContactName || '',
      clientContactEmail:      p.clientContactEmail || '',
      clientContactPhone:      p.clientContactPhone || '',
      projectRemarks:          p.projectRemarks || '',
    });
    setDetailError('');
    setEditingDetail(true);
  };

  const handleSaveDetail = async () => {
    if (!detailProject || !detailForm.name.trim()) return;
    setDetailSaving(true);
    setDetailError('');
    try {
      await updateProject(detailProject.id, {
        name:                    detailForm.name.trim(),
        client:                  detailForm.client.trim()             || undefined,
        budget:                  detailForm.budget ? parseFloat(detailForm.budget) : 0,
        address:                 detailForm.address.trim()            || undefined,
        projectType:             detailForm.projectType               || undefined,
        builtUpArea:             detailForm.builtUpArea.trim()        || undefined,
        estimatedStartDate:      detailForm.estimatedStartDate        || undefined,
        estimatedDurationMonths: detailForm.estimatedDurationMonths ? parseInt(detailForm.estimatedDurationMonths) : undefined,
        tenderedCost:            detailForm.tenderedCost ? parseFloat(detailForm.tenderedCost) : undefined,
        projectManager:          detailForm.projectManager.trim()     || undefined,
        clientContactName:       detailForm.clientContactName.trim()  || undefined,
        clientContactEmail:      detailForm.clientContactEmail.trim() || undefined,
        clientContactPhone:      detailForm.clientContactPhone.trim() || undefined,
        projectRemarks:          detailForm.projectRemarks.trim()     || undefined,
      });
      setEditingDetail(false);
      setDetailProject(null);
      load();
    } catch (e: any) {
      setDetailError(e.message || 'Save failed');
    } finally {
      setDetailSaving(false);
    }
  };

  const filtered = projects.filter(p => {
    const matchStatus = filterStatus === 'all' || p.status === filterStatus;
    const q = search.toLowerCase();
    return matchStatus && (!q ||
      p.name.toLowerCase().includes(q) ||
      (p.client || '').toLowerCase().includes(q) ||
      (p.projectManager || '').toLowerCase().includes(q));
  });

  const fieldCls = 'w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none text-sm text-slate-900 placeholder-slate-400 disabled:opacity-60';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Projects</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {projects.length} project{projects.length !== 1 ? 's' : ''} in your organisation
          </p>
        </div>
        {!isOrgBlocked && (
          <button
            onClick={() => { setShowCreate(true); setCreateError(''); }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition"
          >
            <Plus className="w-4 h-4" /> New Project
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search projects…"
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
        </div>
        {(['all', 'Active', 'Paused', 'On Hold', 'Completed'] as const).map(s => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${filterStatus === s ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            {s === 'all' ? 'All' : s}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-white border border-slate-200 rounded-xl">
          <FolderOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm font-medium">No projects found</p>
          {!isOrgBlocked && <p className="text-slate-400 text-xs mt-1">Click "New Project" to create one</p>}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[960px]">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Project</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Type</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Budget</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Tendered Cost</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Est. Start</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Duration</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Project Manager</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Pkgs</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50 transition group">
                    {/* Name + client + address */}
                    <td className="px-5 py-4 max-w-[240px]">
                      <p className="font-semibold text-slate-900 truncate">{p.name}</p>
                      {p.client    && <p className="text-xs text-slate-500 mt-0.5 truncate">{p.client}</p>}
                      {p.address   && <p className="text-xs text-slate-400 mt-0.5 truncate">{p.address}</p>}
                    </td>
                    {/* Status */}
                    <td className="px-4 py-4">
                      {isOrgBlocked ? (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ring-1 ring-inset ${STATUS_BADGE[p.status] || STATUS_BADGE.Active}`}>{p.status}</span>
                      ) : (
                        <select
                          value={p.status}
                          onChange={e => handleStatusChange(p.id, e.target.value)}
                          className="text-xs px-2 py-1 border border-slate-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500/30"
                        >
                          <option>Active</option>
                          <option>Paused</option>
                          <option>On Hold</option>
                          <option>Completed</option>
                        </select>
                      )}
                    </td>
                    {/* Type */}
                    <td className="px-4 py-4">
                      {p.projectType
                        ? <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full border border-slate-200 whitespace-nowrap">{p.projectType}</span>
                        : <span className="text-slate-300 text-xs">—</span>}
                    </td>
                    {/* Budget */}
                    <td className="px-4 py-4 font-mono text-sm font-semibold text-blue-700 whitespace-nowrap">
                      {formatCurrency(p.budget)}
                    </td>
                    {/* Tendered */}
                    <td className="px-4 py-4 font-mono text-sm text-slate-600 whitespace-nowrap">
                      {p.tenderedCost != null ? formatCurrency(p.tenderedCost) : <span className="text-slate-300">—</span>}
                    </td>
                    {/* Est. start */}
                    <td className="px-4 py-4 text-xs text-slate-600 whitespace-nowrap">
                      {p.estimatedStartDate
                        ? new Date(p.estimatedStartDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                        : <span className="text-slate-300">—</span>}
                    </td>
                    {/* Duration */}
                    <td className="px-4 py-4 text-xs text-slate-600 whitespace-nowrap">
                      {p.estimatedDurationMonths != null ? `${p.estimatedDurationMonths} mo` : <span className="text-slate-300">—</span>}
                    </td>
                    {/* PM */}
                    <td className="px-4 py-4 text-xs text-slate-600 max-w-[130px] truncate">
                      {p.projectManager || <span className="text-slate-300">—</span>}
                    </td>
                    {/* Packages */}
                    <td className="px-4 py-4 text-center font-mono font-semibold text-slate-700">
                      {(p.packages || []).length}
                    </td>
                    {/* Actions */}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5 justify-end">
                        <button
                          onClick={() => setDetailProject(p)}
                          className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition whitespace-nowrap"
                        >
                          Details
                        </button>
                        {!isOrgBlocked && (
                          <button
                            onClick={() => openDeleteModal(p.id, p.name)}
                            className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                            title="Delete project"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Two-step Delete confirmation modal ─────────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div className="flex items-center gap-3 px-6 pt-6 pb-4 border-b border-red-100 bg-red-50 rounded-t-2xl">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-red-900">Delete Project</h3>
                <p className="text-xs text-red-600 mt-0.5">This action is permanent and cannot be undone</p>
              </div>
              <button onClick={closeDeleteModal} className="ml-auto p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              {deleteStep === 1 ? (
                <>
                  {/* Step 1 — warning */}
                  <p className="text-sm text-slate-700">
                    You are about to permanently delete <span className="font-semibold text-slate-900">"{deleteTarget.name}"</span>.
                  </p>
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-2">
                    <p className="text-xs font-semibold text-red-700 uppercase tracking-wide">Warning — the following will be deleted:</p>
                    <ul className="text-xs text-red-700 space-y-1 list-disc list-inside">
                      <li>All packages and their full procurement history</li>
                      <li>All vendors, quoted amounts, and award records</li>
                      <li>All invoices and billing history</li>
                      <li>All documents, remarks, and audit trail</li>
                      <li>All milestones and task progress</li>
                    </ul>
                    <p className="text-xs font-semibold text-red-800 pt-1 border-t border-red-200">
                      This data cannot be recovered once deleted. Proceed with extreme caution.
                    </p>
                  </div>
                  <div className="flex gap-3 pt-1">
                    <button onClick={closeDeleteModal} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
                      Cancel
                    </button>
                    <button
                      onClick={() => setDeleteStep(2)}
                      className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition"
                    >
                      Yes, I understand — Continue
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Step 2 — type to confirm */}
                  <p className="text-sm text-slate-700">
                    To confirm, type <span className="font-mono font-bold text-red-700 bg-red-50 px-1.5 py-0.5 rounded">DELETE</span> in the field below.
                  </p>
                  <input
                    autoFocus
                    value={deleteWord}
                    onChange={e => setDeleteWord(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && deleteWord === 'DELETE') handleConfirmDelete(); }}
                    placeholder="Type DELETE to confirm"
                    className="w-full px-4 py-2.5 border-2 border-slate-200 focus:border-red-400 rounded-xl outline-none text-sm font-mono placeholder-slate-300 transition"
                  />
                  <div className="flex gap-3 pt-1">
                    <button onClick={() => setDeleteStep(1)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
                      Back
                    </button>
                    <button
                      onClick={handleConfirmDelete}
                      disabled={deleteWord !== 'DELETE' || deleting}
                      className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
                    >
                      {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      {deleting ? 'Deleting…' : 'Delete Project'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create modal */}
      {showCreate && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6"
          onClick={closeCreate}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-8 py-5 border-b border-slate-100 flex-shrink-0">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">New Project</h2>
                <p className="text-xs text-slate-500 mt-0.5">Fields marked <span className="text-red-500">*</span> are required</p>
              </div>
              <button onClick={closeCreate} disabled={creating} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 disabled:opacity-40">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal body */}
            <div className="overflow-y-auto flex-1 px-8 py-6 space-y-6">

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Project Information</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Project Name <span className="text-red-500">*</span></label>
                    <input
                      value={form.name}
                      onChange={e => { setForm({ ...form, name: e.target.value }); setCreateError(''); }}
                      disabled={creating} autoFocus
                      className={`${fieldCls} ${createError ? 'border-red-400' : ''}`}
                      placeholder="e.g. SKYLINE RESIDENCY PHASE 2"
                    />
                    {createError && <p className="mt-1.5 text-xs text-red-600">{createError}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Client</label>
                    <input value={form.client} onChange={e => setForm({ ...form, client: e.target.value })} disabled={creating} className={fieldCls} placeholder="e.g. DLF INFRASTRUCTURE" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Project Type</label>
                    <select value={form.projectType} onChange={e => setForm({ ...form, projectType: e.target.value })} disabled={creating} className={fieldCls}>
                      <option value="">Select type…</option>
                      <option>Building</option>
                      <option>Infrastructure</option>
                      <option>Roads and Highways</option>
                      <option>Hospitals</option>
                      <option>Hotel</option>
                      <option>Commercial</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Location &amp; Scope</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Project Address</label>
                    <input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} disabled={creating} className={fieldCls} placeholder="Site / plot address" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Built-Up Area</label>
                    <input value={form.builtUpArea} onChange={e => setForm({ ...form, builtUpArea: e.target.value })} disabled={creating} className={fieldCls} placeholder="e.g. 12,500 sqft" />
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Financial</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Procurement Budget</label>
                    <input type="number" value={form.budget} onChange={e => setForm({ ...form, budget: e.target.value })} disabled={creating} className={`${fieldCls} font-mono`} placeholder="0" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Tendered Cost</label>
                    <input type="number" value={form.tenderedCost} onChange={e => setForm({ ...form, tenderedCost: e.target.value })} disabled={creating} className={`${fieldCls} font-mono`} placeholder="0" />
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Schedule</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Estimated Start Date</label>
                    <input type="date" value={form.estimatedStartDate} onChange={e => setForm({ ...form, estimatedStartDate: e.target.value })} disabled={creating} className={fieldCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Estimated Duration (months)</label>
                    <input type="number" min="0" value={form.estimatedDurationMonths} onChange={e => setForm({ ...form, estimatedDurationMonths: e.target.value })} disabled={creating} className={`${fieldCls} font-mono`} placeholder="e.g. 18" />
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Team</p>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Project Manager</label>
                  <input value={form.projectManager} onChange={e => setForm({ ...form, projectManager: e.target.value })} disabled={creating} className={fieldCls} placeholder="Assigned PM name" />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Client Contact</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Contact Name</label>
                    <input value={form.clientContactName} onChange={e => setForm({ ...form, clientContactName: e.target.value })} disabled={creating} className={fieldCls} placeholder="Point of contact at client" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Email</label>
                    <input type="email" value={form.clientContactEmail} onChange={e => setForm({ ...form, clientContactEmail: e.target.value })} disabled={creating} className={fieldCls} placeholder="contact@client.com" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Phone</label>
                    <input value={form.clientContactPhone} onChange={e => setForm({ ...form, clientContactPhone: e.target.value })} disabled={creating} className={fieldCls} placeholder="+91 98765 43210" />
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Notes</p>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Project Remarks</label>
                  <textarea value={form.projectRemarks} onChange={e => setForm({ ...form, projectRemarks: e.target.value })} disabled={creating} rows={3} className={`${fieldCls} resize-none`} placeholder="Any relevant notes or context…" />
                </div>
              </div>

            </div>

            {/* Modal footer */}
            <div className="px-8 py-5 border-t border-slate-100 flex-shrink-0">
              <button
                onClick={handleCreate}
                disabled={creating || !form.name.trim()}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {creating ? <><Loader2 className="w-4 h-4 animate-spin" />Creating…</> : 'Initialize Project'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Project details modal */}
      {detailProject && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6"
          onClick={() => { if (!detailSaving) { setDetailProject(null); setEditingDetail(false); } }}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-8 py-5 border-b border-slate-100 flex-shrink-0">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {editingDetail ? 'Edit Project Details' : detailProject.name}
                </h2>
                {!editingDetail && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ring-1 ring-inset ${STATUS_BADGE[detailProject.status] || STATUS_BADGE.Active}`}>{detailProject.status}</span>
                    {detailProject.client && <span className="text-xs text-slate-500">{detailProject.client}</span>}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {!editingDetail && !isOrgBlocked && (
                  <button
                    onClick={() => openDetailEdit(detailProject)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                )}
                <button
                  onClick={() => { if (!detailSaving) { setDetailProject(null); setEditingDetail(false); } }}
                  disabled={detailSaving}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 disabled:opacity-40"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body — view mode */}
            {!editingDetail && (
            <div className="overflow-y-auto flex-1 px-8 py-6 space-y-6 text-sm">

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Project Information</p>
                <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                  <div>
                    <p className="text-xs text-slate-400 mb-0.5">Project Type</p>
                    <p className="font-medium text-slate-800">{detailProject.projectType || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-0.5">Project Manager</p>
                    <p className="font-medium text-slate-800">{detailProject.projectManager || '—'}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-slate-400 mb-0.5">Address</p>
                    <p className="font-medium text-slate-800">{detailProject.address || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-0.5">Built-Up Area</p>
                    <p className="font-medium text-slate-800">{detailProject.builtUpArea || '—'}</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Financial</p>
                <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                  <div>
                    <p className="text-xs text-slate-400 mb-0.5">Procurement Budget</p>
                    <p className="font-mono font-semibold text-blue-700">{formatCurrency(detailProject.budget)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-0.5">Tendered Cost</p>
                    <p className="font-mono font-semibold text-slate-700">{detailProject.tenderedCost != null ? formatCurrency(detailProject.tenderedCost) : '—'}</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Schedule</p>
                <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                  <div>
                    <p className="text-xs text-slate-400 mb-0.5">Estimated Start</p>
                    <p className="font-medium text-slate-800">
                      {detailProject.estimatedStartDate
                        ? new Date(detailProject.estimatedStartDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                        : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-0.5">Duration</p>
                    <p className="font-medium text-slate-800">
                      {detailProject.estimatedDurationMonths != null ? `${detailProject.estimatedDurationMonths} months` : '—'}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Client Contact</p>
                <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                  <div>
                    <p className="text-xs text-slate-400 mb-0.5">Name</p>
                    <p className="font-medium text-slate-800">{detailProject.clientContactName || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-0.5">Email</p>
                    <p className="font-medium text-slate-800">{detailProject.clientContactEmail || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-0.5">Phone</p>
                    <p className="font-medium text-slate-800">{detailProject.clientContactPhone || '—'}</p>
                  </div>
                </div>
              </div>

              {detailProject.projectRemarks && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Remarks</p>
                  <p className="text-slate-700 whitespace-pre-wrap bg-slate-50 border border-slate-100 rounded-lg p-4 text-sm">{detailProject.projectRemarks}</p>
                </div>
              )}

            </div>
            )}

            {/* Body — edit mode */}
            {editingDetail && (
            <div className="overflow-y-auto flex-1 px-8 py-6 space-y-6">

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Project Information</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Project Name <span className="text-red-500">*</span></label>
                    <input value={detailForm.name} onChange={e => { setDetailForm({ ...detailForm, name: e.target.value }); setDetailError(''); }} disabled={detailSaving} autoFocus className={`${fieldCls} ${detailError ? 'border-red-400' : ''}`} placeholder="Project name" />
                    {detailError && <p className="mt-1.5 text-xs text-red-600">{detailError}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Client</label>
                    <input value={detailForm.client} onChange={e => setDetailForm({ ...detailForm, client: e.target.value })} disabled={detailSaving} className={fieldCls} placeholder="e.g. DLF INFRASTRUCTURE" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Project Type</label>
                    <select value={detailForm.projectType} onChange={e => setDetailForm({ ...detailForm, projectType: e.target.value })} disabled={detailSaving} className={fieldCls}>
                      <option value="">Select type…</option>
                      <option>Building</option>
                      <option>Infrastructure</option>
                      <option>Roads and Highways</option>
                      <option>Hospitals</option>
                      <option>Hotel</option>
                      <option>Commercial</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Location &amp; Scope</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Project Address</label>
                    <input value={detailForm.address} onChange={e => setDetailForm({ ...detailForm, address: e.target.value })} disabled={detailSaving} className={fieldCls} placeholder="Site / plot address" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Built-Up Area</label>
                    <input value={detailForm.builtUpArea} onChange={e => setDetailForm({ ...detailForm, builtUpArea: e.target.value })} disabled={detailSaving} className={fieldCls} placeholder="e.g. 12,500 sqft" />
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Financial</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Procurement Budget</label>
                    <input type="number" value={detailForm.budget} onChange={e => setDetailForm({ ...detailForm, budget: e.target.value })} disabled={detailSaving} className={`${fieldCls} font-mono`} placeholder="0" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Tendered Cost</label>
                    <input type="number" value={detailForm.tenderedCost} onChange={e => setDetailForm({ ...detailForm, tenderedCost: e.target.value })} disabled={detailSaving} className={`${fieldCls} font-mono`} placeholder="0" />
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Schedule</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Estimated Start Date</label>
                    <input type="date" value={detailForm.estimatedStartDate} onChange={e => setDetailForm({ ...detailForm, estimatedStartDate: e.target.value })} disabled={detailSaving} className={fieldCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Estimated Duration (months)</label>
                    <input type="number" min="0" value={detailForm.estimatedDurationMonths} onChange={e => setDetailForm({ ...detailForm, estimatedDurationMonths: e.target.value })} disabled={detailSaving} className={`${fieldCls} font-mono`} placeholder="e.g. 18" />
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Team</p>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Project Manager</label>
                  <input value={detailForm.projectManager} onChange={e => setDetailForm({ ...detailForm, projectManager: e.target.value })} disabled={detailSaving} className={fieldCls} placeholder="Assigned PM name" />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Client Contact</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Contact Name</label>
                    <input value={detailForm.clientContactName} onChange={e => setDetailForm({ ...detailForm, clientContactName: e.target.value })} disabled={detailSaving} className={fieldCls} placeholder="Point of contact at client" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Email</label>
                    <input type="email" value={detailForm.clientContactEmail} onChange={e => setDetailForm({ ...detailForm, clientContactEmail: e.target.value })} disabled={detailSaving} className={fieldCls} placeholder="contact@client.com" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Phone</label>
                    <input value={detailForm.clientContactPhone} onChange={e => setDetailForm({ ...detailForm, clientContactPhone: e.target.value })} disabled={detailSaving} className={fieldCls} placeholder="+91 98765 43210" />
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Notes</p>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Project Remarks</label>
                  <textarea value={detailForm.projectRemarks} onChange={e => setDetailForm({ ...detailForm, projectRemarks: e.target.value })} disabled={detailSaving} rows={3} className={`${fieldCls} resize-none`} placeholder="Any relevant notes or context…" />
                </div>
              </div>

            </div>
            )}

            {/* Footer */}
            <div className="px-8 py-4 border-t border-slate-100 flex-shrink-0 flex justify-end gap-3">
              {editingDetail ? (
                <>
                  <button onClick={() => setEditingDetail(false)} disabled={detailSaving} className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition disabled:opacity-40">
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveDetail}
                    disabled={detailSaving || !detailForm.name.trim()}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {detailSaving ? <><Loader2 className="w-4 h-4 animate-spin" />Saving…</> : 'Save Changes'}
                  </button>
                </>
              ) : (
              <button
                onClick={() => { setDetailProject(null); setEditingDetail(false); }}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition"
              >
                Close
              </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────── subscription section ────────────────────────

function SubscriptionSection({ users }: { users: UserAccount[] }) {
  const { user } = useAuth();
  const plan      = user?.orgPlan   ?? 'trial';
  const status    = user?.orgStatus ?? 'trial';
  const expiryStr = user?.trialEndsAt ?? null;
  const [contactFlash, setContactFlash] = useState(false);
  const showContactMsg = () => { setContactFlash(true); setTimeout(() => setContactFlash(false), 5000); };
  const daysLeft = expiryStr
    ? Math.ceil((new Date(expiryStr).getTime() - Date.now()) / 86_400_000)
    : null;
  const expired = daysLeft !== null && daysLeft < 0;
  const urgent  = !expired && daysLeft !== null && daysLeft <= 7;

  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const PLAN_COLORS: Record<string, string> = {
    trial:      'bg-slate-100 text-slate-600 border-slate-200',
    starter:    'bg-blue-50 text-blue-700 border-blue-200',
    pro:        'bg-violet-50 text-violet-700 border-violet-200',
    enterprise: 'bg-amber-50 text-amber-700 border-amber-200',
  };
  const STATUS_COLORS: Record<string, string> = {
    trial:    'bg-amber-50 text-amber-700 border-amber-200',
    active:   'bg-emerald-50 text-emerald-700 border-emerald-200',
    paused:   'bg-red-50 text-red-700 border-red-200',
    canceled: 'bg-slate-100 text-slate-500 border-slate-200',
  };

  const isTrial    = plan === 'trial'   || status === 'trial';
  const isActive   = status === 'active';
  const isStarter  = plan === 'starter' && isActive;
  const isPaused   = status === 'paused' || status === 'canceled';

  const primaryBtn = (() => {
    if (isTrial || isPaused) return { label: 'Activate Subscription', color: 'bg-blue-600 hover:bg-blue-700' };
    if (isStarter)           return { label: 'Upgrade to Pro',        color: 'bg-violet-600 hover:bg-violet-700' };
    return                          { label: 'Renew Plan',            color: 'bg-emerald-600 hover:bg-emerald-700' };
  })();

  const showRenew   = isActive && !isTrial;
  const showUpgradeBtn = isStarter;

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 mb-1">Subscription</h2>
        <p className="text-sm text-slate-500">Manage your plan, seats, and billing.</p>
      </div>

      {/* Current plan card */}
      <div className={`rounded-xl border px-6 py-5 ${expired ? 'bg-red-50 border-red-200' : urgent ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-200'}`}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Shield className={`w-5 h-5 ${expired ? 'text-red-500' : urgent ? 'text-amber-500' : 'text-slate-400'}`} />
              <p className="text-sm font-semibold text-slate-800">Current Plan</p>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${PLAN_COLORS[plan] ?? PLAN_COLORS.trial}`}>
                {plan.charAt(0).toUpperCase() + plan.slice(1)}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${STATUS_COLORS[status] ?? STATUS_COLORS.trial}`}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </span>
            </div>
            {expiryStr ? (
              <p className={`text-xs ${expired ? 'text-red-600 font-semibold' : urgent ? 'text-amber-600 font-medium' : 'text-slate-500'}`}>
                {expired
                  ? `Expired ${fmtDate(expiryStr)} — activate a plan to restore access`
                  : `Valid until ${fmtDate(expiryStr)} · ${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining`}
              </p>
            ) : (
              <p className="text-xs text-slate-400">No expiry date on this plan</p>
            )}
            <p className="text-xs text-slate-500">
              {users.length} team member{users.length !== 1 ? 's' : ''} in your organisation
            </p>
          </div>
          <button
              onClick={showContactMsg}
              className={`flex items-center gap-1.5 px-4 py-2 text-white text-sm font-semibold rounded-lg transition flex-shrink-0 ${primaryBtn.color}`}
            >
              <CreditCard className="w-4 h-4" />
              {primaryBtn.label}
            </button>
        </div>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Activate / Renew */}
          <button
            onClick={showContactMsg}
            className="flex flex-col items-center gap-2 p-5 rounded-xl border-2 border-blue-200 bg-blue-50 hover:bg-blue-100 transition group text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center group-hover:scale-105 transition">
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-blue-900">
                {isTrial || isPaused ? 'Activate Subscription' : 'Renew Plan'}
              </p>
              <p className="text-[11px] text-blue-600 mt-0.5 leading-snug">
                {isTrial ? 'Start your paid plan' : isPaused ? 'Restore access' : 'Extend for next cycle'}
              </p>
            </div>
          </button>

          {/* Upgrade Plan */}
          <button
            onClick={showContactMsg}
            disabled={plan === 'pro' || plan === 'enterprise'}
            className="flex flex-col items-center gap-2 p-5 rounded-xl border-2 border-violet-200 bg-violet-50 hover:bg-violet-100 transition group text-center disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <div className="w-10 h-10 rounded-xl bg-violet-600 flex items-center justify-center group-hover:scale-105 transition group-disabled:scale-100">
              <Crown className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-violet-900">Upgrade Plan</p>
              <p className="text-[11px] text-violet-600 mt-0.5 leading-snug">
                {plan === 'starter' ? 'Move to Pro' : plan === 'pro' ? 'Already on Pro' : 'Upgrade from trial'}
              </p>
            </div>
          </button>

          {/* Plan details */}
          <div className="flex flex-col items-center gap-2 p-5 rounded-xl border-2 border-slate-200 bg-slate-50 text-center">
            <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center">
              <Users className="w-5 h-5 text-slate-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700">Seat Limits</p>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                {plan === 'starter' ? '5–10 seats' : plan === 'pro' ? '10–50 seats' : 'Billed per seat'}
              </p>
            </div>
          </div>
        </div>

      {/* Pricing summary */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl px-6 py-5">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Seat Billing Details</p>
        <div className="space-y-2 text-sm text-slate-700">
          <div className="flex justify-between">
            <span>Starter plan</span>
            <span className="font-medium text-slate-900">Min 5 seats · Max 10 seats</span>
          </div>
          <div className="flex justify-between">
            <span>Pro plan</span>
            <span className="font-medium text-slate-900">Min 10 seats · Max 50 seats</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 mt-2 text-xs text-slate-500">
            <span>Pricing set by platform admin</span>
            <span>Charged per seat / per billing cycle</span>
          </div>
        </div>
      </div>

      {contactFlash && (
        <div className="flex items-center gap-3 px-5 py-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm">
          <Mail className="w-5 h-5 flex-shrink-0 text-blue-500" />
          <span>
            To subscribe, renew, or upgrade your plan, please contact ProcureTrack at{' '}
            <a href="mailto:admin@procuretrack.in" className="font-semibold underline hover:text-blue-900">
              admin@procuretrack.in
            </a>
          </span>
        </div>
      )}
    </div>
  );
}

function SecuritySection() {
  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Security</h2>
        <p className="text-sm text-slate-500 mt-0.5">Change the password for your own account.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <ChangePassword />
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
        <p className="font-medium mb-1">🔑 About passwords</p>
        <p className="text-xs text-blue-700">
          This changes only your own login. To reset a password you&apos;ve forgotten, use the
          “Forgot password?” link on the sign-in screen. Other team members can change their own
          password from their user menu.
        </p>
      </div>
    </div>
  );
}

// ─────────────────────── main component ───────────────────────

type Tab = "overview" | "projects" | "users" | "branding" | "organisation" | "categories" | "audit" | "export" | "security" | "danger" | "subscription";

const NAV: { id: Tab; icon: any; label: string }[] = [
  { id: "overview",      icon: BarChart3,     label: "Overview" },
  { id: "subscription",  icon: CreditCard,    label: "Subscription" },
  { id: "projects",      icon: FolderOpen,    label: "Projects" },
  { id: "users",         icon: Users,         label: "Users" },
  { id: "branding",      icon: Globe,         label: "Branding" },
  { id: "organisation",  icon: Building2,     label: "Organisation" },
  { id: "categories",    icon: Tag,           label: "Categories" },
  { id: "audit",         icon: Clock,         label: "Audit Log" },
  { id: "export",        icon: Download,      label: "Export Data" },
  { id: "security",      icon: Key,           label: "Security" },
  { id: "danger",        icon: AlertTriangle, label: "Danger Zone" },
];

// Tabs available when the org is expired/paused — read-only + export + own-account security.
const BLOCKED_TABS: Tab[] = ["overview", "subscription", "projects", "audit", "export", "security"];

export default function AdminPanel({ onBack, initialTab }: { onBack: () => void; initialTab?: Tab }) {
  const { isOrgBlocked } = useAuth();
  const defaultTab = isOrgBlocked ? "export" : (initialTab ?? "overview");
  const [tab, setTab] = useState<Tab>(defaultTab);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [orgName, setOrgName] = useState("My Organisation");
  const [sampleCount, setSampleCount] = useState(0);

  // When org becomes blocked, snap to an allowed tab
  useEffect(() => {
    if (isOrgBlocked && !BLOCKED_TABS.includes(tab)) {
      setTab("export");
    }
  }, [isOrgBlocked, tab]);

  const loadUsers = useCallback(async () => {
    try {
      const data = await getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch { /* silent */ }
  }, []);

  const loadBranding = useCallback(async () => {
    try {
      const info = await fetch("/api/company").then(r => r.json());
      if (info?.name) setOrgName(info.name);
    } catch { /* silent */ }
  }, []);

  const loadSampleCount = useCallback(async () => {
    try {
      const res = await fetch('/api/projects', { headers: { 'X-Requested-With': 'fetch' } });
      const data = await res.json();
      setSampleCount(Array.isArray(data) ? data.filter((p: any) => p.isSample).length : 0);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    loadUsers();
    loadBranding();
    loadSampleCount();
  }, [loadUsers, loadBranding, loadSampleCount]);

  const visibleNav = isOrgBlocked
    ? NAV.filter(n => BLOCKED_TABS.includes(n.id))
    : NAV;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top bar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4 sticky top-0 z-10">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>
        <div className="h-5 w-px bg-slate-200" />
        <div className="flex items-center gap-2.5">
          <a href="/" className="hover:opacity-80 transition" title="Home">
            <LogoMark size={28} />
          </a>
          <div>
            <span className="text-sm font-semibold text-slate-900">Admin Panel</span>
            <span className="text-xs text-slate-400 ml-2">{orgName}</span>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {isOrgBlocked && (
            <span className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-700 text-xs font-semibold px-2.5 py-1 rounded-full">
              <Lock className="w-3 h-3" /> Read-only mode
            </span>
          )}
          <HelpButton />
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-56 bg-white border-r border-slate-200 p-4 flex-shrink-0 sticky top-[61px] self-start h-[calc(100vh-61px)]">
          <nav className="space-y-1">
            {visibleNav.map(n => (
              <NavItem
                key={n.id}
                icon={n.icon}
                label={n.label}
                active={tab === n.id}
                onClick={() => setTab(n.id)}
              />
            ))}
          </nav>
          {isOrgBlocked && (
            <div className="mt-4 pt-4 border-t border-slate-200">
              <p className="text-xs text-slate-400 leading-snug">
                Other settings are locked while the subscription is inactive.
              </p>
            </div>
          )}
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-8">
          {tab === "overview"      && <OverviewSection  users={users} orgName={orgName} />}
          {tab === "subscription"  && <SubscriptionSection users={users} />}
          {tab === "projects"      && <ProjectsSection />}
          {tab === "users"         && <UsersSection     users={users} onRefresh={loadUsers} onUserAdded={(u) => setUsers(prev => [...prev, u])} />}
          {tab === "branding"      && <BrandingSection  onSaved={loadBranding} />}
          {tab === "organisation"  && <OrgDetailsSection />}
          {tab === "categories"    && <CategoriesSection />}
          {tab === "audit"         && <AuditLogSection />}
          {tab === "export"        && <ExportSection    orgName={orgName} />}
          {tab === "security"      && <SecuritySection />}
          {tab === "danger"        && <DangerSection    onReset={() => { loadUsers(); loadSampleCount(); }} sampleCount={sampleCount} />}
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
