/**
 * Referencia de contenido para la primera propiedad.
 * La editás acá y tanto el modo demo como `db:seed` la consumen.
 */

export type ReferenceAmenity = {
  label: string;
  description: string;
  icon: string;
};

export type ReferenceProduct = {
  sku: string;
  name: string;
  origin: string;
  description: string;
  priceCents: number;
  stock: number;
  imageUrl?: string;
};

export type ReferenceProperty = {
  slug: string;
  name: string;
  address: string;
  addressUrl: string;
  timezone: string;
  description: string;
  wifiSsid: string;
  wifiPassword: string;
  checkinTime: string;
  checkoutTime: string;
  heroVideo: string;
  heroPoster: string;
  images: string[];
  rules: string[];
  amenities: ReferenceAmenity[];
  wines: ReferenceProduct[];
  admin: { name: string; email: string };
  stay: {
    guestName: string;
    checkinOffsetDays: number;
    checkoutOffsetDays: number;
  };
};

export const laLupita: ReferenceProperty = {
  slug: "casa-de-campo-la-lupita",
  name: "Casa de Campo La Lupita",
  address: "Calle 178 casi 11, Mercedes, Buenos Aires",
  addressUrl: "https://maps.app.goo.gl/y9Tmzu1d7vQGfJNd6",
  timezone: "America/Argentina/Buenos_Aires",
  description:
    "Casa de campo en las afueras de Mercedes, a 100 km de CABA. Pileta, galería con parrilla y cancha de tenis para una escapada en familia.",
  wifiSsid: "Casa_La_Lupita",
  wifiPassword: "te-la-pasamos-por-WhatsApp",
  checkinTime: "15:00",
  checkoutTime: "11:00",
  heroVideo: "/vid/hero-video.mp4",
  heroPoster: "/images/lalupita/galeria-atardecer.jpg",
  images: [
    "/images/lalupita/living-comedor.jpg",
    "/images/lalupita/tenis.jpg",
    "/images/lalupita/fogon.jpg",
    "/images/lalupita/entrada.jpg",
    "/images/lalupita/bano-principal.jpg",
    "/images/lalupita/bano-doble.jpg",
    "/images/lalupita/cocina.jpg",
    "/images/lalupita/tenis-parrilla.jpg",
  ],
  rules: [
    "Bajá la música después de las 23:00 hs para cuidar el descanso del barrio.",
    "No se fuma adentro de la casa; en la galería hay ceniceros.",
    "La pileta no tiene cerco perimetral: si vienen con chicos, tenelos siempre a la vista.",
    "Si querés invitar gente a la cancha o al asado, avisanos antes por WhatsApp.",
    "Al hacer el checkout, dejá las llaves sobre la mesa del living y cerrá el portón.",
  ],
  amenities: [
    {
      label: "Pileta",
      description: "Con solárium y reposeras para las tardes de verano",
      icon: "pool",
    },
    {
      label: "Parrilla y galería",
      description: "Galería cubierta con leña y carbón de cortesía",
      icon: "outdoor_grill",
    },
    {
      label: "Cancha de tenis",
      description: "Iluminada para jugar también de noche",
      icon: "tennis",
    },
  ],
  wines: [
    {
      sku: "rutini-malbec",
      name: "Rutini Colección Malbec",
      origin: "Valle de Uco · Malbec",
      description:
        "Fruta roja madura, notas de cacao y roble sutil. Ideal para la parrilla.",
      priceCents: 2_850_000,
      stock: 6,
    },
    {
      sku: "luigi-bosca-chardonnay",
      name: "Luigi Bosca Chardonnay",
      origin: "Luján de Cuyo · Blanco",
      description:
        "Fresco, cítrico y equilibrado, con final cremoso para la tarde en la pileta.",
      priceCents: 1_830_000,
      stock: 4,
    },
    {
      sku: "barda-pinot-noir",
      name: "Barda Pinot Noir",
      origin: "Patagonia · Pinot Noir",
      description:
        "Elegante, liviano y mineral, con aromas a cereza fresca y tierra húmeda.",
      priceCents: 3_200_000,
      stock: 3,
    },
    {
      sku: "el-enemigo-cabernet-franc",
      name: "El Enemigo Cabernet Franc",
      origin: "Gualtallary · Cabernet Franc",
      description:
        "Especiado y profundo, con dejos de pimienta negra y frutos del bosque.",
      priceCents: 2_640_000,
      stock: 0,
    },
    {
      sku: "cruzat-brut-nature",
      name: "Cruzat Cuvée Brut Nature",
      origin: "Mendoza · Espumante",
      description:
        "Burbuja fina, pan tostado y manzana verde. Seco y muy refrescante.",
      priceCents: 2_190_000,
      stock: 2,
    },
  ],
  admin: {
    name: "Franco",
    email: "francolp.dev@gmail.com",
  },
  stay: {
    guestName: "Familia de prueba",
    checkinOffsetDays: -1,
    checkoutOffsetDays: 2,
  },
};
