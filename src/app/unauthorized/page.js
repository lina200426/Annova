"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import Header from "@/components/layout/Header";
import useLanguage from "@/lib/useLanguage";

const copy = {
  fr: {
    title: "Accès non autorisé",
    text: "Vous n'avez pas les autorisations nécessaires pour accéder à cette page. Retournez à votre espace personnel.",
    back: "Retour à mon espace",
  },
  en: {
    title: "Unauthorized access",
    text: "You do not have the required permissions to access this page. Go back to your personal space.",
    back: "Back to my space",
  },
};

export default function UnauthorizedPage() {
  const { language } = useLanguage();
  const t = copy[language === "en" ? "en" : "fr"];

  return (
    <main className="min-h-screen bg-[#F7F6FC]">
      <Header />

      <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <ShieldAlert size={32} strokeWidth={1.7} />
        </div>

        <h1 className="text-2xl font-extrabold text-[#1E1B4B]">
          {t.title}
        </h1>

        <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
          {t.text}
        </p>

        <Link
          href="/profile"
          className="mt-7 inline-flex items-center justify-center rounded-xl bg-[#4F46E5] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#4338CA]"
        >
          {t.back}
        </Link>
      </div>
    </main>
  );
}
