"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { adminGetMe, type AdminMe, adminUnlinkTelegram } from "@/services/admin";
import AdminConnectTelegramModal from "@/components/admin-connect-telegram-modal";

export default function AdminSetupPage() {
  const [me, setMe] = useState<AdminMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [linkTelegramModalOpen, setLinkTelegramModalOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const m = await adminGetMe();
        if (!mounted) return;
        setMe(m);
      } catch (e: any) {
        // handled by guard
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false };
  }, []);

  // Auto-refresh when user returns to the tab
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && me) {
        // Refresh data when user returns to tab
        refreshMe();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [me]);

  const refreshMe = async () => {
    try {
      const m = await adminGetMe();
      setMe(m);
    } catch (error) {
      console.error("Error refreshing admin data:", error);
    }
  };


  const onUnlinkTelegram = async () => {
    if (!me?.hasTelegramLinked) return;
    if (!confirm("Are you sure you want to unlink your Telegram from this admin account?")) return;
    try {
      await adminUnlinkTelegram();
      toast({
        title: "Success",
        description: "Telegram unlinked successfully",
      });
      await refreshMe();
    } catch (e: any) {
      toast({
        title: "Error",
        description: e?.response?.data?.error || e?.message || "Failed to unlink Telegram",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return <div className="text-sm text-gray-400">Loading…</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-space-grotesk text-2xl text-white">Admin Setup</h2>
          <p className="text-sm text-gray-400">Link your Telegram for OTP and notifications. Wallet connection is not required.</p>
        </div>
        <button
          onClick={refreshMe}
          className="px-3 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-colors"
        >
          Refresh Status
        </button>
      </div>

      <section className="rounded-lg border border-gray-800 bg-gray-900 p-4">
        <h3 className="mb-2 font-semibold text-white">Status</h3>
        <ul className="list-inside list-disc text-sm text-gray-300 space-y-1">
          <li>Username: <span className="text-white font-medium">{me?.username}</span> <span className="text-gray-400">({me?.role})</span></li>
          <li>Telegram: {me?.hasTelegramLinked ? <span className="text-green-400 font-medium">✓ Linked{me?.tgUsername ? ` (@${me?.tgUsername})` : ''}</span> : <span className="text-yellow-400">⚠ Not linked</span>}</li>
        </ul>
      </section>


      <section className="rounded-lg border border-gray-800 bg-gray-900 p-4">
        <h3 className="mb-2 font-semibold text-white">Telegram</h3>
        {me?.hasTelegramLinked ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-gray-400">
              <span className="text-green-400">✓ Linked</span>
              {me?.tgUsername ? ` as @${me.tgUsername}` : ''}
              {me?.tgUserId && (
                <span className="block text-xs text-gray-500 mt-1">ID: {me.tgUserId}</span>
              )}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setLinkTelegramModalOpen(true)}
                className="rounded bg-gray-700 px-3 py-1.5 text-sm font-semibold text-gray-200 hover:bg-gray-600"
              >
                Re-link
              </button>
              <button
                onClick={onUnlinkTelegram}
                className="rounded bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-500"
              >
                Unlink
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">
              <span className="text-yellow-400">⚠ Not linked.</span>
              <span className="block text-xs text-gray-500 mt-1">Link your Telegram account for notifications and OTP.</span>
            </p>
            <button
              onClick={() => setLinkTelegramModalOpen(true)}
              className="rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Link Telegram
            </button>
          </div>
        )}
      </section>

      <AdminConnectTelegramModal
        isOpen={linkTelegramModalOpen}
        onClose={() => setLinkTelegramModalOpen(false)}
        onLinked={refreshMe}
      />
    </div>
  );
}
