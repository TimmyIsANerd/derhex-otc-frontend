"use client";

import { ReactNode } from "react";
import { useRoleAccess, type RoleAccessConfig } from "@/hooks/useRoleAccess";
import LoadingSpinner from "@/components/ui/loading-spinner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, ShieldX, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

interface RouteGuardProps extends RoleAccessConfig {
  children: ReactNode;
  fallback?: ReactNode;
  loadingComponent?: ReactNode;
}

/**
 * Route guard component that protects routes based on admin roles
 */
export default function RouteGuard({
  children,
  fallback,
  loadingComponent,
  ...config
}: RouteGuardProps) {
  const { loading, hasAccess, currentUser, error } = useRoleAccess({
    ...config,
    showAccessDenied: true // Always show access denied in route guard
  });
  const router = useRouter();

  // Show loading state
  if (loading) {
    return loadingComponent || (
      <div className="flex min-h-[40vh] items-center justify-center">
        <LoadingSpinner text="Verifying access permissions..." />
      </div>
    );
  }

  // Show access denied for insufficient privileges
  if (!hasAccess && currentUser) {
    return fallback || (
      <div className="space-y-6">
        <Card className="border-red-800 bg-red-900/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-400">
              <ShieldX className="h-5 w-5" />
              Access Denied
            </CardTitle>
            <CardDescription className="text-red-300">
              {error || 'You do not have sufficient privileges to access this resource.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-sm text-gray-300">
                <p><strong>Your Role:</strong> {currentUser.role}</p>
                <p><strong>Required Role:</strong> {config.requiredRole || 'admin'}</p>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => router.back()}
                  className="border-gray-600 hover:border-gray-500"
                >
                  Go Back
                </Button>
                <Button 
                  onClick={() => router.push('/admin/dashboard')}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Go to Dashboard
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show authentication error
  if (!hasAccess && !currentUser) {
    return fallback || (
      <div className="space-y-6">
        <Card className="border-yellow-800 bg-yellow-900/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-400">
              <AlertTriangle className="h-5 w-5" />
              Authentication Required
            </CardTitle>
            <CardDescription className="text-yellow-300">
              {error || 'You must be logged in as an administrator to access this resource.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => router.push('/admin/login')}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Render children if access is granted
  return <>{children}</>;
}

/**
 * Super admin route guard
 */
export function SuperAdminGuard({ children, ...props }: Omit<RouteGuardProps, 'requiredRole'>) {
  return (
    <RouteGuard requiredRole="super" {...props}>
      {children}
    </RouteGuard>
  );
}

/**
 * Admin route guard (includes super admins)
 */
export function AdminGuard({ children, ...props }: Omit<RouteGuardProps, 'requiredRole'>) {
  return (
    <RouteGuard requiredRole="admin" {...props}>
      {children}
    </RouteGuard>
  );
}