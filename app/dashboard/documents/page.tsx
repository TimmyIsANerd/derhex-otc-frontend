"use client"

import { notFound } from "next/navigation";

export default function DocumentsPage() {
  // This route has been removed. Return a 404 for any access.
  notFound();
  return null;
}
