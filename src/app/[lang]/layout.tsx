import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { Analytics } from "@/components/Analytics";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InstallPrompt } from "@/components/InstallPrompt";
import { getDictionary, hasLocale, locales } from "@/i18n";
import { siteUrl } from "@/lib/site";
import "../globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = { themeColor: "#0e7490" };

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `${brand.name}: ${brand.tagline[lang]}`, template: `%s | ${brand.name}` },
    description: getDictionary(lang).meta.description,
    alternates: { languages: { es: "/es", en: "/en" } },
    appleWebApp: { capable: true, title: "Costa Norte", statusBarStyle: "default" },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <html lang={lang} className={`${geist.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <Header lang={lang} />
        <main className="flex-1">{children}</main>
        <Footer lang={lang} />
        <Analytics lang={lang} />
        <InstallPrompt lang={lang} />
      </body>
    </html>
  );
}
