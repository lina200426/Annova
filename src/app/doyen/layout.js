"use client";

import AuthGuard from "@/components/auth/AuthGuard";

const ALLOWED_PROFILES = ["N2"];

export default function DoyenLayout({ children }) {
  return <AuthGuard allowProfiles={ALLOWED_PROFILES}>{children}</AuthGuard>;
}
