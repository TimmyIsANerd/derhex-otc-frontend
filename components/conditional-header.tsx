"use client"

import { usePathname } from 'next/navigation'
import Header from '@/components/header'

export default function ConditionalHeader() {
  const pathname = usePathname()
  // Hide the global OTC header on auth pages and any admin route
  if (
    pathname === '/' ||
    pathname?.startsWith('/auth/verify-otp') ||
    pathname?.startsWith('/admin')
  ) {
    return null
  }
  return <Header />
}
