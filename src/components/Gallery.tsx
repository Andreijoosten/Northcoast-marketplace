"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import type { ListingPhoto } from "@/lib/types";

export function Gallery({ photos, title, emptyLabel }: { photos: ListingPhoto[]; title: string; emptyLabel: string }) {
  const [index, setIndex] = useState(0);
  if (photos.length === 0) {
    return <div className="flex aspect-[16/10] items-center justify-center rounded-xl bg-slate-100 text-slate-400">{emptyLabel}</div>;
  }
  const current = photos[Math.min(index, photos.length - 1)];
  const go = (d: number) => setIndex((i) => (i + d + photos.length) % photos.length);
  return (
    <div>
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-slate-100">
        <img src={current.url} alt={`${title} (${index + 1}/${photos.length})`} className="h-full w-full object-cover" />
        {photos.length > 1 && (
          <>
            <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-2 text-lg shadow">‹</button>
            <button type="button" aria-label="Next photo" onClick={() => go(1)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-2 text-lg shadow">›</button>
            <span className="absolute bottom-3 right-3 rounded-md bg-black/60 px-2 py-0.5 text-xs text-white">
              {index + 1} / {photos.length}
            </span>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {photos.map((p, i) => (
            <button key={p.id} type="button" onClick={() => setIndex(i)} className={`h-16 w-24 shrink-0 overflow-hidden rounded-md ring-2 ${i === index ? "ring-brand-500" : "ring-transparent"}`}>
              <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
