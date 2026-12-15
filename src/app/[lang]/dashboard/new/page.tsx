import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { DemoNotice } from "@/components/DemoNotice";
import { ListingForm } from "@/components/ListingForm";
import { getDictionary, hasLocale, type Locale } from "@/i18n";
import { getCurrentUser } from "@/lib/data";
import { isDemoMode } from "@/lib/supabase/env";

export const metadata: Metadata = { robots: { index: false } };

export default async function NewListingPage({ params }: PageProps<"/[lang]/dashboard/new">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  if (isDemoMode) return <DemoNotice lang={lang} />;
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-brand-900">{getDictionary(lang).form.newTitle}</h1>
      <Suspense fallback={<p className="text-slate-500">…</p>}>
        <NewForm lang={lang} />
      </Suspense>
    </div>
  );
}

async function NewForm({ lang }: { lang: Locale }) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${lang}/login`);
  return <ListingForm lang={lang} userId={user.id} />;
}
