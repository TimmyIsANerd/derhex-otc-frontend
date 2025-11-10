"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  MessageSquare, 
  Settings, 
  Users, 
  AlertCircle,
  ArrowRight,
  Zap,
  Shield,
  Eye,
  FileText,
  BarChart3
} from "lucide-react";

interface QuickActionsProps {
  isSuperAdmin: boolean;
  pendingRequestsCount: number;
  className?: string;
}

export function QuickActions({ isSuperAdmin, pendingRequestsCount, className }: QuickActionsProps) {
  const quickActionItems = [
    // Create Deal Card
    {
      id: "create-deal",
      title: "Deal Creation",
      description: isSuperAdmin 
        ? "Create secure on-chain escrow contracts for assigned requests"
        : "View and monitor existing deals and their status",
      icon: Plus,
      color: "primary",
      href: isSuperAdmin ? "/admin/deals?create=1" : "/admin/deals",
      buttonText: isSuperAdmin ? "Create New Deal" : "View Deals",
      buttonVariant: isSuperAdmin ? "default" : "secondary",
      badge: isSuperAdmin ? { text: "Create", icon: Zap } : null,
    },
    // Contact Requests Card
    {
      id: "contact-requests",
      title: "Contact Requests",
      description: "Manage user contact requests and assign them to appropriate deals",
      icon: MessageSquare,
      color: "indigo",
      href: "/admin/deals",
      buttonText: "Manage Requests",
      buttonVariant: "default",
      badge: pendingRequestsCount > 0 ? { 
        text: `${pendingRequestsCount} Pending`, 
        icon: AlertCircle,
        variant: "outline"
      } : null,
    },
    // Admin Management / Settings Card
    isSuperAdmin ? {
      id: "admin-management",
      title: "Admin Management",
      description: "Create, edit, and manage administrator accounts and permissions",
      icon: Users,
      color: "blue",
      href: "/admin/admins",
      buttonText: "Manage Admins",
      buttonVariant: "default",
      badge: { text: "Super Admin", icon: Shield },
    } : {
      id: "account-settings",
      title: "Account Settings",
      description: "Manage your account preferences and linked services",
      icon: Settings,
      color: "gray",
      href: "/admin/setup",
      buttonText: "Open Settings",
      buttonVariant: "secondary",
      badge: { text: "Personal", variant: "outline" },
    }
  ].filter(Boolean);

  // Additional quick actions for super admins
  const additionalActions = isSuperAdmin ? [
    {
      id: "analytics",
      title: "Analytics & Reports",
      description: "View platform statistics and generate reports",
      icon: BarChart3,
      color: "purple",
      href: "/admin/analytics",
      buttonText: "View Analytics",
      buttonVariant: "outline",
    },
    {
      id: "audit-logs",
      title: "Audit Logs",
      description: "Review system activities and security events",
      icon: FileText,
      color: "emerald",
      href: "/admin/audit",
      buttonText: "View Logs",
      buttonVariant: "outline",
    }
  ] : [];

  const colorClasses = {
    primary: {
      border: "hover:border-primary/20",
      iconBg: "bg-primary/10 group-hover:bg-primary/20",
      iconColor: "text-primary",
      buttonBg: "bg-primary hover:bg-primary/90"
    },
    indigo: {
      border: "hover:border-indigo-500/20",
      iconBg: "bg-indigo-500/10 group-hover:bg-indigo-500/20",
      iconColor: "text-indigo-500",
      buttonBg: "bg-indigo-600 hover:bg-indigo-700"
    },
    blue: {
      border: "hover:border-blue-500/20",
      iconBg: "bg-blue-500/10 group-hover:bg-blue-500/20",
      iconColor: "text-blue-500",
      buttonBg: "bg-blue-600 hover:bg-blue-700"
    },
    gray: {
      border: "hover:border-gray-500/20",
      iconBg: "bg-gray-500/10 group-hover:bg-gray-500/20",
      iconColor: "text-gray-500",
      buttonBg: "bg-gray-600 hover:bg-gray-700"
    },
    purple: {
      border: "hover:border-purple-500/20",
      iconBg: "bg-purple-500/10 group-hover:bg-purple-500/20",
      iconColor: "text-purple-500",
      buttonBg: "bg-purple-600 hover:bg-purple-700"
    },
    emerald: {
      border: "hover:border-emerald-500/20",
      iconBg: "bg-emerald-500/10 group-hover:bg-emerald-500/20",
      iconColor: "text-emerald-500",
      buttonBg: "bg-emerald-600 hover:bg-emerald-700"
    }
  };

  return (
    <div className={className}>
      {/* Main Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
        {quickActionItems.map((action) => {
          const Icon = action.icon;
          const colors = colorClasses[action.color as keyof typeof colorClasses];
          
          return (
            <Card key={action.id} className={`group hover:shadow-lg transition-all duration-300 hover:scale-[1.02] border-2 ${colors.border}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className={`h-12 w-12 rounded-lg flex items-center justify-center transition-colors ${colors.iconBg}`}>
                    <Icon className={`h-6 w-6 ${colors.iconColor}`} />
                  </div>
                  {action.badge && (
                    <Badge 
                      variant={action.badge.variant || "default"} 
                      className={action.badge.variant === "outline" ? "border-orange-500/20 text-orange-600" : ""}
                    >
                      {action.badge.icon && <action.badge.icon className="w-3 h-3 mr-1" />}
                      {action.badge.text}
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-xl">{action.title}</CardTitle>
                <CardDescription>{action.description}</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <Button 
                  asChild 
                  className={`w-full transition-colors ${action.buttonVariant === 'default' ? colors.buttonBg : ''}`}
                  variant={action.buttonVariant as any}
                >
                  <Link href={action.href}>
                    {action.buttonText}
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Additional Actions for Super Admins */}
      {additionalActions.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4 text-muted-foreground">Additional Tools</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {additionalActions.map((action) => {
              const Icon = action.icon;
              const colors = colorClasses[action.color as keyof typeof colorClasses];
              
              return (
                <Card key={action.id} className={`group hover:shadow-md transition-all duration-200 hover:scale-[1.01] border ${colors.border}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className={`h-10 w-10 rounded-lg flex items-center justify-center transition-colors ${colors.iconBg}`}>
                        <Icon className={`h-5 w-5 ${colors.iconColor}`} />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium">{action.title}</h4>
                        <p className="text-sm text-muted-foreground">{action.description}</p>
                      </div>
                      <Button asChild variant={action.buttonVariant as any} size="sm">
                        <Link href={action.href}>
                          {action.buttonText}
                          <Eye className="w-3 h-3 ml-1" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}