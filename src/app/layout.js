
import "./globals.css";

export const metadata = {
  title: "ANNOVA | Scientific Events",
  description: "ANNOVA - Scientific Events Management Platform",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
