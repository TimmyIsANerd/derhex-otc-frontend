"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color: "primary" | "green" | "orange" | "blue" | "red";
  className?: string;
}

const colorVariants = {
  primary: {
    border: "border-l-primary",
    bg: "from-primary/5",
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
  },
  green: {
    border: "border-l-green-500",
    bg: "from-green-500/5",
    iconBg: "bg-green-500/10",
    iconColor: "text-green-500",
  },
  orange: {
    border: "border-l-orange-500",
    bg: "from-orange-500/5",
    iconBg: "bg-orange-500/10",
    iconColor: "text-orange-500",
  },
  blue: {
    border: "border-l-blue-500",
    bg: "from-blue-500/5",
    iconBg: "bg-blue-500/10",
    iconColor: "text-blue-500",
  },
  red: {
    border: "border-l-red-500",
    bg: "from-red-500/5",
    iconBg: "bg-red-500/10",
    iconColor: "text-red-500",
  },
};

export function StatCard({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  color, 
  className 
}: StatCardProps) {
  const variant = colorVariants[color];

  return (
    <Card className={cn(
      "border-l-4 bg-gradient-to-br to-transparent hover:shadow-md transition-all duration-200 hover:scale-[1.02]",
      variant.border,
      variant.bg,
      className
    )}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold">{value}</p>
              {trend && (
                <Badge 
                  variant={trend.isPositive ? "default" : "destructive"}
                  className="text-xs"
                >
                  {trend.isPositive ? "+" : ""}{trend.value}%
                </Badge>
              )}
            </div>
          </div>
          <div className={cn(
            "h-12 w-12 rounded-full flex items-center justify-center transition-colors",
            variant.iconBg
          )}>
            <Icon className={cn("h-6 w-6", variant.iconColor)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface DashboardStatsProps {
  stats: {
    totalDeals: number;
    activeDeals: number;
    pendingRequests: number;
    completedToday: number;
  };
  className?: string;
}

import { TrendingUp, Activity, Clock, CheckCircle } from "lucide-react";

export function DashboardStats({ stats, className }: DashboardStatsProps) {
  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6", className)}>
      <StatCard
        title="Total Deals"
        value={stats.totalDeals}
        icon={TrendingUp}
        color="primary"
        trend={{ value: 12, isPositive: true }}
      />
      <StatCard
        title="Active Deals"
        value={stats.activeDeals}
        icon={Activity}
        color="green"
        trend={{ value: 8, isPositive: true }}
      />
      <StatCard
        title="Pending Requests"
        value={stats.pendingRequests}
        icon={Clock}
        color="orange"
        trend={{ value: 3, isPositive: false }}
      />
      <StatCard
        title="Completed Today"
        value={stats.completedToday}
        icon={CheckCircle}
        color="blue"
        trend={{ value: 25, isPositive: true }}
      />
    </div>
  );
}