"use client";
/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import { getDictionary, type Locale } from "@/i18n";
import { createClient } from "@/lib/supabase/browser";
import { PHOTO_BUCKET, photoPublicUrl } from "@/lib/supabase/env";

const MAX_PHOTOS = 30;
const MAX_SIDE = 1600;

/** Shrink a photo on the phone before upload, so it works on slow mobile data. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("compress failed"))), "image/jpeg", 0.82),
  );
}

export function PhotoUploader({
  lang,
  userId,
  initial,
  onBusyChange,
}: {
  lang: Locale;
  userId: string;
  initial: string[];
  onBusyChange?: (busy: boolean) => void;
}) {
  const t = getDictionary(lang).form;
  const [paths, setPaths] = useState<string[]>(initial);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const room = MAX_PHOTOS - paths.length;
    const list = Array.from(files).slice(0, room);
    setError(null);
    setPending(list.length);
    onBusyChange?.(true);
    const supabase = createClient();
    let failed = false;
    for (const file of list) {
      try {
        const blob = await compress(file);
        const path = `${userId}/${crypto.randomUUID()}.jpg`;
        const { error } = await supabase.storage
          .from(PHOTO_BUCKET)
          .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
        if (error) throw error;
        setPaths((p) => [...p, path]);
      } catch (e) {
        console.error(e);
        failed = true;
      }
      setPending((n) => n - 1);
    }
    if (failed) setError(t.errorPhotos);
    onBusyChange?.(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  const move = (i: number) => setPaths((p) => [p[i], ...p.filter((_, j) => j !== i)]);
  const remove = (i: number) => setPaths((p) => p.filter((_, j) => j !== i));

  return (
    <div>
      <input type="hidden" name="photos" value={JSON.stringify(paths)} />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {paths.map((path, i) => (
          <div key={path} className="group relative aspect-square overflow-hidden rounded-lg bg-slate-100">
            <img src={photoPublicUrl(path)} alt="" className="h-full w-full object-cover" />
            {i === 0 && (
              <span className="absolute left-1 top-1 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                ★
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-black/50 p-1">
              {i > 0 ? (
                <button type="button" onClick={() => move(i)} className="text-[11px] text-white underline">
                  {t.makeCover}
                </button>
              ) : (
                <span />
              )}
              <button type="button" onClick={() => remove(i)} className="text-[11px] text-white underline">
                {t.remove}
              </button>
            </div>
          </div>
        ))}
        {Array.from({ length: pending }).map((_, i) => (
          <div key={`p${i}`} className="aspect-square animate-pulse rounded-lg bg-slate-200" />
        ))}
        {paths.length + pending < MAX_PHOTOS && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex aspect-square flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-sm font-medium text-slate-600 hover:border-brand-500 hover:text-brand-700"
          >
            <span className="text-2xl">＋</span>
            {t.addPhotos}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => onFiles(e.target.files)}
      />
      {pending > 0 && <p className="mt-2 text-sm text-slate-600">{t.uploading}</p>}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
