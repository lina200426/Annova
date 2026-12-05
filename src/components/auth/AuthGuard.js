"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import useLanguage from "@/lib/useLanguage";

/**
 * Protects a route group.
 *
 * - Redirects unauthenticated visitors to /auth and remembers where they
 *   were going so they land back there after signing in.
 * - Optionally restricts the section to a set of profiles. Users whose
 *   profile is not allowed are sent to /unauthorized.
 *
 * Account data is always read with the signed-in user's own uid, so a user
 * can never load another user's profile through this guard.
 */
export default function AuthGuard({ children, allowProfiles = null }) {
  const router = useRouter();
  const pathname = usePathname();
  const { language } = useLanguage();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;

      if (!user) {
        const returnUrl = pathname
          ? `/auth?returnUrl=${encodeURIComponent(pathname)}`
          : "/auth";
        router.replace(returnUrl);
        return;
      }

      if (allowProfiles?.length) {
        try {
          const snapshot = await getDoc(doc(db, "users", user.uid));
          const profile = snapshot.exists()
            ? snapshot.data().selectedProfile
            : null;

          if (!active) return;

          if (!snapshot.exists() || !allowProfiles.includes(profile)) {
            router.replace("/unauthorized");
            return;
          }
        } catch (error) {
          console.error("Auth guard profile check failed:", error);

          if (active) {
            router.replace("/unauthorized");
          }
          return;
        }
      }

      if (active) {
        setReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [allowProfiles, pathname, router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F6FC]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-[#4F46E5]" />

          <p className="text-sm font-medium text-gray-500">
            {language === "en"
              ? "Checking your session..."
              : "Vérification de votre session..."}
          </p>
        </div>
      </div>
    );
  }

  return children;
}
