"use client";

import AuthGuard from "@/components/auth/AuthGuard";
import Sidebar from "@/components/layout/Sidebar";

const ALLOWED_PROFILES = ["N3"];

export default function RectoratLayout({ children }) {
  return (
    <AuthGuard allowProfiles={ALLOWED_PROFILES}>
      <Sidebar />
      {children}
    </AuthGuard>
  );
}
