/**
 * Terms of Use and Privacy Policy text, in Spanish and English.
 *
 * DRAFT: written as a starting point for a Dominican lawyer to review.
 * Not legal advice. Update LEGAL_UPDATED when you change the text.
 */
import { brand } from "@/config/brand";

export const LEGAL_UPDATED = "2026-12-16T12:00:00Z";

type Bi = { en: string; es: string };
export type LegalSection = { title: Bi; paragraphs: Bi[] };
export type LegalDoc = { title: Bi; intro: Bi; sections: LegalSection[] };

const op = brand.legalEntity;
const email = brand.contactEmail;
const site = "northcoastcasas.com";

export const draftNotice: Bi = {
  en: "Draft: this text is pending review by a Dominican lawyer and may change.",
  es: "Borrador: este texto está pendiente de revisión por un abogado dominicano y puede cambiar.",
};

export const privacy: LegalDoc = {
  title: { en: "Privacy Policy", es: "Política de Privacidad" },
  intro: {
    en: `This policy explains what personal data ${brand.name} (${site}) collects, why, who it is shared with, and your rights. The site is operated by ${op} (“we”). It is written with the Dominican Republic’s Law 172-13 on the protection of personal data in mind.`,
    es: `Esta política explica qué datos personales recoge ${brand.name} (${site}), para qué, con quién se comparten y cuáles son tus derechos. El sitio es operado por ${op} (“nosotros”). Está redactada teniendo en cuenta la Ley 172-13 de la República Dominicana sobre protección de datos de carácter personal.`,
  },
  sections: [
    {
      title: { en: "1. Who is responsible", es: "1. Responsable del tratamiento" },
      paragraphs: [
        {
          en: `${op} is responsible for your data. Contact us at ${email} for any privacy question or request.`,
          es: `${op} es responsable de tus datos. Escríbenos a ${email} para cualquier consulta o solicitud sobre privacidad.`,
        },
      ],
    },
    {
      title: { en: "2. What we collect", es: "2. Qué datos recogemos" },
      paragraphs: [
        {
          en: "Account data: your name, email address, WhatsApp number, password (stored encrypted, we cannot read it), and for agents the agency name, languages and bio.",
          es: "Datos de la cuenta: tu nombre, correo electrónico, número de WhatsApp, contraseña (guardada cifrada, no podemos leerla) y, para agentes, el nombre de la agencia, idiomas y biografía.",
        },
        {
          en: "Listing data: the property details, price, location, photos and descriptions you publish.",
          es: "Datos de los anuncios: los detalles de la propiedad, precio, ubicación, fotos y descripciones que publiques.",
        },
        {
          en: "Technical data: your IP address, browser type and the pages you request, kept in our hosting provider’s logs for security and to keep the site working.",
          es: "Datos técnicos: tu dirección IP, tipo de navegador y las páginas que solicitas, guardados en los registros de nuestro proveedor de alojamiento por seguridad y para que el sitio funcione.",
        },
        {
          en: "Usage statistics: only if you accept cookies, Google Analytics records which pages are visited and how (see section 6).",
          es: "Estadísticas de uso: solo si aceptas las cookies, Google Analytics registra qué páginas se visitan y cómo (ver sección 6).",
        },
      ],
    },
    {
      title: { en: "3. Why we use it", es: "3. Para qué los usamos" },
      paragraphs: [
        {
          en: "To create and secure your account, publish your listings, let buyers and tenants contact you, send account emails (such as the confirmation email), prevent fraud and abuse, and improve the site. We do not sell your data and we do not send marketing emails without your consent.",
          es: "Para crear y proteger tu cuenta, publicar tus anuncios, permitir que compradores e inquilinos te contacten, enviar correos de la cuenta (como el de confirmación), prevenir fraude y abusos, y mejorar el sitio. No vendemos tus datos ni enviamos correos de marketing sin tu consentimiento.",
        },
        {
          en: "We process your data because you ask us to (to provide the service you signed up for), with your consent (for analytics cookies), and for our legitimate interest in keeping the site safe.",
          es: "Tratamos tus datos porque nos lo pides (para darte el servicio al que te registraste), con tu consentimiento (para las cookies de estadísticas) y por nuestro interés legítimo en mantener el sitio seguro.",
        },
      ],
    },
    {
      title: { en: "4. What is public", es: "4. Qué es público" },
      paragraphs: [
        {
          en: "When you publish a listing, its content and photos, your name, your agency name (if any) and the WhatsApp number on the listing are shown to everyone who visits the site. Your email address is never shown publicly. Drafts are visible only to you.",
          es: "Cuando publicas un anuncio, su contenido y fotos, tu nombre, el nombre de tu agencia (si tienes) y el número de WhatsApp del anuncio se muestran a todos los visitantes del sitio. Tu correo electrónico nunca se muestra públicamente. Los borradores solo los ves tú.",
        },
      ],
    },
    {
      title: { en: "5. Who we share it with", es: "5. Con quién los compartimos" },
      paragraphs: [
        {
          en: "We use trusted providers that process data on our behalf: Supabase (database, logins and photo storage), Vercel (website hosting), Resend (account emails) and, only with your consent, Google (Google Analytics). Their servers may be outside the Dominican Republic, mainly in the United States and the European Union; we choose providers that protect data with industry-standard security.",
          es: "Usamos proveedores de confianza que tratan datos por cuenta nuestra: Supabase (base de datos, acceso y almacenamiento de fotos), Vercel (alojamiento del sitio), Resend (correos de la cuenta) y, solo con tu consentimiento, Google (Google Analytics). Sus servidores pueden estar fuera de la República Dominicana, principalmente en Estados Unidos y la Unión Europea; elegimos proveedores que protegen los datos con medidas de seguridad estándar del sector.",
        },
        {
          en: "We may also share data when the law requires it, for example at the request of a competent Dominican authority.",
          es: "También podemos compartir datos cuando la ley lo exija, por ejemplo a solicitud de una autoridad dominicana competente.",
        },
      ],
    },
    {
      title: { en: "6. Cookies", es: "6. Cookies" },
      paragraphs: [
        {
          en: "Necessary cookies: a login cookie that keeps you signed in, and a “lang” cookie that remembers your language. These are needed for the site to work.",
          es: "Cookies necesarias: una cookie de sesión que mantiene tu acceso iniciado y una cookie “lang” que recuerda tu idioma. Son necesarias para que el sitio funcione.",
        },
        {
          en: "Analytics cookies: Google Analytics cookies (such as _ga) are only set after you click “Accept” on the cookie notice. Your choice is stored in your browser. You can change it at any time with “Cookie settings” at the bottom of every page.",
          es: "Cookies de estadísticas: las cookies de Google Analytics (como _ga) solo se instalan después de que hagas clic en “Aceptar” en el aviso de cookies. Tu elección se guarda en tu navegador. Puedes cambiarla en cualquier momento con “Configurar cookies” al pie de cada página.",
        },
      ],
    },
    {
      title: { en: "7. How long we keep it", es: "7. Cuánto tiempo los conservamos" },
      paragraphs: [
        {
          en: "We keep your account and listings while your account is active. When you delete a listing, its photos are deleted too. If you ask us to close your account, we delete your account data and listings within 30 days, except what the law requires us to keep.",
          es: "Conservamos tu cuenta y anuncios mientras tu cuenta esté activa. Cuando eliminas un anuncio, también se eliminan sus fotos. Si nos pides cerrar tu cuenta, eliminamos los datos de la cuenta y los anuncios en un plazo de 30 días, salvo lo que la ley nos obligue a conservar.",
        },
      ],
    },
    {
      title: { en: "8. Your rights", es: "8. Tus derechos" },
      paragraphs: [
        {
          en: `Under Law 172-13 you can ask to access, correct, delete or object to the use of your personal data. You can correct most of it yourself in “My profile” and “My listings”. For anything else, email ${email}; we answer within the time the law sets. Visitors from the European Union have similar rights under the GDPR, including data portability and the right to complain to their data protection authority.`,
          es: `Según la Ley 172-13 puedes solicitar el acceso, la rectificación, la cancelación (supresión) o la oposición al uso de tus datos personales. Puedes corregir la mayoría tú mismo en “Mi perfil” y “Mis anuncios”. Para todo lo demás, escribe a ${email}; respondemos en el plazo que fija la ley. Los visitantes de la Unión Europea tienen derechos similares según el RGPD, incluida la portabilidad y el derecho a reclamar ante su autoridad de protección de datos.`,
        },
      ],
    },
    {
      title: { en: "9. Security and minors", es: "9. Seguridad y menores" },
      paragraphs: [
        {
          en: "Data travels encrypted (HTTPS), passwords are stored encrypted, and database rules stop users from seeing or changing other people’s private data. The site is for adults (18+); we do not knowingly collect data from minors.",
          es: "Los datos viajan cifrados (HTTPS), las contraseñas se guardan cifradas y las reglas de la base de datos impiden que un usuario vea o cambie datos privados de otros. El sitio es para mayores de edad (18+); no recogemos datos de menores a sabiendas.",
        },
      ],
    },
    {
      title: { en: "10. Changes", es: "10. Cambios" },
      paragraphs: [
        {
          en: "We may update this policy. We will change the date at the top and, for important changes, tell account holders by email.",
          es: "Podemos actualizar esta política. Cambiaremos la fecha al inicio y, si los cambios son importantes, avisaremos por correo a los titulares de cuentas.",
        },
      ],
    },
  ],
};

export const terms: LegalDoc = {
  title: { en: "Terms of Use", es: "Términos de Uso" },
  intro: {
    en: `These terms apply to everyone who uses ${brand.name} (${site}), operated by ${op} (“we”). By using the site or creating an account, you accept them.`,
    es: `Estos términos aplican a todas las personas que usan ${brand.name} (${site}), operado por ${op} (“nosotros”). Al usar el sitio o crear una cuenta, los aceptas.`,
  },
  sections: [
    {
      title: { en: "1. What the site is", es: "1. Qué es el sitio" },
      paragraphs: [
        {
          en: "A platform where property owners and real estate agents publish properties for sale or long-term rent on the north coast of the Dominican Republic, and where buyers and tenants can find them and contact the advertiser directly.",
          es: "Una plataforma donde propietarios y agentes inmobiliarios publican propiedades en venta o alquiler de largo plazo en la costa norte de la República Dominicana, y donde compradores e inquilinos pueden encontrarlas y contactar directamente al anunciante.",
        },
        {
          en: "We are not a real estate agent, broker, lawyer or notary. We are not a party to any sale or rental, we do not hold deposits, and we do not check that listings, titles or prices are correct. The “title status” and other facts on a listing are provided by the advertiser.",
          es: "No somos agente inmobiliario, corredor, abogado ni notario. No somos parte de ninguna venta o alquiler, no custodiamos depósitos y no verificamos que los anuncios, títulos o precios sean correctos. La “situación del título” y demás datos de un anuncio los proporciona el anunciante.",
        },
        {
          en: "Always have an independent lawyer check the title at the Registro de Títulos, and visit the property, before paying any deposit or signing anything.",
          es: "Antes de pagar cualquier depósito o firmar algo, haz siempre que un abogado independiente revise el título en el Registro de Títulos y visita la propiedad.",
        },
      ],
    },
    {
      title: { en: "2. Accounts", es: "2. Cuentas" },
      paragraphs: [
        {
          en: "You must be 18 or older and give true information. Keep your password private; you are responsible for what happens in your account. Owners may only list property they own or are authorised to sell or rent. Agents may only list property they have the owner’s permission to market.",
          es: "Debes ser mayor de 18 años y dar información veraz. Mantén tu contraseña en privado; eres responsable de lo que ocurra en tu cuenta. Los propietarios solo pueden anunciar propiedades que les pertenecen o que están autorizados a vender o alquilar. Los agentes solo pueden anunciar propiedades que el dueño les ha autorizado a promocionar.",
        },
      ],
    },
    {
      title: { en: "3. Listing rules", es: "3. Normas para los anuncios" },
      paragraphs: [
        {
          en: "Listings must be real, available, accurately described and priced, with photos of the actual property. Not allowed: fake or duplicate listings, misleading title information, properties you are not authorised to market, other people’s photos without permission, discriminatory, offensive or illegal content, and short-term (vacation) rentals for now.",
          es: "Los anuncios deben ser reales, estar disponibles y tener descripción y precio exactos, con fotos de la propiedad real. No se permite: anuncios falsos o duplicados, información engañosa sobre el título, propiedades que no estés autorizado a promocionar, fotos de otras personas sin permiso, contenido discriminatorio, ofensivo o ilegal y, por ahora, alquileres de corta estancia (vacacionales).",
        },
        {
          en: "Please confirm your listings at least every 30 days and mark them as sold or rented when they are no longer available.",
          es: "Confirma tus anuncios al menos cada 30 días y márcalos como vendidos o alquilados cuando ya no estén disponibles.",
        },
      ],
    },
    {
      title: { en: "4. Your content", es: "4. Tu contenido" },
      paragraphs: [
        {
          en: "You keep ownership of the text and photos you upload. You give us a free, non-exclusive licence to host, display, resize and share them on the site and to promote the site (for example, sharing a listing on social media) while the listing is published. You confirm you have the right to grant this licence.",
          es: "Sigues siendo dueño del texto y las fotos que subes. Nos concedes una licencia gratuita y no exclusiva para alojarlos, mostrarlos, redimensionarlos y compartirlos en el sitio y para promocionar el sitio (por ejemplo, compartir un anuncio en redes sociales) mientras el anuncio esté publicado. Confirmas que tienes derecho a concedernos esta licencia.",
        },
      ],
    },
    {
      title: { en: "5. Moderation", es: "5. Moderación" },
      paragraphs: [
        {
          en: "We may hide or remove any listing, and suspend or close any account, that breaks these terms or that we reasonably believe is fraudulent or harmful, with or without notice. If you think we made a mistake, contact us.",
          es: "Podemos ocultar o eliminar cualquier anuncio, y suspender o cerrar cualquier cuenta, que incumpla estos términos o que razonablemente consideremos fraudulento o dañino, con o sin aviso. Si crees que nos equivocamos, contáctanos.",
        },
      ],
    },
    {
      title: { en: "6. Fees", es: "6. Tarifas" },
      paragraphs: [
        {
          en: "Creating an account and publishing listings is currently free. Founding partners get premium listings free for 6 months. If we introduce paid features, we will announce the prices in advance and you will never be charged without agreeing first.",
          es: "Crear una cuenta y publicar anuncios es gratis actualmente. Los socios fundadores tienen anuncios premium gratis durante 6 meses. Si introducimos funciones de pago, anunciaremos los precios con antelación y nunca se te cobrará sin tu aceptación previa.",
        },
      ],
    },
    {
      title: { en: "7. Liability", es: "7. Responsabilidad" },
      paragraphs: [
        {
          en: "The site is provided “as is”. To the extent the law allows, we are not liable for listings or statements made by advertisers, for deals made between users, or for losses caused by relying on a listing. Nothing in these terms limits rights you have as a consumer under Dominican law.",
          es: "El sitio se ofrece “tal cual”. En la medida en que la ley lo permita, no somos responsables de los anuncios o declaraciones de los anunciantes, de los acuerdos entre usuarios ni de pérdidas causadas por confiar en un anuncio. Nada en estos términos limita los derechos que tienes como consumidor según la ley dominicana.",
        },
      ],
    },
    {
      title: { en: "8. Law and changes", es: "8. Ley aplicable y cambios" },
      paragraphs: [
        {
          en: "These terms are governed by the laws of the Dominican Republic, and its courts have jurisdiction. If the Spanish and English versions differ, the Spanish version prevails. We may update these terms; the date at the top shows the latest version, and important changes will be emailed to account holders.",
          es: "Estos términos se rigen por las leyes de la República Dominicana y sus tribunales son competentes. Si las versiones en español e inglés difieren, prevalece la versión en español. Podemos actualizar estos términos; la fecha al inicio indica la última versión y los cambios importantes se comunicarán por correo a los titulares de cuentas.",
        },
        {
          en: `Questions: ${email}.`,
          es: `Consultas: ${email}.`,
        },
      ],
    },
  ],
};
