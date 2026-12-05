"use client";

import AuthGuard from "@/components/auth/AuthGuard";

const ALLOWED_PROFILES = ["N3"];

export default function RectoratLayout({ children }) {
  return <AuthGuard allowProfiles={ALLOWED_PROFILES}>{children}</AuthGuard>;
}
