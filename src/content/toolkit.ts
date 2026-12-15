/**
 * Content of the "Sell it yourself" seller toolkit page, in both languages.
 * This is general information. Have a Dominican lawyer review it before launch.
 */
import type { Label } from "@/config/listing-options";

export const saleSteps: { title: Label; body: Label }[] = [
  {
    title: { en: "Gather your documents", es: "Reúne tus documentos" },
    body: {
      en: "Certificate of title (certificado de título), your cédula or passport, the survey plan (deslinde) if there is one, and receipts showing the property tax (IPI) is paid up to date.",
      es: "Certificado de título, tu cédula o pasaporte, el plano de mensura (deslinde) si existe, y los recibos que muestran que el impuesto IPI está al día.",
    },
  },
  {
    title: { en: "Check the title", es: "Verifica el título" },
    body: {
      en: "Request a certificación de estado jurídico del inmueble from the Registro de Títulos. It shows who owns the property and any mortgage, lien or dispute registered on it. Buyers will ask for it.",
      es: "Solicita una certificación de estado jurídico del inmueble en el Registro de Títulos. Muestra quién es el dueño y cualquier hipoteca, gravamen o litis registrada. Los compradores la pedirán.",
    },
  },
  {
    title: { en: "Check taxes at the DGII", es: "Revisa los impuestos en la DGII" },
    body: {
      en: "Make sure the IPI property tax is paid and ask your lawyer whether capital gains tax applies to your sale. Pending taxes delay the transfer.",
      es: "Asegúrate de que el IPI está pagado y pregunta a tu abogado si aplica el impuesto sobre ganancia de capital a tu venta. Los impuestos pendientes retrasan el traspaso.",
    },
  },
  {
    title: { en: "Set the price and list it", es: "Fija el precio y publica" },
    body: {
      en: "Compare similar listings in your neighbourhood, then post your listing with good photos, the size in m², and the title status. Listings with clear title sell faster.",
      es: "Compara anuncios parecidos en tu sector y publica tu anuncio con buenas fotos, los m² y la situación del título. Los anuncios con título claro se venden más rápido.",
    },
  },
  {
    title: { en: "Sign a promise of sale", es: "Firma una promesa de venta" },
    body: {
      en: "When you agree on a price, sign a promesa de venta with the buyer. It sets the price, the deposit (often around 10%), the deadline for the final sale and what happens if either side backs out. Signatures are legalised by a notary.",
      es: "Cuando acuerden el precio, firma una promesa de venta con el comprador. Fija el precio, el depósito (a menudo cerca del 10%), la fecha límite para la venta final y qué pasa si una de las partes se retira. Las firmas las legaliza un notario.",
    },
  },
  {
    title: { en: "Sign the final sale contract", es: "Firma el contrato de venta definitivo" },
    body: {
      en: "Sign the contrato de venta before a notary when the buyer pays the balance. Use a lawyer or escrow arrangement for the payment rather than cash.",
      es: "Firma el contrato de venta ante notario cuando el comprador pague el resto. Usa un abogado o una cuenta de garantía (escrow) para el pago, no efectivo.",
    },
  },
  {
    title: { en: "Transfer tax and new title", es: "Impuesto de transferencia y nuevo título" },
    body: {
      en: "The buyer pays the 3% transfer tax at the DGII, then the sale is registered at the Registro de Títulos, which issues a new certificate of title in the buyer's name. Buyer closing costs usually total about 4.25% to 5% of the price.",
      es: "El comprador paga el 3% de impuesto de transferencia en la DGII y luego se inscribe la venta en el Registro de Títulos, que emite un nuevo certificado de título a nombre del comprador. Los gastos de cierre del comprador suelen sumar entre 4,25% y 5% del precio.",
    },
  },
];

export const agreements: { title: Label; body: Label }[] = [
  {
    title: { en: "Promise of sale (promesa de venta)", es: "Promesa de venta" },
    body: { en: "Locks in the price and deposit before the final sale.", es: "Fija el precio y el depósito antes de la venta final." },
  },
  {
    title: { en: "Final sale contract (contrato de venta)", es: "Contrato de venta definitivo" },
    body: { en: "Transfers ownership; signed before a notary.", es: "Transfiere la propiedad; se firma ante notario." },
  },
  {
    title: { en: "Residential lease (contrato de alquiler)", es: "Contrato de alquiler" },
    body: { en: "Long-term rental with deposit, term and house rules.", es: "Alquiler a largo plazo con depósito, plazo y reglas." },
  },
  {
    title: { en: "Listing agreement with an agent", es: "Contrato de corretaje con un agente" },
    body: { en: "Exclusive or non-exclusive, with the commission agreed.", es: "Exclusivo o no exclusivo, con la comisión acordada." },
  },
  {
    title: { en: "Property inspection checklist", es: "Lista de inspección de la propiedad" },
    body: { en: "What to check on a viewing: water, power, roof, title.", es: "Qué revisar en una visita: agua, luz, techo, título." },
  },
];

export const aiPrompts: { title: Label; prompt: Label }[] = [
  {
    title: { en: "Price my property", es: "Ponle precio a mi propiedad" },
    prompt: {
      en: "I want to sell a [property type] in [neighbourhood, town], Dominican Republic. It has [bedrooms] bedrooms, [bathrooms] bathrooms, [built m²] m² built on a [lot m²] m² lot, and [key features]. The title status is [certificate with deslinde / constancia anotada / in process]. Here are similar listings I found: [paste 3 to 5 listings with price and size]. Suggest a realistic asking price range in US dollars, explain your reasoning per m², and tell me what would justify the top of the range.",
      es: "Quiero vender un/a [tipo de propiedad] en [sector, pueblo], República Dominicana. Tiene [habitaciones] habitaciones, [baños] baños, [m² de construcción] m² construidos en un solar de [m² del solar] m², y [características principales]. La situación del título es [certificado con deslinde / constancia anotada / en proceso]. Estos son anuncios parecidos que encontré: [pega 3 a 5 anuncios con precio y tamaño]. Sugiere un rango de precio realista en dólares, explica tu razonamiento por m² y dime qué justificaría la parte alta del rango.",
    },
  },
  {
    title: { en: "Write my listing in Spanish and English", es: "Escribe mi anuncio en español e inglés" },
    prompt: {
      en: "Write a property listing for a [property type] in [neighbourhood, town] on the Dominican north coast. Facts: [bedrooms, bathrooms, m², lot size, price, title status, amenities such as pool, generator, cistern, ocean view, distance to the beach]. Give me a title of under 70 characters and a description of about 120 words, first in Spanish, then in English. Be accurate and specific, no exaggeration, and mention the title status.",
      es: "Escribe un anuncio para un/a [tipo de propiedad] en [sector, pueblo] en la costa norte dominicana. Datos: [habitaciones, baños, m², solar, precio, situación del título, comodidades como piscina, planta, cisterna, vista al mar, distancia a la playa]. Dame un título de menos de 70 caracteres y una descripción de unas 120 palabras, primero en español y luego en inglés. Sé preciso y concreto, sin exagerar, y menciona la situación del título.",
    },
  },
  {
    title: { en: "Answer a buyer's questions", es: "Responde las preguntas de un comprador" },
    prompt: {
      en: "I'm selling my [property type] in [town]. A buyer sent me this message: [paste message]. Here are the facts of my property: [facts]. Draft a friendly, honest reply in [Spanish/English] that answers each question, and list anything I should check with my lawyer before answering.",
      es: "Estoy vendiendo mi [tipo de propiedad] en [pueblo]. Un comprador me envió este mensaje: [pega el mensaje]. Estos son los datos de mi propiedad: [datos]. Redacta una respuesta amable y honesta en [español/inglés] que conteste cada pregunta, y haz una lista de lo que debería consultar con mi abogado antes de responder.",
    },
  },
  {
    title: { en: "Prepare for a viewing", es: "Prepárate para una visita" },
    prompt: {
      en: "I have a viewing of my [property type] in [town] with a [local / foreign] buyer. Give me a checklist to prepare the property, the documents to have ready (title, IPI receipts, plans), the questions buyers on the DR north coast usually ask (water, power backup, title, HOA), and good answers based on these facts: [facts].",
      es: "Tengo una visita de mi [tipo de propiedad] en [pueblo] con un comprador [local / extranjero]. Dame una lista para preparar la propiedad, los documentos que debo tener listos (título, recibos del IPI, planos), las preguntas que suelen hacer los compradores en la costa norte (agua, planta eléctrica, título, mantenimiento) y buenas respuestas según estos datos: [datos].",
    },
  },
  {
    title: { en: "Respond to an offer", es: "Responde a una oferta" },
    prompt: {
      en: "I'm asking [asking price] for my property and received an offer of [offer] with these conditions: [conditions]. My lowest acceptable price is [minimum] and I'd like to close by [date]. Draft a polite counter-offer message in [Spanish/English], and explain the trade-offs of accepting, countering or declining.",
      es: "Pido [precio] por mi propiedad y recibí una oferta de [oferta] con estas condiciones: [condiciones]. Mi precio mínimo aceptable es [mínimo] y quiero cerrar antes del [fecha]. Redacta un mensaje de contraoferta cortés en [español/inglés] y explica las ventajas y desventajas de aceptar, contraofertar o rechazar.",
    },
  },
  {
    title: { en: "Build my document checklist", es: "Arma mi lista de documentos" },
    prompt: {
      en: "I am selling a [property type] in [town], Dominican Republic. I am a [Dominican resident / foreigner living abroad] and the property is owned by [me personally / a company]. Make me a checklist of every document I need for the sale, where to get each one (Registro de Títulos, DGII, municipality, notary), and roughly how long each takes. Mark the items my lawyer should handle.",
      es: "Estoy vendiendo un/a [tipo de propiedad] en [pueblo], República Dominicana. Soy [residente dominicano / extranjero que vive fuera] y la propiedad está a nombre de [mí / una empresa]. Hazme una lista de todos los documentos que necesito para la venta, dónde se obtiene cada uno (Registro de Títulos, DGII, ayuntamiento, notario) y cuánto tarda aproximadamente. Marca lo que debería encargarse mi abogado.",
    },
  },
];
