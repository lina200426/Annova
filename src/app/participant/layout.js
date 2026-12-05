"use client";

import AuthGuard from "@/components/auth/AuthGuard";

export default function ParticipantLayout({ children }) {
  return <AuthGuard>{children}</AuthGuard>;
}
