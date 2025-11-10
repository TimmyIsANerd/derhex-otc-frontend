"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  CheckCircle, 
  AlertTriangle, 
  Info, 
  X,
  Wifi,
  WifiOff,
  Database,
  Shield
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface SystemStatus {
  blockchain: "connected" | "disconnected" | "syncing";
  database: "connected" | "disconnected";
  api: "healthy" | "degraded" | "down";
}

interface WelcomeBannerProps {
  username?: string;
  role: "super" | "admin";
  systemStatus?: SystemStatus;
  className?: string;
}

export function WelcomeBanner({ 
  username, 
  role, 
  systemStatus = {
    blockchain: "connected",
    database: "connected", 
    api: "healthy"
  },
  className 
}: WelcomeBannerProps) {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "connected":
      case "healthy":
        return "text-green-600";
      case "syncing":
      case "degraded":
        return "text-orange-600";
      case "disconnected":
      case "down":
        return "text-red-600";
      default:
        return "text-gray-600";
    }
  };

  const getStatusIcon = (service: string, status: string) => {
    const iconClass = "h-4 w-4";
    
    if (service === "blockchain") {
      return status === "connected" ? 
        <Wifi className={cn(iconClass, getStatusColor(status))} /> :
        <WifiOff className={cn(iconClass, getStatusColor(status))} />;
    }
    
    if (service === "database") {
      return <Database className={cn(iconClass, getStatusColor(status))} />;
    }
    
    return status === "healthy" ? 
      <CheckCircle className={cn(iconClass, getStatusColor(status))} /> :
      <AlertTriangle className={cn(iconClass, getStatusColor(status))} />;
  };

  const hasIssues = Object.values(systemStatus).some(status => 
    status === "disconnected" || status === "down" || status === "degraded"
  );

  return (
    <Card className={cn(
      "border-l-4 transition-all duration-300",
      hasIssues ? "border-l-orange-500 bg-orange-50/50 dark:bg-orange-950/20" : "border-l-green-500 bg-green-50/50 dark:bg-green-950/20",
      className
    )}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {hasIssues ? (
                <AlertTriangle className="h-5 w-5 text-orange-600" />
              ) : (
                <CheckCircle className="h-5 w-5 text-green-600" />
              )}
              <div>
                <h3 className="font-semibold">
                  Welcome back, {username || 'Admin'}!
                </h3>
                <p className="text-sm text-muted-foreground">
                  {hasIssues ? "Some services need attention" : "All systems operational"}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <Badge variant="secondary" className="gap-1">
                <Shield className="h-3 w-3" />
                {role === "super" ? "Super Admin" : "Admin"}
              </Badge>
              
              <div className="flex items-center gap-3 text-sm">
                <div className="flex items-center gap-1">
                  {getStatusIcon("blockchain", systemStatus.blockchain)}
                  <span className="hidden sm:inline">Blockchain</span>
                </div>
                <div className="flex items-center gap-1">
                  {getStatusIcon("database", systemStatus.database)}
                  <span className="hidden sm:inline">Database</span>
                </div>
                <div className="flex items-center gap-1">
                  {getStatusIcon("api", systemStatus.api)}
                  <span className="hidden sm:inline">API</span>
                </div>
              </div>
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsVisible(false)}
            className="h-8 w-8 p-0 hover:bg-background/80"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        
        {hasIssues && (
          <div className="mt-3 pt-3 border-t border-orange-200 dark:border-orange-800">
            <div className="flex items-center gap-2 text-sm text-orange-700 dark:text-orange-300">
              <Info className="h-4 w-4" />
              <span>
                System monitoring detected issues. Check individual services for details.
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}