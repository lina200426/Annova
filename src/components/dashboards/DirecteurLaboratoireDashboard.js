
"use client";

import Link from "next/link";

import {
  FlaskConical,
  ClipboardCheck,
  CalendarPlus,
  CalendarDays,
  ArrowRight,
} from "lucide-react";

const actions = [
  {
    title: "Créer une manifestation",
    description:
      "Créer et soumettre une nouvelle manifestation scientifique organisée par votre laboratoire.",
    icon: CalendarPlus,
    href: "/organisateur/creation",
  },
  {
    title: "Mes manifestations",
    description:
      "Consulter vos manifestations scientifiques et suivre leur état de validation.",
    icon: CalendarDays,
    href: "/organisateur/mes-manifestations",
  },
  {
    title: "Validation des manifestations",
    description:
      "Consulter les manifestations de votre laboratoire en attente de validation et prendre une décision.",
    icon: ClipboardCheck,
    href: "/directeur-laboratoire/validation",
  },
];

export default function DirecteurLaboratoireDashboard() {
  return (
    <section className="mb-8">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#2864A6] shadow-sm">
          <FlaskConical size={25} strokeWidth={1.8} />
        </div>

        <div>
          <h2 className="text-xl font-extrabold text-[#142B4A]">
            Espace Directeur de laboratoire
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Gérez les manifestations scientifiques de votre laboratoire.
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map((action) => {
          const ActionIcon = action.icon;

          return (
            <article
              key={action.title}
              className="flex flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0F5FA] text-[#2864A6]">
                <ActionIcon size={24} strokeWidth={1.8} />
              </div>

              <h3 className="text-base font-bold text-[#142B4A]">
                {action.title}
              </h3>

              <p className="mt-2 flex-1 text-sm leading-6 text-gray-500">
                {action.description}
              </p>

              <Link
                href={action.href}
                className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#2864A6] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1D4F88]"
              >
                Accéder à la page
                <ArrowRight size={16} className="ml-2" />
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
