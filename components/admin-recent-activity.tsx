"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, CheckCircle, AlertCircle, Clock, Users, Zap, Shield, FileText, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { RecentActivityItem } from "@/services/admin";

interface ActivityItem {
  id: string;
  type: "success" | "warning" | "info" | "pending";
  title: string;
  description?: string;
  timestamp: string;
  icon?: React.ReactNode;
}

interface RecentActivityProps {
  activities?: RecentActivityItem[];
  className?: string;
}

const activityTypeConfig = {
  success: {
    color: "bg-green-500",
    icon: CheckCircle,
    badgeVariant: "default" as const,
  },
  warning: {
    color: "bg-orange-500",
    icon: AlertCircle,
    badgeVariant: "secondary" as const,
  },
  info: {
    color: "bg-blue-500",
    icon: Zap,
    badgeVariant: "outline" as const,
  },
  pending: {
    color: "bg-gray-500",
    icon: Clock,
    badgeVariant: "secondary" as const,
  },
};

// Helper to format action names
function formatActionName(action: string): string {
  return action
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

// Helper to determine activity type from action
function getActivityType(action: string): "success" | "warning" | "info" | "pending" {
  if (action.includes('success') || action.includes('create') || action.includes('approved')) {
    return 'success';
  }
  if (action.includes('failed') || action.includes('violation') || action.includes('delete')) {
    return 'warning';
  }
  if (action.includes('view') || action.includes('list') || action.includes('access')) {
    return 'info';
  }
  return 'pending';
}

// Helper to format relative time
function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
}

// Convert API activities to display format
function convertActivities(apiActivities: RecentActivityItem[]): ActivityItem[] {
  return apiActivities.map((activity) => {
    const type = getActivityType(activity.action);
    const title = formatActionName(activity.action);
    const description = activity.admin 
      ? `By ${activity.admin.username} (${activity.admin.role})`
      : 'System action';
    
    return {
      id: activity.id,
      type,
      title,
      description,
      timestamp: formatRelativeTime(activity.createdAt),
    };
  });
}

export function RecentActivity({ activities = [], className }: RecentActivityProps) {
  const displayActivities = convertActivities(activities);
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Recent Activity
          <Badge variant="secondary" className="ml-auto">
            {displayActivities.length} items
          </Badge>
        </CardTitle>
        <CardDescription>
          Latest actions and system updates
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {displayActivities.map((activity) => {
            const config = activityTypeConfig[activity.type];
            const IconComponent = config.icon;
            
            return (
              <div 
                key={activity.id}
                className="flex items-start gap-4 p-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className={cn("h-2 w-2 rounded-full", config.color)}></div>
                  <div className="h-8 w-8 rounded-full bg-background border flex items-center justify-center group-hover:scale-110 transition-transform">
                    <IconComponent className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-tight">{activity.title}</p>
                      {activity.description && (
                        <p className="text-xs text-muted-foreground">{activity.description}</p>
                      )}
                    </div>
                    <Badge variant={config.badgeVariant} className="text-xs shrink-0">
                      {activity.timestamp}
                    </Badge>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {displayActivities.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No recent activity</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}