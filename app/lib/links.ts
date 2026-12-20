export const CITIES = ["Apartadó", "Medellín", "Frontino"] as const;

export const WHATSAPP_NUMBER = "573105578968";
export const WHATSAPP_DISPLAY = "310 557 8968";
export const INSTAGRAM_URL = "https://www.instagram.com/dra.tania_andrade/";
export const EMAIL = "doctorataniaandrade@gmail.com";

export const buildWhatsAppUrl = (message: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

export const WHATSAPP_URL = buildWhatsAppUrl(
  "Hola, Dra. Tania. Quisiera información para agendar una valoración."
);
