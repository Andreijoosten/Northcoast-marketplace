import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { DemoNotice } from "@/components/DemoNotice";
import { ListingForm } from "@/components/ListingForm";
import { getDictionary, hasLocale } from "@/i18n";
import { getCurrentUser, getMyListing } from "@/lib/data";
import { isDemoMode } from "@/lib/supabase/env";

export const metadata: Metadata = { robots: { index: false } };

type Props = PageProps<"/[lang]/dashboard/[id]/edit">;

export default function EditListingPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Suspense fallback={<p className="text-slate-500">…</p>}>
        <EditForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditForm({ params }: { params: Props["params"] }) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  if (isDemoMode) return <DemoNotice lang={lang} />;
  const user = await getCurrentUser();
  if (!user) redirect(`/${lang}/login`);
  const listing = await getMyListing(id);
  if (!listing) notFound();
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold text-brand-900">{getDictionary(lang).form.editTitle}</h1>
      <ListingForm lang={lang} userId={user.id} listing={listing} />
    </>
  );
}
