"use client";

import AuthGuard from "@/components/auth/AuthGuard";

export default function AuteurLayout({ children }) {
  return <AuthGuard>{children}</AuthGuard>;
}
