"use client";

import AuthGuard from "@/components/auth-guard";
import useAuth from "@/hooks/useAuth";
// import ConnectTelegramModal from "@/components/connect-telegram-modal";
import { useState, useEffect } from "react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      {children}
    </AuthGuard>
  );
}
