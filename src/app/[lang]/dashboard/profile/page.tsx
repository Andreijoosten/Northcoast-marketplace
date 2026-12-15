import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { DemoNotice } from "@/components/DemoNotice";
import { ProfileForm } from "@/components/ProfileForm";
import { getDictionary, hasLocale, type Locale } from "@/i18n";
import { getMyProfile } from "@/lib/data";
import { isDemoMode } from "@/lib/supabase/env";

export const metadata: Metadata = { robots: { index: false } };

export default async function ProfilePage({ params }: PageProps<"/[lang]/dashboard/profile">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  if (isDemoMode) return <DemoNotice lang={lang} />;
  const t = getDictionary(lang);
  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <Link href={`/${lang}/dashboard`} className="text-sm text-brand-700 hover:underline">← {t.dashboard.title}</Link>
      <h1 className="mb-6 mt-2 text-2xl font-bold text-brand-900">{t.dashboard.profile}</h1>
      <Suspense fallback={<p className="text-slate-500">…</p>}>
        <Form lang={lang} />
      </Suspense>
    </div>
  );
}

async function Form({ lang }: { lang: Locale }) {
  const profile = await getMyProfile();
  if (!profile) redirect(`/${lang}/login`);
  return <ProfileForm lang={lang} profile={profile} />;
}
