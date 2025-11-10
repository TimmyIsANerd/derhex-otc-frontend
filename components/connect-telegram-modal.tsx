
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useEffect } from "react";
import { useAccount } from "wagmi";
import axios from "axios";
import { toast } from "sonner";

declare global {
  interface Window {
    Telegram: any;
  }
}

export default function ConnectTelegramModal({ isOpen, onClose, onVerified }: { isOpen: boolean, onClose: () => void, onVerified: () => void }) {
  const { address } = useAccount();

  const handleTelegramAuth = async (user: any) => {
    try {
      const { data } = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/user/link-telegram`, {
        telegramUser: user,
        walletAddress: address,
      });

      if (data.success) {
        toast.success("Telegram account linked successfully!");
        onVerified();
        onClose();
      } else {
        toast.error(data.message || "Failed to link Telegram account.");
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "An error occurred while linking your Telegram account.");
    }
  };

  useEffect(() => {
    if (isOpen) {
      const script = document.createElement("script");
      script.src = "https://telegram.org/js/telegram-widget.js?22";
      script.async = true;
      script.setAttribute("data-telegram-login", process.env.NEXT_PUBLIC_TELEGRAM_USERNAME as string);
      script.setAttribute("data-size", "large");
      script.setAttribute("data-onauth", "onTelegramAuth");
      script.setAttribute("data-request-access", "write");


      (window as any).onTelegramAuth = handleTelegramAuth;

      document.getElementById("telegram-login-button")?.appendChild(script);

      return () => {
        const button = document.getElementById("telegram-login-button");
        if (button) {
          while (button.firstChild) {
            button.removeChild(button.firstChild);
          }
        }
      };
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-purple-500/20 text-white">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-space-grotesk">Connect Telegram</DialogTitle>
        </DialogHeader>
        <div className="py-6 text-center">
          <div id="telegram-login-button" />
        </div>
      </DialogContent>
    </Dialog>
  );
}
