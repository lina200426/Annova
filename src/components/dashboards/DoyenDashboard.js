
import Link from "next/link";

import {
  ClipboardCheck,
  Plus,
  CalendarDays,
  GraduationCap,
  ArrowRight,
} from "lucide-react";

const actions = [
  {
    title: "Validation des manifestations",
    description:
      "Consultez les manifestations soumises et prenez une décision concernant leur validation.",
    icon: ClipboardCheck,
    href: "/doyen/validation",
    button: "Accéder aux validations",
    color: "blue",
  },
  {
    title: "Créer une manifestation",
    description:
      "Proposez et créez une nouvelle manifestation scientifique au sein de votre faculté.",
    icon: Plus,
    href: "/organisateur/creation",
    button: "Créer une manifestation",
    color: "teal",
  },
  {
    title: "Mes manifestations",
    description:
      "Consultez vos manifestations, suivez leurs statuts et modifiez celles qui nécessitent une révision.",
    icon: CalendarDays,
    href: "/organisateur/mes-manifestations",
    button: "Voir mes manifestations",
    color: "purple",
  },
];

const colorStyles = {
  blue: "bg-blue-50 text-[#2864A6]",
  teal: "bg-teal-50 text-[#18A999]",
  purple: "bg-purple-50 text-purple-700",
};

export default function DoyenDashboard() {
  return (
    <section className="w-full">
      {/* Dashboard heading */}
      <div className="mb-7">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF2FC] text-[#2864A6]">
            <GraduationCap size={30} strokeWidth={1.8} />
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-[#142B4A]">
              Espace Doyen
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Gérez les validations et les manifestations de votre faculté.
            </p>
          </div>
        </div>
      </div>

      {/* Dashboard actions */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <article
              key={action.title}
              className="flex flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
            >
              <div
                className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${colorStyles[action.color]}`}
              >
                <Icon size={27} strokeWidth={1.8} />
              </div>

              <h3 className="text-lg font-bold text-[#142B4A]">
                {action.title}
              </h3>

              <p className="mt-3 flex-1 text-sm leading-6 text-gray-500">
                {action.description}
              </p>

              <Link
                href={action.href}
                className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#2864A6] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1D4F88]"
              >
                {action.button}
                <ArrowRight size={17} className="ml-2" />
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
