"use client"

import { useState, useEffect } from "react";
import { 
  User, 
  Calendar, 
  Clock, 
  MessageCircle, 
  Wallet, 
  Shield, 
  ShieldCheck,
  Edit,
  Trash2,
  Activity
} from "lucide-react";

import { adminGetAdminDetails, AdminDetails } from "@/services/admin";
import { AdminToasts } from "@/lib/toast-utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";

interface AdminDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminId: string | null;
  onEditAdmin: (admin: AdminDetails) => void;
  onDeleteAdmin: (admin: AdminDetails) => void;
}

export default function AdminDetailsModal({
  isOpen,
  onClose,
  adminId,
  onEditAdmin,
  onDeleteAdmin,
}: AdminDetailsModalProps) {
  const [admin, setAdmin] = useState<AdminDetails | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && adminId) {
      fetchAdminDetails();
    }
  }, [isOpen, adminId]);

  const fetchAdminDetails = async () => {
    if (!adminId) return;

    setIsLoading(true);
    try {
      const adminDetails = await adminGetAdminDetails(adminId);
      setAdmin(adminDetails);
    } catch (error) {
      AdminToasts.loadFailed(error);
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return "Less than an hour ago";
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    
    return formatDate(dateString);
  };

  const getActionIcon = (action: string) => {
    if (action.includes('login')) return <User className="h-3 w-3" />;
    if (action.includes('admin')) return <Shield className="h-3 w-3" />;
    if (action.includes('wallet')) return <Wallet className="h-3 w-3" />;
    if (action.includes('telegram')) return <MessageCircle className="h-3 w-3" />;
    return <Activity className="h-3 w-3" />;
  };

  const getActionColor = (action: string) => {
    if (action.includes('delete')) return "text-red-500";
    if (action.includes('create')) return "text-green-500";
    if (action.includes('update')) return "text-blue-500";
    if (action.includes('login')) return "text-purple-500";
    return "text-gray-500";
  };

  if (!admin && !isLoading) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Admin Details
          </DialogTitle>
          <DialogDescription>
            Detailed information and activity history for this administrator.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            <p className="text-sm text-muted-foreground">Loading admin details...</p>
          </div>
        ) : admin ? (
          <ScrollArea className="max-h-[70vh]">
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Basic Information</h3>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEditAdmin(admin)}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => onDeleteAdmin(admin)}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Username</span>
                    </div>
                    <p className="text-sm pl-6">{admin.username}</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      {admin.role === 'super' ? (
                        <ShieldCheck className="h-4 w-4 text-orange-500" />
                      ) : (
                        <Shield className="h-4 w-4 text-blue-500" />
                      )}
                      <span className="text-sm font-medium">Role</span>
                    </div>
                    <Badge 
                      variant={admin.role === 'super' ? 'default' : 'secondary'}
                      className="ml-6"
                    >
                      {admin.role === 'super' ? 'Super Admin' : 'Admin'}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Created</span>
                    </div>
                    <p className="text-sm pl-6">{formatDate(admin.createdAt)}</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Last Login</span>
                    </div>
                    <p className="text-sm pl-6">
                      {admin.lastLogin ? formatRelativeTime(admin.lastLogin) : 'Never'}
                    </p>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Linked Accounts */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Linked Accounts</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Telegram Account */}
                  <div className="rounded-lg border p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <MessageCircle className="h-4 w-4 text-blue-500" />
                      <span className="font-medium">Telegram</span>
                      <Badge variant={admin.hasTelegramLinked ? "default" : "secondary"}>
                        {admin.hasTelegramLinked ? "Linked" : "Not Linked"}
                      </Badge>
                    </div>
                    {admin.hasTelegramLinked ? (
                      <div className="space-y-1 text-sm">
                        <p><strong>Username:</strong> @{admin.tgUsername}</p>
                        <p><strong>User ID:</strong> {admin.tgUserId}</p>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No Telegram account linked
                      </p>
                    )}
                  </div>

                  {/* Wallet Account */}
                  <div className="rounded-lg border p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Wallet className="h-4 w-4 text-green-500" />
                      <span className="font-medium">Wallet</span>
                      <Badge variant={admin.hasWalletLinked ? "default" : "secondary"}>
                        {admin.hasWalletLinked ? "Linked" : "Not Linked"}
                      </Badge>
                    </div>
                    {admin.hasWalletLinked ? (
                      <div className="space-y-1 text-sm">
                        <p><strong>Address:</strong></p>
                        <p className="font-mono text-xs break-all bg-muted p-2 rounded">
                          {admin.evmAddress}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No wallet linked
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Recent Activity */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Recent Activity</h3>
                
                {admin.recentActivity && admin.recentActivity.length > 0 ? (
                  <div className="space-y-2">
                    {admin.recentActivity.slice(0, 10).map((activity) => (
                      <div
                        key={activity._id}
                        className="flex items-start gap-3 p-3 rounded-lg border bg-muted/50"
                      >
                        <div className={`mt-0.5 ${getActionColor(activity.action)}`}>
                          {getActionIcon(activity.action)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium capitalize">
                              {activity.action.replace(/_/g, ' ')}
                            </p>
                            <span className="text-xs text-muted-foreground">
                              {formatRelativeTime(activity.createdAt)}
                            </span>
                          </div>
                          {activity.details && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {typeof activity.details === 'string' 
                                ? activity.details 
                                : JSON.stringify(activity.details)
                              }
                            </p>
                          )}
                          {activity.ipAddress && (
                            <p className="text-xs text-muted-foreground">
                              IP: {activity.ipAddress}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No recent activity recorded
                  </p>
                )}
              </div>
            </div>
          </ScrollArea>
        ) : null}

        <div className="flex justify-end pt-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}