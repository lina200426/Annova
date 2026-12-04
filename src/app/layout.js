
import "./globals.css";

export const metadata = {
  title: "ANNOVA | Événements scientifiques",
  description:
    "Plateforme universitaire de gestion des événements scientifiques.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
