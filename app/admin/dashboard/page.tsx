"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { adminLogout, adminGetMe, adminGetStats, type AdminMe, type DashboardStats as DashboardStatsType } from "@/services/admin";
import dynamic from "next/dynamic";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DashboardStats } from "@/components/admin-dashboard-stats";
import { RecentActivity } from "@/components/admin-recent-activity";
import { QuickActions } from "@/components/admin-quick-actions";
import { WelcomeBanner } from "@/components/admin-welcome-banner";
import { 
  Shield, 
  Plus, 
  MessageSquare, 
  Settings, 
  Users, 
  AlertCircle,
  ArrowRight,
  Zap,
  Loader2
} from "lucide-react";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<AdminMe | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStatsType | null>(null);

  useEffect(() => {
    loadCurrentUser();
    loadStats();
  }, []);

  const loadCurrentUser = async () => {
    try {
      const user = await adminGetMe();
      setCurrentUser(user);
    } catch (error) {
      // Error handled by AdminGuard
    }
  };

  const loadStats = async () => {
    try {
      setStatsLoading(true);
      const stats = await adminGetStats();
      setDashboardStats(stats);
    } catch (error: any) {
      toast.error("Failed to load statistics", { 
        description: error?.message || "Could not fetch dashboard data" 
      });
    } finally {
      setStatsLoading(false);
    }
  };

  const onLogout = async () => {
    setLoading(true);
    try {
      await adminLogout();
      toast.success("Logged out");
      router.push("/admin/login");
    } catch (err: any) {
      toast.error("Logout failed", { description: err?.response?.data?.error || err?.message });
    } finally {
      setLoading(false);
    }
  };

  const isSuperAdmin = currentUser?.role === 'super';

  return (
    <div className="space-y-6 lg:space-y-8 p-4 lg:p-0">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-space-grotesk text-2xl lg:text-3xl font-bold tracking-tight">
            Admin Dashboard
          </h1>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <p className="text-muted-foreground">
              Welcome back, {currentUser?.username || 'Admin'}
            </p>
            <Badge variant="secondary" className="w-fit">
              <Shield className="w-3 h-3 mr-1" />
              {isSuperAdmin ? 'Super Admin' : 'Admin'}
            </Badge>
          </div>
        </div>
        <Button 
          onClick={onLogout} 
          disabled={loading} 
          variant="outline"
          className="hover:bg-destructive hover:text-destructive-foreground w-full sm:w-auto"
          size="sm"
        >
          {loading ? "Logging out..." : "Logout"}
        </Button>
      </div>

      {/* Welcome Banner */}
      <WelcomeBanner 
        username={currentUser?.username}
        role={currentUser?.role || 'admin'}
      />

      {/* Wallet Status */}
      {typeof window !== 'undefined' && (
        (() => {
          const WalletStatus = dynamic(() => import("@/components/wallet-status"), { ssr: false });
          return <WalletStatus />
        })()
      )}

      {/* Stats Overview */}
      {statsLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : dashboardStats ? (
        <>
          <DashboardStats stats={{
            totalDeals: dashboardStats.totalDeals,
            activeDeals: dashboardStats.activeDeals,
            pendingRequests: dashboardStats.pendingRequests,
            completedToday: dashboardStats.completedToday
          }} />

          {/* Quick Actions */}
          <QuickActions 
            isSuperAdmin={isSuperAdmin} 
            pendingRequestsCount={dashboardStats.pendingRequests}
          />

          {/* Recent Activity Section */}
          <RecentActivity activities={dashboardStats.recentActivity} />
        </>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">Failed to load dashboard statistics</p>
            <Button onClick={loadStats} variant="outline" className="mt-4">
              Retry
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}