import "./globals.css";

export const metadata = {
  title: {
    default: "UBMA NOVA | Événements scientifiques",
    template: "%s | UBMA NOVA",
  },
  description:
    "UBMA NOVA — Plateforme universitaire de gestion des événements scientifiques.",
  applicationName: "UBMA NOVA",
  keywords: [
    "UBMA NOVA",
    "événements scientifiques",
    "université",
    "manifestations",
    "scientific events",
  ],
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1E1B4B",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
