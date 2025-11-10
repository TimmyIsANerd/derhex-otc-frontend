"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import AdminGuard from "@/components/admin-guard";
import { adminGetMe, adminLogout, type AdminMe } from "@/services/admin";
import { Shield, Menu, User, LayoutDashboard, Inbox, ArrowLeftRight, Settings, LogOut, Bell, Search, HelpCircle, ChevronDown, Plus, Users } from "lucide-react";
import AdminChainSwitch from "@/components/admin-chain-switch";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AdminMe | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const isPublic = pathname?.startsWith("/admin/login") || pathname?.startsWith("/admin/otp");

  useEffect(() => {
    if (!isPublic) {
      loadCurrentUser();
    }
  }, [isPublic]);

  const loadCurrentUser = async () => {
    try {
      const user = await adminGetMe();
      setCurrentUser(user);
    } catch (error) {
      // Error handled by AdminGuard
    }
  };

  const isSuperAdmin = currentUser?.role === 'super';
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super';

  // Core navigation items (always visible)
  const coreNavItems = [
    ...(isAdmin ? [
      { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/requests", label: "Requests", icon: Inbox }
    ] : [])
  ];

  // Deals dropdown items
  const dealsItems = [
    ...(isAdmin ? [
      { href: "/admin/deals", label: "View All Deals", icon: ArrowLeftRight },
      ...(isSuperAdmin ? [
        { href: "/admin/deals?create=1", label: "Create Deal", icon: Plus, superOnly: true }
      ] : [])
    ] : [])
  ];

  // Management dropdown items (Super Admin only)
  const managementItems = [
    ...(isSuperAdmin ? [
      { href: "/admin/admins", label: "Admin Management", icon: Users, superOnly: true },
      { href: "/admin/setup", label: "System Setup", icon: Settings, superOnly: true }
    ] : [])
  ];

  // All navigation items for mobile (flat structure)
  const allNavigationItems = [
    ...coreNavItems,
    ...dealsItems,
    ...managementItems,
    ...(isAdmin && !isSuperAdmin ? [{ href: "/admin/setup", label: "Setup", icon: Settings }] : [])
  ];

  const isActive = (href: string) => {
    const base = href.split('?')[0];
    return pathname?.startsWith(base);
  };

  const handleLogout = async () => {
    try {
      await adminLogout();
    } catch {}
    router.push('/admin/login');
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="sticky top-0 z-50 border-b border-gray-800/60 bg-gray-900/95 backdrop-blur-md supports-[backdrop-filter]:bg-gray-900/75">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          {/* Logo and Brand */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-500 text-white">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <h1 className="font-space-grotesk text-lg font-semibold tracking-tight">Derhex Admin</h1>
                <div className="text-xs text-gray-400">
                  {currentUser?.role === 'super' ? 'Super Administrator' : 'Administrator'}
                </div>
              </div>
            </div>
          </div>
          
          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
            {/* Core Navigation Items */}
            {coreNavItems.map((item) => (
              <a 
                key={item.href}
                className={`relative px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-all duration-200 ${
                  isActive(item.href) 
                    ? 'bg-primary-500/20 text-primary-300 shadow-sm' 
                    : 'text-gray-300 hover:bg-gray-800/60 hover:text-white'
                }`}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
              >
                {item.icon && <item.icon className="h-4 w-4" />}
                {item.label}
                {isActive(item.href) && (
                  <div className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary-400" />
                )}
              </a>
            ))}

            {/* Deals Dropdown */}
            {dealsItems.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className={`px-3 py-2 text-sm font-medium transition-all duration-200 ${
                      pathname?.includes('/admin/deals') 
                        ? 'bg-primary-500/20 text-primary-300' 
                        : 'text-gray-300 hover:bg-gray-800/60 hover:text-white'
                    }`}
                  >
                    <ArrowLeftRight className="h-4 w-4 mr-2" />
                    Deals
                    <ChevronDown className="h-3 w-3 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  {dealsItems.map((item) => (
                    <DropdownMenuItem key={item.href} asChild>
                      <a 
                        href={item.href}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        {item.icon && <item.icon className="h-4 w-4" />}
                        {item.label}
                        {item.superOnly && (
                          <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0.5 bg-blue-500/20 text-blue-300 border-blue-500/30">
                            Super
                          </Badge>
                        )}
                      </a>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Management Dropdown (Super Admin only) */}
            {managementItems.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className={`px-3 py-2 text-sm font-medium transition-all duration-200 ${
                      pathname?.includes('/admin/admins') || pathname?.includes('/admin/setup')
                        ? 'bg-primary-500/20 text-primary-300' 
                        : 'text-gray-300 hover:bg-gray-800/60 hover:text-white'
                    }`}
                  >
                    <Shield className="h-4 w-4 mr-2" />
                    Management
                    <ChevronDown className="h-3 w-3 ml-1" />
                    <Badge variant="secondary" className="ml-2 text-[10px] px-1.5 py-0.5 bg-blue-500/20 text-blue-300 border-blue-500/30">
                      Super
                    </Badge>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  {managementItems.map((item) => (
                    <DropdownMenuItem key={item.href} asChild>
                      <a 
                        href={item.href}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        {item.icon && <item.icon className="h-4 w-4" />}
                        {item.label}
                      </a>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Setup for regular admins */}
            {isAdmin && !isSuperAdmin && (
              <a 
                href="/admin/setup"
                className={`relative px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-all duration-200 ${
                  isActive("/admin/setup") 
                    ? 'bg-primary-500/20 text-primary-300 shadow-sm' 
                    : 'text-gray-300 hover:bg-gray-800/60 hover:text-white'
                }`}
                aria-current={isActive("/admin/setup") ? 'page' : undefined}
              >
                <Settings className="h-4 w-4" />
                Setup
                {isActive("/admin/setup") && (
                  <div className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary-400" />
                )}
              </a>
            )}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2">
            {/* Chain Switcher */}
            {isAdmin && (
              <div className="mr-2">
                <AdminChainSwitch />
              </div>
            )}

            {/* Quick Actions */}
            <Button variant="ghost" size="sm" className="p-2 text-gray-400 hover:text-white">
              <Search className="h-4 w-4" />
              <span className="sr-only">Search</span>
            </Button>
            
            <Button variant="ghost" size="sm" className="p-2 text-gray-400 hover:text-white relative">
              <Bell className="h-4 w-4" />
              <span className="sr-only">Notifications</span>
              {/* Notification indicator */}
              <div className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-500" />
            </Button>

            {/* User Menu */}
            {currentUser && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="ml-2 px-3 py-2 h-auto">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-500 text-xs font-medium text-white">
                        {currentUser.username.charAt(0).toUpperCase()}
                      </div>
                      <div className="hidden md:block text-left">
                        <div className="text-sm font-medium">{currentUser.username}</div>
                        <div className="text-xs text-gray-400">
                          {currentUser.role === 'super' ? 'Super Admin' : 'Admin'}
                        </div>
                      </div>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium">{currentUser.username}</p>
                      <p className="text-xs text-muted-foreground">
                        {currentUser.role === 'super' ? 'Super Administrator' : 'Administrator'}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="cursor-pointer">
                    <User className="h-4 w-4 mr-2" />
                    Profile Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer">
                    <HelpCircle className="h-4 w-4 mr-2" />
                    Help & Support
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={handleLogout} 
                    className="cursor-pointer text-red-400 focus:text-red-500 focus:bg-red-500/10"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          {/* Mobile Navigation */}
          <div className="lg:hidden flex items-center gap-2">
            {/* Mobile quick actions */}
            <Button variant="ghost" size="sm" className="p-2 text-gray-400">
              <Bell className="h-4 w-4" />
            </Button>
            
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="p-2">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Open menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 bg-gray-900 border-gray-800">
                <div className="flex flex-col space-y-6 mt-6">
                  {/* Mobile User Info */}
                  {currentUser && (
                    <div className="flex items-center gap-3 p-4 bg-gray-800/50 rounded-xl border border-gray-700/50">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-500 text-sm font-medium text-white">
                        {currentUser.username.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-white">{currentUser.username}</div>
                        <div className="text-sm text-gray-400">
                          {currentUser.role === 'super' ? 'Super Administrator' : 'Administrator'}
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Mobile Chain Switch */}
                  {isAdmin && (
                    <div className="px-1">
                      <div className="text-xs font-medium text-gray-400 mb-2 px-3">NETWORK</div>
                      <AdminChainSwitch />
                    </div>
                  )}

                  {/* Mobile Navigation */}
                  <div className="px-1">
                    <div className="text-xs font-medium text-gray-400 mb-2 px-3">NAVIGATION</div>
                    <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
                      {allNavigationItems.map((item) => (
                        <a 
                          key={item.href}
                          className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-200 ${
                            isActive(item.href) 
                              ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30' 
                              : 'hover:bg-gray-800/60 text-gray-300 hover:text-white'
                          }`}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          aria-current={isActive(item.href) ? 'page' : undefined}
                        >
                          {item.icon && <item.icon className="h-5 w-5" />}
                          <span className="flex-1 font-medium">{item.label}</span>
                          {item.superOnly && (
                            <Badge variant="secondary" className="text-[10px] px-2 py-0.5 bg-blue-500/20 text-blue-300 border-blue-500/30">
                              Super
                            </Badge>
                          )}
                        </a>
                      ))}
                    </nav>
                  </div>

                  {/* Mobile Actions */}
                  <div className="px-1 pt-4 border-t border-gray-800">
                    <div className="text-xs font-medium text-gray-400 mb-2 px-3">ACTIONS</div>
                    <div className="space-y-1">
                      <Button variant="ghost" className="w-full justify-start text-gray-300 hover:text-white hover:bg-gray-800/60">
                        <User className="h-4 w-4 mr-3" />
                        Profile Settings
                      </Button>
                      <Button variant="ghost" className="w-full justify-start text-gray-300 hover:text-white hover:bg-gray-800/60">
                        <HelpCircle className="h-4 w-4 mr-3" />
                        Help & Support
                      </Button>
                      <Button 
                        onClick={() => { setMobileMenuOpen(false); handleLogout(); }} 
                        variant="ghost" 
                        className="w-full justify-start text-red-400 hover:text-red-500 hover:bg-red-500/10"
                      >
                        <LogOut className="h-4 w-4 mr-3" />
                        Sign Out
                      </Button>
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <AdminGuard>
        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
      </AdminGuard>
    </div>
  );
}
