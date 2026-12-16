import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { getDictionary, hasLocale, type Locale } from "@/i18n";
import { isDemoMode } from "@/lib/supabase/env";

export async function generateMetadata({ params }: PageProps<"/[lang]/signup">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).auth.signupTitle, robots: { index: false } } : {};
}

export default async function Page({ params, searchParams }: PageProps<"/[lang]/signup">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-6 text-2xl font-bold text-brand-900">{getDictionary(lang).auth.signupTitle}</h1>
      <Suspense fallback={<AuthForm lang={lang} mode="signup" demo={isDemoMode} />}>
        <SignupForm lang={lang} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** Pre-selects "owner" or "agent" from the link the visitor came from (?type=agent). */
async function SignupForm({ lang, searchParams }: { lang: Locale; searchParams: PageProps<"/[lang]/signup">["searchParams"] }) {
  const { type } = await searchParams;
  return <AuthForm lang={lang} mode="signup" demo={isDemoMode} initialType={type === "agent" ? "agent" : "owner"} />;
}
