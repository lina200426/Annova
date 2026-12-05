"use client";

import AuthGuard from "@/components/auth/AuthGuard";
import Sidebar from "@/components/layout/Sidebar";

const ALLOWED_PROFILES = ["N2"];

export default function DoyenLayout({ children }) {
  return (
    <AuthGuard allowProfiles={ALLOWED_PROFILES}>
      <Sidebar />
      {children}
    </AuthGuard>
  );
}
