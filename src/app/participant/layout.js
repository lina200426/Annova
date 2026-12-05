"use client";

import AuthGuard from "@/components/auth/AuthGuard";
import Sidebar from "@/components/layout/Sidebar";

export default function ParticipantLayout({ children }) {
  return (
    <AuthGuard>
      <Sidebar />
      {children}
    </AuthGuard>
  );
}
