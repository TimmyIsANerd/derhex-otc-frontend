"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminGetMe, type AdminMe } from "@/services/admin";

export interface RoleAccessConfig {
  requiredRole?: 'admin' | 'super';
  redirectTo?: string;
  showAccessDenied?: boolean;
}

export interface RoleAccessState {
  loading: boolean;
  hasAccess: boolean;
  currentUser: AdminMe | null;
  error: string | null;
}

/**
 * Hook for role-based access control
 * @param config Configuration for role access requirements
 * @returns State object with access information
 */
export function useRoleAccess(config: RoleAccessConfig = {}): RoleAccessState {
  const router = useRouter();
  const [state, setState] = useState<RoleAccessState>({
    loading: true,
    hasAccess: false,
    currentUser: null,
    error: null
  });

  const {
    requiredRole,
    redirectTo = '/admin/login',
    showAccessDenied = false
  } = config;

  useEffect(() => {
    let mounted = true;

    const checkAccess = async () => {
      try {
        const user = await adminGetMe();
        
        if (!mounted) return;

        // Check if user has required role
        let hasAccess = true;
        let error: string | null = null;

        if (requiredRole) {
          if (requiredRole === 'super' && user.role !== 'super') {
            hasAccess = false;
            error = 'Super administrator privileges required';
          } else if (requiredRole === 'admin' && !['admin', 'super'].includes(user.role)) {
            hasAccess = false;
            error = 'Administrator privileges required';
          }
        }

        setState({
          loading: false,
          hasAccess,
          currentUser: user,
          error
        });

        // Handle access denied
        if (!hasAccess && !showAccessDenied) {
          router.replace(redirectTo);
        }

      } catch (error: any) {
        if (!mounted) return;

        setState({
          loading: false,
          hasAccess: false,
          currentUser: null,
          error: error.message || 'Authentication failed'
        });

        // Redirect to login on authentication failure
        if (!showAccessDenied) {
          router.replace(redirectTo);
        }
      }
    };

    checkAccess();

    return () => {
      mounted = false;
    };
  }, [requiredRole, redirectTo, showAccessDenied, router]);

  return state;
}

/**
 * Hook specifically for super admin access
 */
export function useSuperAdminAccess(options: Omit<RoleAccessConfig, 'requiredRole'> = {}) {
  return useRoleAccess({
    ...options,
    requiredRole: 'super'
  });
}

/**
 * Hook specifically for admin access (includes super admins)
 */
export function useAdminAccess(options: Omit<RoleAccessConfig, 'requiredRole'> = {}) {
  return useRoleAccess({
    ...options,
    requiredRole: 'admin'
  });
}