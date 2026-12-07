"use client";

import { useState, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { getCompanyInfo, CompanyInfo } from "@/lib/store";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { Lock, Mail, User, ArrowRight, CheckCircle2, Building2, AlertTriangle, Smartphone, KeyRound } from "lucide-react";

type Mode = "login" | "signup";

// Shared form body — used both standalone and inside the modal
function LoginFormBody({
  mode, setMode, company,
}: {
  mode: Mode;
  setMode: (m: Mode) => void;
  company: CompanyInfo;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [error, setError] = useState("");
  const [confirmMessage, setConfirmMessage] = useState("");
  const [loading, setLoading] = useState(false);
  // Session-transfer prompt state
  const [showTransfer, setShowTransfer] = useState(false);
  const [transferring, setTransferring] = useState(false);
  // Forgot-password state
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotSent, setForgotSent] = useState(false);
  const { login, signup } = useAuth();

  const switchMode = (m: Mode) => {
    setMode(m);
    setError("");
    setConfirmMessage("");
    setShowTransfer(false);
    setShowForgot(false);
    setForgotError("");
    setForgotSent(false);
    setPassword("");
  };

  const openForgot = () => {
    setForgotEmail(email);
    setForgotError("");
    setForgotSent(false);
    setShowForgot(true);
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotLoading) return;
    setForgotError("");
    const target = forgotEmail.trim().toLowerCase();
    if (!target) { setForgotError("Please enter your email."); return; }
    setForgotLoading(true);
    try {
      const supabase = createBrowserSupabase();
      const { error } = await supabase.auth.resetPasswordForEmail(target, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setForgotSent(true);
    } catch (err: any) {
      setForgotError(err?.message || "Could not send reset email. Please try again.");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || transferring) return;
    setError("");
    setConfirmMessage("");
    setShowTransfer(false);
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        const { needsConfirmation } = await signup(email, password, fullName, orgName);
        if (needsConfirmation) {
          setConfirmMessage(`Check ${email} to confirm your account, then sign in.`);
        } else {
          setConfirmMessage("Organisation created! You can now sign in.");
        }
        setMode("login");
        setPassword("");
      }
    } catch (err: any) {
      if (err.code === "SESSION_ACTIVE") {
        // Show transfer prompt instead of a plain error
        setShowTransfer(true);
      } else {
        setError(err.message || "Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTransfer = async () => {
    if (transferring) return;
    setTransferring(true);
    setShowTransfer(false);
    try {
      await login(email, password, { transfer: true });
    } catch (err: any) {
      setError(err.message || "Transfer failed. Please try again.");
    } finally {
      setTransferring(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
      <div className="flex items-center gap-1 p-1 mb-6 bg-slate-100 rounded-lg">
        <button
          type="button"
          onClick={() => switchMode("login")}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition ${
            mode === "login" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => switchMode("signup")}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition ${
            mode === "signup" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Register Organisation
        </button>
      </div>

      {mode === "signup" && (
        <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 mb-4 text-xs text-blue-700">
          This creates a <strong>new, separate organisation</strong> with its own projects and users.
          If you were invited to join an existing team, ask your admin to add you instead.
        </div>
      )}

      {/* Session-transfer prompt — shown instead of the form when another device is active */}
      {showTransfer && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <Smartphone className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Account active on another device</p>
              <p className="text-xs text-amber-700 mt-1">
                This account is currently logged in elsewhere. Would you like to transfer the session to this device?
                The other device will be signed out immediately.
              </p>
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleTransfer}
              disabled={transferring}
              className="flex-1 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition"
            >
              {transferring ? "Transferring…" : "Transfer to this device"}
            </button>
            <button
              type="button"
              onClick={() => setShowTransfer(false)}
              className="px-4 py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-sm font-medium transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Forgot-password panel — shown instead of the form when requested */}
      {showForgot && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <KeyRound className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-blue-900">Reset your password</p>
              <p className="text-xs text-blue-700 mt-1">
                Enter your account email and we&apos;ll send you a link to set a new password.
              </p>
            </div>
          </div>

          {forgotSent ? (
            <div className="bg-white border border-emerald-200 rounded-lg px-4 py-3 text-sm text-emerald-700 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>If an account exists for <strong>{forgotEmail.trim().toLowerCase()}</strong>, a reset link is on its way. Check your inbox (and spam).</span>
            </div>
          ) : (
            <form onSubmit={handleForgot} className="space-y-3">
              {forgotError && (
                <div className="bg-red-50 text-red-700 px-3 py-2 rounded-lg text-xs border border-red-200 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  <span>{forgotError}</span>
                </div>
              )}
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  required
                  type="email"
                  value={forgotEmail}
                  onChange={e => setForgotEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-sm text-slate-900 placeholder-slate-400 transition"
                />
              </div>
              <button
                type="submit"
                disabled={forgotLoading}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition"
              >
                {forgotLoading ? "Sending…" : "Send reset link"}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={() => setShowForgot(false)}
            className="w-full text-xs text-slate-500 hover:text-slate-700 font-medium pt-1"
          >
            ← Back to sign in
          </button>
        </div>
      )}

      {!showForgot && (
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm border border-red-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {confirmMessage && (
          <div className="bg-emerald-50 text-emerald-700 px-4 py-3 rounded-lg text-sm border border-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{confirmMessage}</span>
          </div>
        )}

        {mode === "signup" && (
          <>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Organisation Name</label>
              <div className="relative">
                <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  required
                  value={orgName}
                  onChange={e => setOrgName(e.target.value)}
                  placeholder="Acme Construction Ltd"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-sm text-slate-900 placeholder-slate-400 transition"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Your Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Jane Smith"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-sm text-slate-900 placeholder-slate-400 transition"
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Email</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              required
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-sm text-slate-900 placeholder-slate-400 transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              required
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "Min 8 characters" : ""}
              minLength={mode === "signup" ? 8 : undefined}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-sm text-slate-900 placeholder-slate-400 transition"
            />
          </div>
        </div>

        <button
          disabled={loading || transferring}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
        >
          {loading ? (mode === "login" ? "Signing in..." : "Creating organisation...") : (
            <>
              {mode === "login" ? "Enter Tracking Suite" : "Register Organisation"}
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        {mode === "login" && (
          <div className="text-center">
            <button
              type="button"
              onClick={openForgot}
              className="text-xs text-slate-500 hover:text-blue-600 font-medium transition"
            >
              Forgot password?
            </button>
          </div>
        )}
      </form>
      )}

      {mode === "login" && (
        <p className="text-center text-xs text-slate-500 mt-6">
          New company?{" "}
          <button onClick={() => switchMode("signup")} className="text-blue-600 hover:text-blue-700 font-medium">
            Register a new organisation
          </button>
        </p>
      )}
      {mode === "signup" && (
        <p className="text-center text-xs text-slate-500 mt-6">
          Already registered?{" "}
          <button onClick={() => switchMode("login")} className="text-blue-600 hover:text-blue-700 font-medium">
            Sign in
          </button>
        </p>
      )}
    </div>
  );
}

// Standalone full-page login (used as a fallback page, not the modal)
export default function LoginForm({ initialMode = "login" }: { initialMode?: Mode }) {
  const [company, setCompany] = useState<CompanyInfo>({ name: "Procurement Dashboard", tagline: "Enterprise Access" });
  const [mode, setMode] = useState<Mode>(initialMode);

  useEffect(() => {
    getCompanyInfo().then(setCompany).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-semibold text-slate-900 tracking-tight mb-2">{company.name}</h1>
            <p className="text-sm text-slate-500">{company.tagline}</p>
          </div>
          <LoginFormBody mode={mode} setMode={setMode} company={company} />
        </div>
      </div>
      <footer className="py-6 px-6 border-t border-slate-200 bg-white">
        <p className="text-center text-xs text-slate-400">© 2026 {company.name} · Internal Use Only</p>
      </footer>
    </div>
  );
}

// Compact modal version — no full-page wrapper, has its own close controls
export function LoginModal({ onClose, initialMode = "login" }: { onClose: () => void; initialMode?: Mode }) {
  const [company, setCompany] = useState<CompanyInfo>({ name: "Procurement Dashboard", tagline: "Enterprise Access" });
  const [mode, setMode] = useState<Mode>(initialMode);

  useEffect(() => {
    getCompanyInfo().then(setCompany).catch(() => {});
  }, []);

  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(15,23,42,0.6)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md"
        onClick={e => e.stopPropagation()}
      >
        {/* Header with close button */}
        <div className="flex items-center justify-between mb-4 px-1">
          <div>
            <p className="text-white font-semibold text-lg leading-tight">{company.name}</p>
            <p className="text-white/60 text-xs">{company.tagline}</p>
          </div>
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 text-white/70 hover:text-white text-sm transition px-3 py-1.5 rounded-lg hover:bg-white/10"
            aria-label="Close sign in"
          >
            <span>✕</span>
            <span className="text-xs">Close</span>
          </button>
        </div>

        <LoginFormBody mode={mode} setMode={setMode} company={company} />

        <p className="text-center text-xs text-white/40 mt-4">Press Esc to close</p>
      </div>
    </div>
  );
}
