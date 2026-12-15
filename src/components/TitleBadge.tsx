import { titleStatuses, type TitleStatus } from "@/config/listing-options";
import type { Locale } from "@/i18n";

const styles: Record<TitleStatus, string> = {
  certificate_deslinde: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  constancia_anotada: "bg-amber-50 text-amber-800 ring-amber-200",
  in_process: "bg-amber-50 text-amber-800 ring-amber-200",
  no_title: "bg-red-50 text-red-800 ring-red-200",
  unknown: "bg-slate-50 text-slate-600 ring-slate-200",
};

export function TitleBadge({ status, lang }: { status: TitleStatus; lang: Locale }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${styles[status]}`}>
      {status === "certificate_deslinde" ? "✓ " : ""}
      {titleStatuses[status][lang]}
    </span>
  );
}
