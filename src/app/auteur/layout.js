"use client";

import AuthGuard from "@/components/auth/AuthGuard";
import Sidebar from "@/components/layout/Sidebar";

export default function AuteurLayout({ children }) {
  return (
    <AuthGuard>
      <Sidebar />
      {children}
    </AuthGuard>
  );
}
