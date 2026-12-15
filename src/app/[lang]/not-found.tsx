import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-5xl font-bold text-brand-600">404</p>
      <p className="mt-4 text-slate-700">No se encontró esta página. · This page could not be found.</p>
      <Link href="/" className="btn-primary mt-8">
        Inicio · Home
      </Link>
    </div>
  );
}
