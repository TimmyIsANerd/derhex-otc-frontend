"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { adminGetAdminDetails, type AdminDetails } from "@/services/admin";
import { AdminToasts } from "@/lib/toast-utils";
import { User, Shield, Calendar, Clock, Activity, Link as LinkIcon, Wallet, MessageCircle, Loader2, ShieldCheck, Crown } from "lucide-react";

interface ViewAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminId: string | null;
}

export default function ViewAdminModal({ isOpen, onClose, adminId }: ViewAdminModalProps) {
  const [admin, setAdmin] = useState<AdminDetails | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && adminId) {
      loadAdminDetails();
    } else {
      setAdmin(null);
    }
  }, [isOpen, adminId]);

  const loadAdminDetails = async () => {
    if (!adminId) return;
    
    setLoading(true);
    try {
      const data = await adminGetAdminDetails(adminId);
      setAdmin(data);
    } catch (error) {
      AdminToasts.loadFailed(error);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDateShort = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      'login': 'Logged In',
      'logout': 'Logged Out',
      'create_admin': 'Created Admin',
      'update_admin': 'Updated Admin',
      'delete_admin': 'Deleted Admin',
      'approve_request': 'Approved Request',
      'reject_request': 'Rejected Request',
      'close_contact': 'Closed Contact',
      'create_deal': 'Created Deal',
    };
    return labels[action] || action;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-gray-900 via-gray-900 to-gray-800 border-gray-700/50">
        <DialogHeader className="space-y-3 pb-6 border-b border-gray-700/50">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-3 text-2xl font-space-grotesk">
              <div className="p-2 rounded-lg bg-primary-500/10 border border-primary-500/20">
                <User className="h-6 w-6 text-primary-400" />
              </div>
              Administrator Profile
            </DialogTitle>
          </div>
          <DialogDescription className="text-gray-400">
            Comprehensive overview of administrator account and activity
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-4">
            <div className="relative">
              <div className="absolute inset-0 animate-ping">
                <div className="h-12 w-12 rounded-full bg-primary-500/20"></div>
              </div>
              <Loader2 className="h-12 w-12 animate-spin text-primary-500 relative z-10" />
            </div>
            <p className="text-sm text-gray-400 animate-pulse">Loading administrator details...</p>
          </div>
        ) : admin ? (
          <div className="space-y-6 pt-2">
            {/* Header Card with Avatar */}
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary-500/10 via-primary-600/5 to-transparent border border-primary-500/20 p-6">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
              <div className="relative flex items-start gap-6">
                <div className="relative">
                  <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/25">
                    <User className="h-10 w-10 text-white" />
                  </div>
                  {admin.role === 'super' && (
                    <div className="absolute -top-1 -right-1 p-1.5 rounded-lg bg-yellow-500 shadow-lg shadow-yellow-500/50">
                      <Crown className="h-4 w-4 text-yellow-900" />
                    </div>
                  )}
                </div>
                <div className="flex-1 space-y-3">
                  <div>
                    <h3 className="text-2xl font-bold font-space-grotesk text-white mb-1">
                      {admin.username}
                    </h3>
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant={admin.role === 'super' ? 'default' : 'secondary'}
                        className={admin.role === 'super' 
                          ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-yellow-950 border-yellow-400/50 shadow-lg shadow-yellow-500/25' 
                          : 'bg-gray-700 text-gray-200 border-gray-600'}
                      >
                        {admin.role === 'super' ? (
                          <><Crown className="h-3 w-3 mr-1" /> Super Administrator</>
                        ) : (
                          <><ShieldCheck className="h-3 w-3 mr-1" /> Administrator</>
                        )}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Joined {formatDateShort(admin.createdAt)}</span>
                    </div>
                    {admin.lastLogin && (
                      <>
                        <span className="text-gray-600">•</span>
                        <div className="flex items-center gap-1.5 text-gray-400">
                          <Clock className="h-3.5 w-3.5" />
                          <span>Last seen {formatDateShort(admin.lastLogin)}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Admin ID Card */}
            <Card className="bg-gray-800/50 border-gray-700/50 hover:border-gray-600/50 transition-colors">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Administrator ID</label>
                    <p className="text-sm mt-1.5 font-mono text-gray-300 bg-gray-900/50 px-3 py-2 rounded-lg inline-block">
                      {admin.id}
                    </p>
                  </div>
                  <Shield className="h-8 w-8 text-gray-600" />
                </div>
              </CardContent>
            </Card>

            {/* Linked Accounts */}
            <Card className="bg-gray-800/50 border-gray-700/50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 font-space-grotesk">
                  <div className="p-1.5 rounded-lg bg-primary-500/10">
                    <LinkIcon className="h-4 w-4 text-primary-400" />
                  </div>
                  Connected Accounts
                </CardTitle>
                <CardDescription>External services linked to this administrator</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Telegram */}
                <div className={`relative overflow-hidden rounded-xl p-4 transition-all duration-200 ${
                  admin.hasTelegramLinked 
                    ? 'bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 hover:border-blue-500/30' 
                    : 'bg-gray-900/50 border border-gray-700/50 hover:border-gray-600/50'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${
                        admin.hasTelegramLinked 
                          ? 'bg-blue-500/20 shadow-lg shadow-blue-500/10' 
                          : 'bg-gray-800'
                      }`}>
                        <MessageCircle className={`h-6 w-6 ${
                          admin.hasTelegramLinked ? 'text-blue-400' : 'text-gray-500'
                        }`} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white mb-0.5">Telegram</p>
                        {admin.hasTelegramLinked ? (
                          <div className="space-y-0.5">
                            <p className="text-sm text-blue-300">
                              {admin.tgUsername ? `@${admin.tgUsername}` : 'Connected'}
                            </p>
                            {admin.tgUserId && (
                              <p className="text-xs text-gray-500 font-mono">ID: {admin.tgUserId}</p>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-500">Not connected</p>
                        )}
                      </div>
                    </div>
                    <Badge 
                      variant={admin.hasTelegramLinked ? 'default' : 'outline'}
                      className={admin.hasTelegramLinked 
                        ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' 
                        : 'bg-gray-800 text-gray-400 border-gray-700'}
                    >
                      {admin.hasTelegramLinked ? '✓ Linked' : 'Not Linked'}
                    </Badge>
                  </div>
                </div>

                {/* Wallet */}
                <div className={`relative overflow-hidden rounded-xl p-4 transition-all duration-200 ${
                  admin.hasWalletLinked 
                    ? 'bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 hover:border-green-500/30' 
                    : 'bg-gray-900/50 border border-gray-700/50 hover:border-gray-600/50'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${
                        admin.hasWalletLinked 
                          ? 'bg-green-500/20 shadow-lg shadow-green-500/10' 
                          : 'bg-gray-800'
                      }`}>
                        <Wallet className={`h-6 w-6 ${
                          admin.hasWalletLinked ? 'text-green-400' : 'text-gray-500'
                        }`} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white mb-0.5">Wallet Address</p>
                        {admin.hasWalletLinked && admin.evmAddress ? (
                          <p className="text-sm text-green-300 font-mono">
                            {admin.evmAddress.slice(0, 10)}...{admin.evmAddress.slice(-8)}
                          </p>
                        ) : (
                          <p className="text-xs text-gray-500">Not connected</p>
                        )}
                      </div>
                    </div>
                    <Badge 
                      variant={admin.hasWalletLinked ? 'default' : 'outline'}
                      className={admin.hasWalletLinked 
                        ? 'bg-green-500/20 text-green-300 border-green-500/30' 
                        : 'bg-gray-800 text-gray-400 border-gray-700'}
                    >
                      {admin.hasWalletLinked ? '✓ Linked' : 'Not Linked'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Activity Timeline */}
            <Card className="bg-gray-800/50 border-gray-700/50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 font-space-grotesk">
                  <div className="p-1.5 rounded-lg bg-primary-500/10">
                    <Clock className="h-4 w-4 text-primary-400" />
                  </div>
                  Activity Timeline
                </CardTitle>
                <CardDescription>Key timestamps and account milestones</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-gradient-to-br from-primary-500/5 to-transparent border border-primary-500/10 hover:border-primary-500/20 transition-colors">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 rounded-lg bg-primary-500/10">
                        <Calendar className="h-4 w-4 text-primary-400" />
                      </div>
                      <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Account Created
                      </label>
                    </div>
                    <p className="text-base font-semibold text-white ml-11">{formatDate(admin.createdAt)}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-green-500/5 to-transparent border border-green-500/10 hover:border-green-500/20 transition-colors">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 rounded-lg bg-green-500/10">
                        <Clock className="h-4 w-4 text-green-400" />
                      </div>
                      <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Last Active
                      </label>
                    </div>
                    <p className="text-base font-semibold text-white ml-11">
                      {admin.lastLogin ? formatDate(admin.lastLogin) : 'Never logged in'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            {admin.recentActivity && admin.recentActivity.length > 0 && (
              <Card className="bg-gray-800/50 border-gray-700/50">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2 font-space-grotesk">
                    <div className="p-1.5 rounded-lg bg-primary-500/10">
                      <Activity className="h-4 w-4 text-primary-400" />
                    </div>
                    Recent Activity Log
                  </CardTitle>
                  <CardDescription>
                    Last {admin.recentActivity.length} actions performed by this administrator
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {admin.recentActivity.map((activity, index) => (
                      <div 
                        key={activity._id} 
                        className="group relative flex items-start gap-4 p-4 rounded-xl bg-gray-900/50 border border-gray-700/50 hover:border-primary-500/30 hover:bg-gray-900/80 transition-all duration-200"
                      >
                        {/* Timeline connector */}
                        {index < admin.recentActivity.length - 1 && (
                          <div className="absolute left-[22px] top-[52px] w-0.5 h-6 bg-gradient-to-b from-gray-600 to-transparent"></div>
                        )}
                        
                        {/* Activity icon */}
                        <div className="relative flex-shrink-0">
                          <div className="h-9 w-9 rounded-lg bg-primary-500/10 border border-primary-500/20 flex items-center justify-center group-hover:bg-primary-500/20 group-hover:border-primary-500/30 transition-colors">
                            <Activity className="h-4 w-4 text-primary-400" />
                          </div>
                        </div>

                        {/* Activity content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4 mb-1">
                            <p className="text-sm font-semibold text-white">
                              {getActionLabel(activity.action)}
                            </p>
                            <time className="text-xs text-gray-500 whitespace-nowrap">
                              {formatDateShort(activity.createdAt)}
                            </time>
                          </div>
                          
                          {activity.details && (
                            <p className="text-xs text-gray-400 mb-2 line-clamp-2">
                              {typeof activity.details === 'string' 
                                ? activity.details 
                                : JSON.stringify(activity.details).slice(0, 150)}
                            </p>
                          )}
                          
                          {activity.ipAddress && (
                            <div className="flex items-center gap-1.5 text-xs text-gray-600">
                              <div className="h-1 w-1 rounded-full bg-gray-600"></div>
                              <span className="font-mono">{activity.ipAddress}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-6 border-t border-gray-700/50">
              <Button 
                variant="outline" 
                onClick={onClose}
                className="border-gray-600 hover:bg-gray-800 hover:border-gray-500 transition-all"
              >
                Close
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 space-y-3">
            <div className="p-4 rounded-2xl bg-gray-800/50 border border-gray-700/50">
              <User className="h-12 w-12 text-gray-600" />
            </div>
            <p className="text-gray-400">No administrator data available</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
