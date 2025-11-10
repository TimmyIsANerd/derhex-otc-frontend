"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { adminVerifyOtp } from "@/services/admin";
import { User } from "lucide-react";

export default function AdminOtpPage() {
  const router = useRouter();
  const search = useSearchParams();
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);

  // 6-digit OTP UI state
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const otp = useMemo(() => digits.join(""), [digits]);

  useEffect(() => {
    const u = search.get("u");
    if (u) setUsername(u);
  }, [search]);

  const focusInput = (idx: number) => {
    const el = inputsRef.current[idx];
    el?.focus();
    el?.select?.();
  };

  const handleDigitChange = (idx: number, val: string) => {
    const v = (val || "").replace(/\D/g, "").slice(0, 1);
    setDigits((prev) => {
      const next = [...prev];
      next[idx] = v;
      return next;
    });
    if (v && idx < 5) focusInput(idx + 1);
  };

  const handleDigitKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[idx]) {
        setDigits((prev) => {
          const next = [...prev];
          next[idx] = "";
          return next;
        });
      } else if (idx > 0) {
        focusInput(idx - 1);
        setDigits((prev) => {
          const next = [...prev];
          next[idx - 1] = "";
          return next;
        });
      }
    } else if (e.key === "ArrowLeft" && idx > 0) {
      focusInput(idx - 1);
    } else if (e.key === "ArrowRight" && idx < 5) {
      focusInput(idx + 1);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const text = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    const arr = text.split("");
    setDigits((prev) => prev.map((_, i) => arr[i] || ""));
    if (arr.length < 6) focusInput(arr.length);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error("Enter 6-digit code");
      return;
    }
    setLoading(true);
    try {
      const res = await adminVerifyOtp(username.trim(), otp);
      if (res.success) {
        toast.success("Authenticated");
        router.push("/admin/dashboard");
        return;
      }
      toast.error("Invalid OTP");
    } catch (err: any) {
      toast.error("Verification failed", { description: err?.response?.data?.error || err?.message || "Invalid OTP" });
    } finally {
      setLoading(false);
    }
  };

  const canEditUsername = !search.get("u");

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-purple-500/30 bg-gray-900/80 p-6 shadow-xl">
        <div className="mb-6 text-center">
          <h2 className="font-space-grotesk text-2xl">Two‑factor Authentication</h2>
          <p className="mt-1 text-sm text-gray-400">Enter the 6‑digit code sent to your linked Telegram account</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5" aria-label="Admin OTP form">
          <div>
            <label htmlFor="username" className="mb-1 block text-sm text-gray-300">Account</label>
            {canEditUsername ? (
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="username"
                  className="w-full rounded-lg border border-gray-700 bg-gray-800/50 p-3 pl-9 outline-none focus:border-purple-500"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g., derhexadmin"
                  required
                  autoComplete="username"
                  aria-describedby="username-help"
                />
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-lg border border-gray-700 bg-gray-800/60 p-3">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-gray-400" />
                  <span className="font-medium text-gray-200">{username}</span>
                </div>
                <button
                  type="button"
                  onClick={() => router.push('/admin/login')}
                  className="text-xs text-gray-400 underline-offset-2 hover:underline"
                >
                  Not you?
                </button>
              </div>
            )}
            <p id="username-help" className="mt-1 text-xs text-gray-500">Use your admin username. If this isn’t you, switch account.</p>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">OTP Code</label>
            <div className="grid grid-cols-6 gap-2" role="group" aria-label="One-time password inputs">
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => (inputsRef.current[i] = el)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]*"
                  maxLength={1}
                  className="h-12 w-full rounded-lg border border-gray-700 bg-gray-800/70 text-center text-lg tracking-widest outline-none focus:border-purple-500"
                  value={d}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(i, e)}
                  onPaste={i === 0 ? handlePaste : undefined}
                  aria-label={`Digit ${i + 1}`}
                />
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const text = await navigator.clipboard.readText();
                      const cleaned = (text || '').replace(/\D/g, '').slice(0,6);
                      if (cleaned.length) {
                        const arr = cleaned.split('');
                        setDigits((prev) => prev.map((_, i) => arr[i] || ""));
                        toast.success("Code pasted");
                      } else {
                        toast.error("Clipboard doesn't contain a code");
                      }
                    } catch {
                      toast.error("Clipboard not available");
                    }
                  }}
                  className="underline-offset-2 hover:underline"
                >
                  Paste from clipboard
                </button>
                <ResendOtp username={username} onCooldown={(s) => { /* noop hook */ }} />
              </div>
              <button
                type="button"
                onClick={() => router.push('/admin/login')}
                className="underline-offset-2 hover:underline"
              >
                Back to login
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6 || !username.trim()}
            className="w-full rounded-lg bg-purple-600 px-4 py-2 font-semibold hover:bg-purple-500 disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify"}
          </button>

          <p className="text-center text-xs text-gray-500">Code expires in 5 minutes • Ensure Telegram is linked</p>
        </form>
      </div>
    </div>
  );
}

// Inline component for resend with cooldown
import { adminResendOtp } from "@/services/admin";
function ResendOtp({ username, onCooldown }: { username: string; onCooldown?: (seconds: number) => void }) {
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((s) => s - 1), 1000);
    onCooldown?.(cooldown);
    return () => clearTimeout(t);
  }, [cooldown, onCooldown]);

  const onResend = async () => {
    if (!username.trim()) {
      toast.error("Username required to resend");
      return;
    }
    try {
      await adminResendOtp(username.trim());
      toast.success("OTP resent to Telegram");
      setCooldown(30);
    } catch (e: any) {
      toast.error("Resend failed", { description: e?.message || "Please wait and try again" });
    }
  };

  return (
    <button
      type="button"
      onClick={onResend}
      disabled={cooldown > 0}
      className="underline-offset-2 hover:underline disabled:opacity-60"
      aria-disabled={cooldown > 0}
      title={cooldown > 0 ? `Wait ${cooldown}s` : "Resend code"}
    >
      {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
    </button>
  );
}
