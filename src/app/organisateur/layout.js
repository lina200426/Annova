"use client";

import AuthGuard from "@/components/auth/AuthGuard";
import Sidebar from "@/components/layout/Sidebar";

// Organizers: teachers (A2), deans (N2), rectorat (N3) and lab directors (N4).
const ALLOWED_PROFILES = ["A2", "N2", "N3", "N4"];

export default function OrganisateurLayout({ children }) {
  return (
    <AuthGuard allowProfiles={ALLOWED_PROFILES}>
      <Sidebar />
      {children}
    </AuthGuard>
  );
}
