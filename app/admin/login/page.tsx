"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { adminLogin, adminForgotPassword, adminResetPassword } from "@/services/admin";
import { Lock, User, Eye, EyeOff, KeyRound, ArrowLeft } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'login'|'reset'>('login');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetRequested, setResetRequested] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'reset') {
      // Step 1: request code if not requested yet
      if (!resetRequested) {
        setLoading(true);
        try {
          await adminForgotPassword(username.trim());
          setResetRequested(true);
          toast.success('Reset code sent', { description: 'Check your linked Telegram for the 6-digit code.' });
        } catch (err: any) {
          // Always show success-like message to avoid username probing
          setResetRequested(true);
          toast.success('Reset code sent', { description: 'If the account exists and has Telegram linked, you will receive a code.' });
        } finally {
          setLoading(false);
        }
        return;
      }
      // Step 2: submit new password with token
      setLoading(true);
      try {
        await adminResetPassword({ username: username.trim(), token: resetToken.trim(), newPassword });
        toast.success('Password updated');
        setMode('login');
        setResetRequested(false);
        setResetToken('');
        setNewPassword('');
      } catch (err: any) {
        toast.error('Reset failed', { description: err?.response?.data?.error || err?.message });
      } finally {
        setLoading(false);
      }
      return;
    }
    // Normal login
    setLoading(true);
    try {
      const res = await adminLogin(username.trim(), password);
      if (res.step === "otp_required") {
        toast("OTP required", { description: "We sent a 6-digit code to your Telegram." });
        router.push(`/admin/otp?u=${encodeURIComponent(username.trim())}`);
        return;
      }
      toast.success("Welcome back");
      router.push("/admin/dashboard");
    } catch (err: any) {
      toast.error("Login failed", { description: err?.response?.data?.error || err?.message || "Check credentials" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-purple-500/30 bg-gray-900/80 p-6 shadow-xl">
        <div className="mb-6 text-center">
          <h2 className="font-space-grotesk text-2xl">Admin Login</h2>
          <p className="mt-1 text-sm text-gray-400">Sign in to manage Derhex OTC</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5" aria-label={mode === 'login' ? "Admin login form" : "Admin password reset form"}>
          <div>
            <label htmlFor="username" className="mb-1 block text-sm text-gray-300">Username</label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="username"
                className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 pl-9 outline-none focus:border-purple-500"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g., derhexadmin"
                autoComplete="username"
                required
              />
            </div>
          </div>

          {mode === 'login' ? (
            <>
              <div>
                <label htmlFor="password" className="mb-1 block text-sm text-gray-300">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 pl-9 pr-10 outline-none focus:border-purple-500"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-200"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !username.trim() || !password}
                className="w-full rounded-lg bg-purple-600 px-4 py-2 font-semibold hover:bg-purple-500 disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>

              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>If your Telegram is linked, you will be asked for a 6‑digit OTP.</span>
                <button type="button" className="text-purple-400 hover:text-purple-300" onClick={() => { setMode('reset'); setResetRequested(false); }}>
                  Forgot password?
                </button>
              </div>
            </>
          ) : (
            <>
              {!resetRequested ? (
                <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3 text-yellow-200 text-xs flex items-center gap-2">
                  <KeyRound className="h-4 w-4" /> Enter your username and submit to receive a 6‑digit reset code via Telegram.
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm text-gray-300">Reset Code</label>
                    <input
                      className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500"
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="6-digit code"
                      inputMode="numeric"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm text-gray-300">New Password</label>
                    <input
                      className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 outline-none focus:border-purple-500"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter a new password"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  className="flex-1 rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-200 hover:bg-gray-800"
                  onClick={() => { setMode('login'); setResetRequested(false); }}
                >
                  <span className="inline-flex items-center gap-1"><ArrowLeft className="h-3 w-3" /> Back</span>
                </button>
                <button
                  type="submit"
                  disabled={loading || !username.trim() || (resetRequested && (!resetToken.trim() || !newPassword))}
                  className="flex-1 rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold hover:bg-purple-500 disabled:opacity-60"
                >
                  {loading ? 'Please wait...' : (resetRequested ? 'Set new password' : 'Send reset code')}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
