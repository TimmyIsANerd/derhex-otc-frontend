"use client"

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { FaBell } from "react-icons/fa6";
import { FaWallet, FaBars, FaTimes } from "react-icons/fa";
import { useAccount } from "wagmi";
import { useMemo, useState } from "react";
import WalletConnectModal from "./wallet-connect-modal";
import useAuth from "@/hooks/useAuth";

const navItems = [
  { label: "OTC Desk", href: "/dashboard/otc-desk" },
  { label: "My Orders", href: "/dashboard/my-orders" },
  { label: "Deals", href: "/dashboard/deals" },
];

export default function Header() {
  const pathname = usePathname();
  const { address, isConnected } = useAccount();
  const { logout } = useAuth();
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = useMemo(
    () => (href: string) => pathname?.startsWith(href),
    [pathname]
  );

  return (
    <>
      <header className="sticky top-0 z-40 bg-gray-900/80 backdrop-blur-xl border-b border-purple-500/20">
        <div className="container mx-auto px-6 py-3">
          <div className="flex items-center justify-between">
            {/* Left: Logo */}
            <div className="flex items-center gap-3">
              <Link href="/dashboard/otc-desk" aria-label="Derhex Home" className="flex items-center gap-3">
                <img src="/derhex-logo.png" alt="Derhex" width={48} height={48} className="rounded-md" />
              </Link>
            </div>

            {/* Center: Desktop Nav */}
            <nav className="hidden md:flex items-center gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-md text-sm font-space-grotesk transition-colors ${
                    isActive(item.href)
                      ? "text-white bg-purple-500/20 border border-purple-500/40"
                      : "text-gray-300 hover:text-white hover:bg-gray-800/60"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Right: Actions */}
            <div className="flex items-center gap-3">

              {isConnected && address ? (
                <div className="hidden md:flex items-center gap-3">
                  <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                    <FaWallet className="text-xs" />
                  </div>
                  <div className="text-right">
                    <div className="text-white font-space-grotesk text-sm">
                      {address.slice(0, 6)}...{address.slice(-4)}
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      onClick={() => logout()}
                      className="text-gray-400 hover:text-red-400 text-xs font-space-grotesk transition-colors"
                    >
                      Disconnect
                    </motion.button>
                  </div>
                </div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  onClick={() => setShowWalletModal(true)}
                  className="hidden md:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded-lg font-space-grotesk text-sm hover:from-[#8B5EFE] hover:to-purple-500 transition-all"
                >
                  <FaWallet className="text-sm" />
                  Connect Wallet
                </motion.button>
              )}

              {/* Mobile menu toggle */}
              <button
                onClick={() => setMobileOpen((v) => !v)}
                className="md:hidden inline-flex items-center justify-center rounded-md p-2 text-gray-300 hover:text-white hover:bg-gray-800/60 transition"
                aria-label="Toggle navigation menu"
              >
                {mobileOpen ? <FaTimes /> : <FaBars />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden border-t border-purple-500/20 bg-gray-900/95"
            >
              <div className="px-6 py-3 space-y-1">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`block px-3 py-2 rounded-md text-sm font-space-grotesk transition-colors ${
                      isActive(item.href)
                        ? "text-white bg-purple-500/20 border border-purple-500/40"
                        : "text-gray-300 hover:text-white hover:bg-gray-800/60"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-xs text-gray-400">Account</span>
                  {isConnected && address ? (
                    <button
                      onClick={() => { logout(); setMobileOpen(false); }}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Disconnect {address.slice(0, 4)}...{address.slice(-4)}
                    </button>
                  ) : (
                    <button
                      onClick={() => { setShowWalletModal(true); setMobileOpen(false); }}
                      className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded-lg text-sm"
                    >
                      <FaWallet className="text-sm" /> Connect Wallet
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <WalletConnectModal isOpen={showWalletModal} onClose={() => setShowWalletModal(false)} />
    </>
  );
}
