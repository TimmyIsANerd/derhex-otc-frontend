"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { adminGetMe, type AdminMe } from "@/services/admin";
import LoadingSpinner from "@/components/ui/loading-spinner";

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<AdminMe | null>(null);

  const isPublic = pathname?.startsWith("/admin/login") || pathname?.startsWith("/admin/otp");

  useEffect(() => {
    if (isPublic) {
      setLoading(false);
      return;
    }
    let mounted = true;
    (async () => {
      try {
        const m = await adminGetMe();
        if (!mounted) return;
        setMe(m);
      } catch (e: any) {
        if (!mounted) return;
        router.replace(`/admin/login`);
        return;
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false };
  }, [isPublic, router]);

  if (loading && !isPublic) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <LoadingSpinner text="Checking admin session..." />
      </div>
    );
  }

  return <>{children}</>;
}
