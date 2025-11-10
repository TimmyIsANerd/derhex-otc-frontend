"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { adminGetMe, adminStartTelegramLinkSession } from "@/services/admin";
import { MessageCircle, ExternalLink, CheckCircle2, Clock, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const RAW_BOT_USERNAME = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || (process as any).env?.NEXT_PUBLIC_TELEGRAM_USERNAME || process.env.NEXT_PUBLIC_TELEGRAM_USERNAME || "";

export default function AdminConnectTelegramModal({ isOpen, onClose, onLinked }: { isOpen: boolean; onClose: () => void; onLinked: () => Promise<void> | void; }) {
  const botUsername = (RAW_BOT_USERNAME || "").replace(/^@+/, "");
  const [deepLink, setDeepLink] = useState<string | undefined>(undefined);
  const [expiresAt, setExpiresAt] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
      setDeepLink(undefined);
      setExpiresAt(undefined);
      return;
    }
    (async () => {
      try {
        setLoading(true);
const res = await adminStartTelegramLinkSession();
        // Always include the start param with the one-time code when we have a bot username
        const fallback = botUsername ? `https://t.me/${botUsername}?start=adminkey_${res.code}` : undefined;
        setDeepLink(res.deepLink || fallback);
        setExpiresAt(res.expiresAt);
      } catch (e: any) {
        toast.error('Failed to create Telegram link', { description: e?.message });
      } finally {
        setLoading(false);
      }
    })();
  }, [isOpen, botUsername]);

  const startPolling = () => {
    if (pollRef.current) return;
    setIsPolling(true);
    pollRef.current = setInterval(async () => {
      try {
        const me = await adminGetMe();
        if (me?.hasTelegramLinked) {
          clearInterval(pollRef.current!); pollRef.current = null;
          setIsPolling(false);
          toast.success('Telegram linked successfully!');
          await Promise.resolve(onLinked());
          onClose();
        }
      } catch {}
    }, 2500);
  };

  const formatExpiryTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-gradient-to-br from-gray-900 via-gray-900 to-gray-800 border-primary-500/20 text-white">
        {/* Decorative background elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary-500/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>
        
        <DialogHeader className="relative space-y-3 pb-2">
          <div className="flex justify-center mb-2">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500/20 rounded-2xl blur-xl"></div>
              <div className="relative p-4 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg shadow-blue-500/25">
                <MessageCircle className="h-8 w-8 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 p-1 rounded-full bg-green-500 border-2 border-gray-900 animate-pulse">
                <div className="h-2 w-2 rounded-full bg-white"></div>
              </div>
            </div>
          </div>
          <DialogTitle className="text-center text-2xl font-space-grotesk bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
            Connect Telegram
          </DialogTitle>
          <DialogDescription className="text-center text-gray-400">
            Link your Telegram account to receive notifications and OTP codes
          </DialogDescription>
        </DialogHeader>

        {!botUsername ? (
          <div className="relative py-8 px-4">
            <div className="text-center space-y-3">
              <div className="inline-flex p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
                <Clock className="h-6 w-6 text-yellow-400" />
              </div>
              <p className="text-sm text-gray-400">
                Bot configuration required. Please contact your system administrator.
              </p>
            </div>
          </div>
        ) : loading ? (
          <div className="relative py-12 px-4">
            <div className="flex flex-col items-center justify-center space-y-4">
              <div className="relative">
                <div className="absolute inset-0 animate-ping">
                  <div className="h-12 w-12 rounded-full bg-blue-500/20"></div>
                </div>
                <Loader2 className="h-12 w-12 animate-spin text-blue-500 relative z-10" />
              </div>
              <p className="text-sm text-gray-400 animate-pulse">Generating secure link...</p>
            </div>
          </div>
        ) : (
          <div className="relative py-6 space-y-6">
            {/* Main CTA Button */}
            <div className="space-y-3">
              <a
                href={deepLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={startPolling}
                className="group relative block"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-blue-500 rounded-xl blur opacity-50 group-hover:opacity-75 transition-opacity"></div>
                <div className="relative flex items-center justify-center gap-3 px-6 py-4 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 transition-all duration-200 shadow-lg shadow-blue-500/25 group-hover:shadow-blue-500/40 group-hover:scale-[1.02] active:scale-[0.98]">
                  <MessageCircle className="h-5 w-5 text-white" />
                  <span className="text-base font-semibold text-white">Open Telegram Bot</span>
                  <ExternalLink className="h-4 w-4 text-white/80 group-hover:text-white transition-colors" />
                </div>
              </a>
              <p className="text-xs text-center text-gray-500">
                Click to open the bot in Telegram and start the linking process
              </p>
            </div>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700/50"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-gray-900 px-3 text-gray-500">or</span>
              </div>
            </div>

            {/* Manual confirmation button */}
            <div className="space-y-3">
              <Button
                onClick={startPolling}
                disabled={isPolling}
                variant="outline"
                className="w-full border-gray-700 hover:bg-gray-800 hover:border-gray-600 transition-all"
              >
                {isPolling ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Waiting for confirmation...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    I have started the bot
                  </>
                )}
              </Button>
              {isPolling && (
                <div className="flex items-center justify-center gap-2 text-xs text-gray-400 animate-pulse">
                  <div className="flex gap-1">
                    <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                  <span>Checking connection status</span>
                </div>
              )}
            </div>

            {/* Expiry info */}
            {expiresAt && (
              <div className="flex items-center justify-center gap-2 p-3 rounded-lg bg-gray-800/50 border border-gray-700/50">
                <Clock className="h-4 w-4 text-gray-400" />
                <span className="text-xs text-gray-400">
                  Link expires at <span className="text-white font-medium font-mono">{formatExpiryTime(expiresAt)}</span>
                </span>
              </div>
            )}

            {/* Instructions */}
            <div className="space-y-2 p-4 rounded-xl bg-primary-500/5 border border-primary-500/10">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-primary-400" />
                <h4 className="text-sm font-semibold text-white">Quick Steps:</h4>
              </div>
              <ol className="space-y-1.5 text-xs text-gray-400 ml-6 list-decimal">
                <li>Click the "Open Telegram Bot" button above</li>
                <li>Start a conversation with the bot</li>
                <li>Follow the bot's instructions to complete linking</li>
                <li>Return here - we'll detect the connection automatically</li>
              </ol>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
