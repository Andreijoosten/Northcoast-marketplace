import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getDictionary, hasLocale } from "@/i18n";
import { isDemoMode } from "@/lib/supabase/env";

export async function generateMetadata({ params }: PageProps<"/[lang]/signup">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).auth.signupTitle, robots: { index: false } } : {};
}

export default async function Page({ params }: PageProps<"/[lang]/signup">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-6 text-2xl font-bold text-brand-900">{getDictionary(lang).auth.signupTitle}</h1>
      <AuthForm lang={lang} mode="signup" demo={isDemoMode} />
    </div>
  );
}
