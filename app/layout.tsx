import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./booking.css";

export const metadata: Metadata = {
  title:
    "Dra. Tania Andrade | Medicina Estética, Nutrición y Antienvejecimiento",
  description:
    "Medicina estética personalizada en Apartadó, Medellín y Frontino. Armonización facial, bioestimulación, calidad de piel y medicina capilar con criterio médico, seguridad y resultados naturales. Realzamos tu belleza, respetando tu esencia.",
  keywords: [
    "medicina estética",
    "Dra. Tania Andrade",
    "armonización facial",
    "bioestimulación",
    "Medellín",
    "Apartadó",
    "Frontino",
    "Antioquia",
    "medicina capilar",
    "calidad de piel"
  ],
  authors: [{ name: "Dra. Tania Elizabeth Andrade Estrada" }],
  icons: {
    icon: "/images/isotipo.jpeg",
    apple: "/images/isotipo.jpeg"
  },
  openGraph: {
    title:
      "Dra. Tania Andrade | Medicina Estética, Nutrición y Antienvejecimiento",
    description:
      "Realzamos tu belleza, respetando tu esencia. Medicina estética personalizada en Apartadó, Medellín y Frontino.",
    type: "website",
    locale: "es_CO",
    siteName: "Dra. Tania Andrade"
  }
};

export const viewport: Viewport = {
  themeColor: "#f8f3ec",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CO">
      <body>{children}</body>
    </html>
  );
}
