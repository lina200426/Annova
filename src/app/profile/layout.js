"use client";

import AuthGuard from "@/components/auth/AuthGuard";
import Sidebar from "@/components/layout/Sidebar";

export default function ProfileLayout({ children }) {
  return (
    <AuthGuard>
      <Sidebar />
      {children}
    </AuthGuard>
  );
}
