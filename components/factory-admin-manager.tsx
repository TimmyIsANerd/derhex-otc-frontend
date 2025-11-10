"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Shield,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  ExternalLink,
  RefreshCw
} from "lucide-react";
import { toast } from "sonner";
import { isAddress } from "viem";
import { adminAddFactoryAdmin, adminGetChains, adminGetFactoryAdmins, adminRemoveFactoryAdmin, adminGetMe } from "@/services/admin";

export default function FactoryAdminManager() {
  const [chains, setChains] = useState<{ chainId: number; name: string }[]>([]);
  const [selectedChainId, setSelectedChainId] = useState<number>(11155931);

  const [superAdmin, setSuperAdmin] = useState<string>("");
  const [admins, setAdmins] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [newAdminAddress, setNewAdminAddress] = useState("");
  const [meRole, setMeRole] = useState<'admin' | 'super' | null>(null);

  const isAddressValid = useMemo(() => newAdminAddress ? isAddress(newAdminAddress) : false, [newAdminAddress]);
  const canManage = meRole === 'super';

  useEffect(() => {
    (async () => {
      try {
        const list = await adminGetChains();
        const mapped = list.map(c => ({ chainId: c.chainId, name: c.name }));
        setChains(mapped);
        if (mapped.length) setSelectedChainId(mapped[0].chainId);
      } catch {}
      try {
        const me = await adminGetMe();
        setMeRole(me.role);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      if (!selectedChainId) return;
      setLoading(true);
      try {
        const res = await adminGetFactoryAdmins(selectedChainId);
        setSuperAdmin(res.superAdmin);
        setAdmins(res.admins || []);
      } catch {
        toast.error("Failed to load factory admins");
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedChainId, refreshKey]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  const formatAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`;

  const getExplorerUrl = (address: string) => {
    if (selectedChainId === 11155931) return `https://explorer.testnet.riselabs.xyz/address/${address}`;
    if (selectedChainId === 97) return `https://testnet.bscscan.com/address/${address}`;
    return `https://etherscan.io/address/${address}`;
  };

  const handleAddAdmin = async () => {
    if (!isAddressValid) {
      toast.error("Invalid address", { description: "Please enter a valid Ethereum address" });
      return;
    }
    try {
      setLoading(true);
      const res = await adminAddFactoryAdmin({ chainId: selectedChainId, adminAddress: newAdminAddress });
      toast.success("Factory admin added", { description: formatAddress(newAdminAddress) });
      setNewAdminAddress("");
      setRefreshKey(k => k + 1);
    } catch (e: any) {
      toast.error("Failed to add factory admin", { description: e?.message });
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveAdmin = async (addr: string) => {
    try {
      setLoading(true);
      const res = await adminRemoveFactoryAdmin({ chainId: selectedChainId, adminAddress: addr });
      toast.success("Factory admin removed", { description: formatAddress(addr) });
      setRefreshKey(k => k + 1);
    } catch (e: any) {
      toast.error("Failed to remove factory admin", { description: e?.message });
    } finally {
      setLoading(false);
    }
  };

  const adminsList = admins || [];
  const totalAdmins = adminsList.length + (superAdmin ? 1 : 0);
  const chainName = chains.find(c => c.chainId === selectedChainId)?.name || `Chain ${selectedChainId}`;

  return (
    <Card className="border-purple-500/20 bg-purple-500/5">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/10">
              <Shield className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <CardTitle className="text-lg">Factory Admin Management</CardTitle>
              <CardDescription className="text-foreground/70">
                Manage authorized admins for the OTC Deal Factory
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Select value={String(selectedChainId)} onValueChange={(v) => setSelectedChainId(Number(v))}>
              <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {chains.map((c) => (
                  <SelectItem key={c.chainId} value={String(c.chainId)}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRefreshKey(k => k + 1)}
              disabled={loading}
              className="gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Factory Contract Info */}
        <div className="p-4 rounded-lg bg-card border border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-foreground/70">Network</span>
            <Badge variant="outline" className="font-mono text-xs">
              {chainName}
            </Badge>
          </div>
          {superAdmin && (
            <div className="mt-2 text-sm text-foreground/80">
              <span className="text-foreground/70">Super Admin:</span> <code className="font-mono">{formatAddress(superAdmin)}</code>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-card border border-border">
            <div className="text-2xl font-bold text-foreground">{totalAdmins}</div>
            <div className="text-sm text-foreground/70">Total Admins</div>
          </div>
          <div className="p-4 rounded-lg bg-card border border-border">
            <div className="text-2xl font-bold text-foreground">{adminsList.length}</div>
            <div className="text-sm text-foreground/70">Factory Admins</div>
          </div>
        </div>

        {/* Add Admin Section */}
        {canManage && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-foreground">Add Factory Admin</h4>
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  placeholder="0x... (Admin wallet address)"
                  value={newAdminAddress}
                  onChange={(e) => setNewAdminAddress(e.target.value)}
                  className={`font-mono ${
                    newAdminAddress && !isAddressValid 
                      ? 'border-red-500 focus-visible:ring-red-500' 
                      : newAdminAddress && isAddressValid 
                      ? 'border-green-500 focus-visible:ring-green-500' 
                      : ''
                  }`}
                  disabled={loading}
                />
                {newAdminAddress && !isAddressValid && (
                  <p className="text-xs text-red-500 mt-1">Invalid Ethereum address</p>
                )}
              </div>
              <Button
                onClick={handleAddAdmin}
                disabled={!isAddressValid || loading}
                className="bg-purple-600 hover:bg-purple-700 gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Adding...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Add Admin
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Admins List */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-foreground">Current Factory Admins</h4>
          
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2">
              {/* Super Admin */}
              {superAdmin && (
                <div className="flex items-center justify-between p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="p-2 rounded-full bg-amber-500/20">
                      <Shield className="h-4 w-4 text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="default" className="bg-amber-500 text-xs">
                          Super Admin
                        </Badge>
                      </div>
                      <code className="text-sm font-mono text-foreground/80 block truncate">
                        {superAdmin}
                      </code>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(superAdmin)}
                      className="h-8 w-8 p-0"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(getExplorerUrl(superAdmin), '_blank')}
                      className="h-8 w-8 p-0"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Factory Admins */}
              {adminsList.map((admin: string, index: number) => (
                <div 
                  key={`${admin}-${index}-${refreshKey}`}
                  className="flex items-center justify-between p-3 rounded-lg bg-card border border-border hover:border-purple-500/50 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="p-2 rounded-full bg-purple-500/10">
                      <CheckCircle2 className="h-4 w-4 text-purple-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="secondary" className="text-xs">
                          Factory Admin
                        </Badge>
                      </div>
                      <code className="text-sm font-mono text-foreground/80 block truncate">
                        {admin}
                      </code>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(admin)}
                      className="h-8 w-8 p-0"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(getExplorerUrl(admin), '_blank')}
                      className="h-8 w-8 p-0"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                    {canManage && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveAdmin(admin)}
                        disabled={loading}
                        className="h-8 w-8 p-0 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                      >
                        {loading ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              ))}

              {adminsList.length === 0 && !superAdmin && (
                <div className="text-center py-8 text-muted-foreground">
                  <Shield className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No factory admins configured</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Info Alert */}
        <Alert className="border-blue-500/20 bg-blue-500/5">
          <AlertCircle className="h-4 w-4 text-blue-400" />
          <AlertDescription className="text-foreground/80">
            Factory admins can create OTC deals on behalf of users. Only super admins can manage factory admins here.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
