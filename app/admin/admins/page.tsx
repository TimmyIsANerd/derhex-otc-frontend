"use client";

import { useState, useEffect } from "react";
import { adminListAdmins, type AdminListItem } from "@/services/admin";
import { AdminTableSkeleton, AdminStatsSkeleton } from "@/components/ui/skeleton-loader";
import { AdminToasts } from "@/lib/toast-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, UserPlus, Shield, ShieldCheck, RefreshCw, ChevronDown, ChevronUp, MoreVertical } from "lucide-react";
import { SuperAdminGuard } from "@/components/route-guard";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import CreateAdminModal from "@/components/create-admin-modal";
import ViewAdminModal from "@/components/view-admin-modal";

export default function AdminManagementPage() {
  return (
    <SuperAdminGuard>
      <AdminManagementContent />
    </SuperAdminGuard>
  );
}

function AdminManagementContent() {
  const [admins, setAdmins] = useState<AdminListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0
  });

  useEffect(() => {
    loadAdmins();
  }, [pagination.page]);

  const loadAdmins = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      
      const response = await adminListAdmins({
        page: pagination.page,
        limit: pagination.limit
      });
      
      setAdmins(response.data);
      setPagination(prev => ({
        ...prev,
        total: response.pagination.total
      }));
    } catch (error) {
      AdminToasts.loadFailed(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    loadAdmins(true);
  };

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handleViewAdmin = (adminId: string) => {
    setSelectedAdminId(adminId);
    setShowViewModal(true);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-space-grotesk text-2xl">Admin Management</h2>
            <p className="text-sm text-gray-400">Manage administrator accounts</p>
          </div>
        </div>
        
        {/* Stats skeleton */}
        <AdminStatsSkeleton />
        
        {/* Table skeleton */}
        <AdminTableSkeleton />
      </div>
    );
  }

  return (
    <>
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-space-grotesk text-2xl">Admin Management</h2>
          <p className="text-sm text-gray-400">Manage administrator accounts</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 transition-all duration-200 hover:bg-gray-800 hover:border-gray-600 hover:shadow-md disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 transition-transform duration-300 ${refreshing ? 'animate-spin' : 'hover:rotate-180'}`} />
            <span className="hidden sm:inline">{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </Button>
          <Button onClick={() => setShowCreateModal(true)} className="bg-blue-600 hover:bg-blue-700 transition-all duration-200 hover:shadow-lg hover:shadow-blue-500/25 hover:scale-105 active:scale-95">
            <UserPlus className="mr-2 h-4 w-4 transition-transform duration-150 group-hover:scale-110" />
            <span className="hidden sm:inline">Create Admin</span>
            <span className="sm:hidden">Create</span>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="transition-all duration-200 hover:shadow-lg hover:shadow-blue-500/10 hover:border-blue-500/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Admins</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold transition-colors duration-200 hover:text-blue-400">
              {pagination.total}
            </div>
          </CardContent>
        </Card>
        <Card className="transition-all duration-200 hover:shadow-lg hover:shadow-green-500/10 hover:border-green-500/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Super Admins</CardTitle>
            <ShieldCheck className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold transition-colors duration-200 hover:text-green-400">
              {admins.filter(admin => admin.role === 'super').length}
            </div>
          </CardContent>
        </Card>
        <Card className="transition-all duration-200 hover:shadow-lg hover:shadow-purple-500/10 hover:border-purple-500/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Regular Admins</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold transition-colors duration-200 hover:text-purple-400">
              {admins.filter(admin => admin.role === 'admin').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Admin List */}
      {admins.length === 0 ? (
        <EmptyState onCreate={() => setShowCreateModal(true)} />
      ) : (
        <AdminTable 
          admins={admins} 
          onRefresh={handleRefresh}
          isRefreshing={refreshing}
          onViewAdmin={handleViewAdmin}
        />
      )}

      {/* Pagination */}
      {pagination.total > pagination.limit && (
        <PaginationControls 
          pagination={pagination}
          onPageChange={handlePageChange}
        />
      )}
    </div>

    <CreateAdminModal
      isOpen={showCreateModal}
      onClose={() => setShowCreateModal(false)}
      onAdminCreated={handleRefresh}
    />
    
    <ViewAdminModal
      isOpen={showViewModal}
      onClose={() => {
        setShowViewModal(false);
        setSelectedAdminId(null);
      }}
      adminId={selectedAdminId}
    />
    </>
  );
}

// Empty State Component
function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <Card className="transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/10">
      <CardContent className="flex flex-col items-center justify-center py-12">
        <div className="animate-pulse">
          <Users className="h-12 w-12 text-gray-400 mb-4 transition-colors duration-300 hover:text-blue-400" />
        </div>
        <h3 className="text-lg font-semibold mb-2 animate-in fade-in-0 slide-in-from-bottom-2 duration-500">
          No administrators found
        </h3>
        <p className="text-sm text-gray-400 text-center mb-4 animate-in fade-in-0 slide-in-from-bottom-3 duration-700">
          Get started by creating your first administrator account.
        </p>
        <Button onClick={onCreate} className="bg-blue-600 hover:bg-blue-700 transition-all duration-200 hover:shadow-lg hover:shadow-blue-500/25 hover:scale-105 active:scale-95 animate-in fade-in-0 slide-in-from-bottom-4 duration-1000">
          <UserPlus className="mr-2 h-4 w-4 transition-transform duration-150 group-hover:scale-110" />
          Create First Admin
        </Button>
      </CardContent>
    </Card>
  );
}

// Admin Table Component
function AdminTable({ 
  admins, 
  onRefresh,
  isRefreshing = false,
  onViewAdmin
}: { 
  admins: AdminListItem[]; 
  onRefresh: () => void;
  isRefreshing?: boolean;
  onViewAdmin: (adminId: string) => void;
}) {
  const [sortField, setSortField] = useState<keyof AdminListItem>('username');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'super'>('all');
  const [filterLinked, setFilterLinked] = useState<'all' | 'telegram' | 'wallet' | 'both'>('all');

  // Sort and filter admins
  const filteredAndSortedAdmins = admins
    .filter(admin => {
      if (filterRole !== 'all' && admin.role !== filterRole) return false;
      if (filterLinked === 'telegram' && !admin.hasTelegramLinked) return false;
      if (filterLinked === 'wallet' && !admin.hasWalletLinked) return false;
      if (filterLinked === 'both' && (!admin.hasTelegramLinked || !admin.hasWalletLinked)) return false;
      return true;
    })
    .sort((a, b) => {
      const aValue = a[sortField];
      const bValue = b[sortField];
      
      if (aValue === bValue) return 0;
      
      const comparison = aValue < bValue ? -1 : 1;
      return sortDirection === 'asc' ? comparison : -comparison;
    });

  const handleSort = (field: keyof AdminListItem) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatLastLogin = (lastLogin?: string) => {
    if (!lastLogin) return 'Never';
    return new Date(lastLogin).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Administrators</CardTitle>
        <CardDescription>
          Manage admin accounts, roles, and permissions
        </CardDescription>
        
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 pt-4">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium whitespace-nowrap">Role:</label>
            <select 
              value={filterRole} 
              onChange={(e) => setFilterRole(e.target.value as any)}
              className="rounded border border-gray-700 bg-gray-800 px-3 py-2 text-sm min-w-0 flex-1 sm:flex-none sm:w-32"
            >
              <option value="all">All Roles</option>
              <option value="super">Super Admin</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium whitespace-nowrap">Linked:</label>
            <select 
              value={filterLinked} 
              onChange={(e) => setFilterLinked(e.target.value as any)}
              className="rounded border border-gray-700 bg-gray-800 px-3 py-2 text-sm min-w-0 flex-1 sm:flex-none sm:w-36"
            >
              <option value="all">All</option>
              <option value="telegram">Telegram Only</option>
              <option value="wallet">Wallet Only</option>
              <option value="both">Both Linked</option>
            </select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Desktop Table View */}
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead 
                  className="cursor-pointer hover:text-white"
                  onClick={() => handleSort('username')}
                >
                  Username {sortField === 'username' && (sortDirection === 'asc' ? '↑' : '↓')}
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:text-white"
                  onClick={() => handleSort('role')}
                >
                  Role {sortField === 'role' && (sortDirection === 'asc' ? '↑' : '↓')}
                </TableHead>
                <TableHead>Linked Accounts</TableHead>
                <TableHead 
                  className="cursor-pointer hover:text-white"
                  onClick={() => handleSort('createdAt')}
                >
                  Created {sortField === 'createdAt' && (sortDirection === 'asc' ? '↑' : '↓')}
                </TableHead>
                <TableHead>Last Login</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedAdmins.map((admin) => (
                <TableRow 
                  key={admin.id} 
                  className="transition-colors duration-150 hover:bg-gray-800/50 group"
                >
                  <TableCell className="font-medium transition-colors duration-150 group-hover:text-white">
                    {admin.username}
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant={admin.role === 'super' ? 'default' : 'secondary'}
                      className="transition-all duration-150 group-hover:shadow-sm"
                    >
                      {admin.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      {admin.hasTelegramLinked && (
                        <Badge 
                          variant="outline" 
                          className="text-xs transition-all duration-150 group-hover:border-blue-400/50 group-hover:text-blue-300"
                        >
                          TG: {admin.tgUsername || 'Linked'}
                        </Badge>
                      )}
                      {admin.hasWalletLinked && (
                        <Badge 
                          variant="outline" 
                          className="text-xs transition-all duration-150 group-hover:border-green-400/50 group-hover:text-green-300"
                        >
                          Wallet: {admin.evmAddress ? `${admin.evmAddress.slice(0, 6)}...${admin.evmAddress.slice(-4)}` : 'Linked'}
                        </Badge>
                      )}
                      {!admin.hasTelegramLinked && !admin.hasWalletLinked && (
                        <span className="text-sm text-gray-400 transition-colors duration-150 group-hover:text-gray-300">
                          None
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-gray-400 transition-colors duration-150 group-hover:text-gray-300">
                    {formatDate(admin.createdAt)}
                  </TableCell>
                  <TableCell className="text-sm text-gray-400 transition-colors duration-150 group-hover:text-gray-300">
                    {formatLastLogin(admin.lastLogin)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end space-x-2 opacity-70 group-hover:opacity-100 transition-opacity duration-150">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => onViewAdmin(admin.id)}
                        className="transition-all duration-150 hover:bg-blue-600 hover:border-blue-600 hover:text-white"
                      >
                        View
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="transition-all duration-150 hover:bg-yellow-600 hover:border-yellow-600 hover:text-white"
                      >
                        Edit
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        className="transition-all duration-150 hover:bg-red-600 hover:shadow-lg hover:shadow-red-500/25"
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-4">
          {filteredAndSortedAdmins.map((admin) => (
            <MobileAdminCard 
              key={admin.id} 
              admin={admin} 
              formatDate={formatDate}
              formatLastLogin={formatLastLogin}
              onViewAdmin={onViewAdmin}
            />
          ))}
        </div>

        {filteredAndSortedAdmins.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-400">No administrators match the current filters.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Mobile Admin Card Component with Collapsible Details
function MobileAdminCard({ 
  admin, 
  formatDate, 
  formatLastLogin,
  onViewAdmin
}: { 
  admin: AdminListItem;
  formatDate: (date: string) => string;
  formatLastLogin: (date?: string) => string;
  onViewAdmin: (adminId: string) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="border border-gray-800 rounded-lg overflow-hidden transition-all duration-200 hover:border-gray-700 hover:shadow-lg hover:shadow-gray-900/20">
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-medium text-base transition-colors duration-150 hover:text-white">
                {admin.username}
              </h4>
              <Badge 
                variant={admin.role === 'super' ? 'default' : 'secondary'}
                className="text-xs transition-all duration-150 hover:shadow-sm"
              >
                {admin.role}
              </Badge>
            </div>
            
            {/* Quick info - always visible */}
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <span>Created {formatDate(admin.createdAt)}</span>
              {(admin.hasTelegramLinked || admin.hasWalletLinked) && (
                <>
                  <span>•</span>
                  <div className="flex items-center gap-1">
                    {admin.hasTelegramLinked && (
                      <Badge variant="outline" className="text-xs px-1 py-0">TG</Badge>
                    )}
                    {admin.hasWalletLinked && (
                      <Badge variant="outline" className="text-xs px-1 py-0">Wallet</Badge>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
          
          {/* Actions dropdown for mobile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-32">
              <DropdownMenuItem onClick={() => onViewAdmin(admin.id)}>View</DropdownMenuItem>
              <DropdownMenuItem>Edit</DropdownMenuItem>
              <DropdownMenuItem className="text-red-400">Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Collapsible details */}
        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="w-full justify-between p-2 h-8 text-sm text-gray-400 hover:text-white transition-all duration-200 hover:bg-gray-800/50"
            >
              <span>{isExpanded ? 'Hide details' : 'Show details'}</span>
              <div className="transition-transform duration-200">
                {isExpanded ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </div>
            </Button>
          </CollapsibleTrigger>
          
          <CollapsibleContent className="space-y-3 pt-3 border-t border-gray-800 mt-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-top-1 data-[state=open]:slide-in-from-top-1">
            {/* Linked Accounts Details */}
            <div>
              <span className="text-sm font-medium text-gray-300">Linked Accounts</span>
              <div className="mt-1 space-y-1">
                {admin.hasTelegramLinked ? (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Telegram:</span>
                    <Badge variant="outline" className="text-xs">
                      {admin.tgUsername || 'Connected'}
                    </Badge>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Telegram:</span>
                    <span className="text-gray-500 text-xs">Not linked</span>
                  </div>
                )}
                
                {admin.hasWalletLinked ? (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Wallet:</span>
                    <Badge variant="outline" className="text-xs font-mono">
                      {admin.evmAddress ? 
                        `${admin.evmAddress.slice(0, 6)}...${admin.evmAddress.slice(-4)}` : 
                        'Connected'
                      }
                    </Badge>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Wallet:</span>
                    <span className="text-gray-500 text-xs">Not linked</span>
                  </div>
                )}
              </div>
            </div>

            {/* Activity Information */}
            <div>
              <span className="text-sm font-medium text-gray-300">Activity</span>
              <div className="mt-1 space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">Created:</span>
                  <span className="text-gray-300">{formatDate(admin.createdAt)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">Last Login:</span>
                  <span className="text-gray-300">{formatLastLogin(admin.lastLogin)}</span>
                </div>
              </div>
            </div>

            {/* Action buttons - expanded view */}
            <div className="flex gap-2 pt-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => onViewAdmin(admin.id)}
                className="flex-1 transition-all duration-150 hover:bg-blue-600 hover:border-blue-600 hover:text-white hover:shadow-md"
              >
                View Details
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="flex-1 transition-all duration-150 hover:bg-yellow-600 hover:border-yellow-600 hover:text-white hover:shadow-md"
              >
                Edit
              </Button>
              <Button 
                variant="destructive" 
                size="sm" 
                className="flex-1 transition-all duration-150 hover:bg-red-600 hover:shadow-lg hover:shadow-red-500/25"
              >
                Delete
              </Button>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
}

// Pagination Controls Component
function PaginationControls({ 
  pagination, 
  onPageChange 
}: { 
  pagination: { page: number; limit: number; total: number };
  onPageChange: (page: number) => void;
}) {
  const totalPages = Math.ceil(pagination.total / pagination.limit);
  
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
      <p className="text-sm text-gray-400 order-2 sm:order-1">
        Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
        {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
        {pagination.total} administrators
      </p>
      <div className="flex items-center space-x-2 order-1 sm:order-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={pagination.page <= 1}
        >
          Previous
        </Button>
        <span className="text-sm px-2">
          Page {pagination.page} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={pagination.page >= totalPages}
        >
          Next
        </Button>
      </div>
    </div>
  );
}