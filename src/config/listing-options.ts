/**
 * Fixed choices used by the listing form and the search filters.
 * Each option has a stable code (stored in the database) and labels in
 * Spanish and English. Add a town or amenity here and it appears everywhere.
 */

export type Label = { en: string; es: string };

// lat/lng is the town centre, used on the map when a listing has no usable coordinates.
export const towns: { code: string; label: Label; lat: number; lng: number; neighbourhoods: string[] }[] = [
  {
    code: "puerto-plata",
    label: { en: "Puerto Plata", es: "Puerto Plata" },
    lat: 19.7934, lng: -70.6884, neighbourhoods: ["Centro", "Costambar", "Cofresí", "Playa Dorada", "Torre Alta", "Muñoz"],
  },
  {
    code: "sosua",
    label: { en: "Sosúa", es: "Sosúa" },
    lat: 19.7525, lng: -70.5180, neighbourhoods: ["El Batey", "Los Charamicos", "Sea Horse Ranch", "Perla Marina", "Pedro Clisante", "Sosúa Abajo"],
  },
  {
    code: "cabarete",
    label: { en: "Cabarete", es: "Cabarete" },
    lat: 19.7495, lng: -70.4100, neighbourhoods: ["Centro", "Kite Beach", "Encuentro", "Callejón de la Loma", "Perla Marina", "Sabaneta"],
  },
  { code: "montellano", label: { en: "Montellano", es: "Montellano" }, lat: 19.7375, lng: -70.5956, neighbourhoods: [] },
  { code: "rio-san-juan", label: { en: "Río San Juan", es: "Río San Juan" }, lat: 19.6426, lng: -70.0767, neighbourhoods: [] },
  { code: "gaspar-hernandez", label: { en: "Gaspar Hernández", es: "Gaspar Hernández" }, lat: 19.6278, lng: -70.2780, neighbourhoods: [] },
];

export const dealTypes = {
  sale: { en: "For sale", es: "En venta" },
  rent: { en: "For rent (long term)", es: "En alquiler (largo plazo)" },
} satisfies Record<string, Label>;
export type DealType = keyof typeof dealTypes;

export const propertyTypes = {
  house: { en: "House", es: "Casa" },
  villa: { en: "Villa", es: "Villa" },
  apartment: { en: "Apartment", es: "Apartamento" },
  condo: { en: "Condo", es: "Condominio" },
  land: { en: "Land / lot", es: "Terreno / solar" },
  commercial: { en: "Commercial", es: "Local comercial" },
  building: { en: "Building", es: "Edificio" },
  finca: { en: "Farm (finca)", es: "Finca" },
} satisfies Record<string, Label>;
export type PropertyType = keyof typeof propertyTypes;

export const titleStatuses = {
  certificate_deslinde: {
    en: "Certificate of title with deslinde",
    es: "Certificado de título con deslinde",
  },
  constancia_anotada: { en: "Constancia anotada", es: "Constancia anotada" },
  in_process: { en: "Title in process", es: "Título en proceso" },
  no_title: { en: "No title", es: "Sin título" },
  unknown: { en: "Not stated", es: "No indicado" },
} satisfies Record<string, Label>;
export type TitleStatus = keyof typeof titleStatuses;

export const kitchenTypes = {
  open: { en: "Open kitchen", es: "Cocina abierta" },
  closed: { en: "Closed kitchen", es: "Cocina cerrada" },
  outdoor: { en: "Outdoor kitchen", es: "Cocina exterior" },
} satisfies Record<string, Label>;
export type KitchenType = keyof typeof kitchenTypes;

export const furnishedOptions = {
  furnished: { en: "Furnished", es: "Amueblado" },
  semi: { en: "Semi-furnished", es: "Semi-amueblado" },
  unfurnished: { en: "Unfurnished", es: "Sin amueblar" },
} satisfies Record<string, Label>;
export type Furnished = keyof typeof furnishedOptions;

export const amenities = {
  pool: { en: "Pool", es: "Piscina" },
  ocean_view: { en: "Ocean view", es: "Vista al mar" },
  gated: { en: "Gated / security", es: "Residencial cerrado / seguridad" },
  generator: { en: "Generator or inverter", es: "Planta o inversor" },
  cistern: { en: "Cistern", es: "Cisterna" },
  solar: { en: "Solar panels", es: "Paneles solares" },
  ac: { en: "Air conditioning", es: "Aire acondicionado" },
  parking: { en: "Parking", es: "Parqueo" },
  internet: { en: "Fibre internet", es: "Internet de fibra" },
  pets: { en: "Pet-friendly", es: "Se admiten mascotas" },
  terrace: { en: "Terrace / balcony", es: "Terraza / balcón" },
  maid_room: { en: "Maid's quarters", es: "Habitación de servicio" },
  office: { en: "Office", es: "Oficina" },
  garden: { en: "Garden", es: "Jardín" },
} satisfies Record<string, Label>;
export type Amenity = keyof typeof amenities;

export const listingStatuses = {
  draft: { en: "Draft", es: "Borrador" },
  live: { en: "Live", es: "Publicado" },
  under_offer: { en: "Under offer", es: "Bajo oferta" },
  sold: { en: "Sold", es: "Vendido" },
  rented: { en: "Rented", es: "Alquilado" },
} satisfies Record<string, Label>;
export type ListingStatus = keyof typeof listingStatuses;

export const currencies = ["USD", "DOP"] as const;
export type Currency = (typeof currencies)[number];

export function townLabel(code: string, lang: "en" | "es") {
  return towns.find((t) => t.code === code)?.label[lang] ?? code;
}

// One tarea (the DR land unit) is 628.86 m².
export const M2_PER_TAREA = 628.86;
