"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

type GalleryImage = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  altText: string | null;
};

export default function GalleryGrid({ images }: { images: GalleryImage[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeImage = activeIndex === null ? null : images[activeIndex];

  useEffect(() => {
    if (activeIndex === null) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") {
        setActiveIndex((current) => current === null ? null : (current + 1) % images.length);
      }
      if (event.key === "ArrowLeft") {
        setActiveIndex((current) => current === null ? null : (current - 1 + images.length) % images.length);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, images.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [activeIndex]);

  return (
    <>
      <div className="columns-1 gap-5 sm:columns-2 xl:columns-3">
        {images.map((image, index) => (
          <button
            key={image.id}
            type="button"
            onClick={() => setActiveIndex(index)}
            aria-label={`Görseli büyüt: ${image.title}`}
            className="group mb-5 inline-block w-full break-inside-avoid overflow-hidden rounded-2xl border border-blue-100 bg-white text-left shadow-sm shadow-blue-950/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/10"
          >
            <span className="block overflow-hidden bg-slate-50">
              {/* Native image sizing preserves each uploaded image's actual aspect ratio. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.imageUrl}
                alt={image.altText || image.title}
                loading="lazy"
                className="block h-auto w-full transition duration-500 group-hover:scale-[1.02]"
              />
            </span>
            <span className="block p-4 sm:p-5">
              <span className="block text-base font-bold text-[#0a2a5e]">{image.title}</span>
              {image.description && (
                <span className="mt-2 block text-sm leading-6 text-slate-600">{image.description}</span>
              )}
              <span className="mt-4 inline-flex text-xs font-bold text-[#1e7fd0]">Büyük görüntüle</span>
            </span>
          </button>
        ))}
      </div>

      {activeImage && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`gallery-title-${activeImage.id}`}
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#071d35]/95 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setActiveIndex(null)}
        >
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            className="absolute right-3 top-3 z-20 rounded-full border border-white/15 bg-white/10 p-3 text-white transition hover:bg-white/20 sm:right-6 sm:top-6"
            aria-label="Kapat"
          >
            <X size={22} />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveIndex((activeIndex - 1 + images.length) % images.length);
                }}
                className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/15 bg-white/10 p-2.5 text-white transition hover:bg-white/20 sm:left-5 sm:p-3"
                aria-label="Önceki görsel"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveIndex((activeIndex + 1) % images.length);
                }}
                className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/15 bg-white/10 p-2.5 text-white transition hover:bg-white/20 sm:right-5 sm:p-3"
                aria-label="Sonraki görsel"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}

          <div className="flex max-h-[94vh] w-full max-w-6xl flex-col items-center px-8 sm:px-16" onClick={(event) => event.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage.imageUrl}
              alt={activeImage.altText || activeImage.title}
              className="max-h-[74vh] max-w-full rounded-xl object-contain shadow-2xl"
            />
            <div className="mt-4 max-w-3xl text-center sm:mt-5">
              <h2 id={`gallery-title-${activeImage.id}`} className="text-lg font-bold text-white sm:text-xl">{activeImage.title}</h2>
              {activeImage.description && <p className="mt-2 text-sm leading-6 text-slate-300">{activeImage.description}</p>}
              <p className="mt-3 text-xs text-slate-400">{activeIndex + 1} / {images.length}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
