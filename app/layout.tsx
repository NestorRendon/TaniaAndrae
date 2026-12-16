import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dra. Tania Andrade | Medicina Estética",
  description:
    "Medicina estética personalizada en Medellín, Apartadó y Frontino. Naturalidad, seguridad médica y atención integral.",
  openGraph: {
    title: "Dra. Tania Andrade | Medicina Estética",
    description: "Realzamos tu belleza, respetando tu esencia.",
    type: "website"
  }
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
