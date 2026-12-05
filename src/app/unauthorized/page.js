"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import Header from "@/components/layout/Header";

export default function UnauthorizedPage() {
  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Header />

      <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <ShieldAlert size={32} strokeWidth={1.7} />
        </div>

        <h1 className="text-2xl font-extrabold text-[#142B4A]">
          Accès non autorisé
        </h1>

        <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
          Vous n'avez pas les autorisations nécessaires pour accéder à cette
          page. Retournez à votre espace personnel.
        </p>

        <Link
          href="/profile"
          className="mt-7 inline-flex items-center justify-center rounded-xl bg-[#2864A6] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#1D4F88]"
        >
          Retour à mon espace
        </Link>
      </div>
    </main>
  );
}
