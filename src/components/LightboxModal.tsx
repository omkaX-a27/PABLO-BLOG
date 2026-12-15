import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { PostPhoto } from '../types/blog';

interface LightboxModalProps {
  photo: PostPhoto | null;
  onClose: () => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({ photo, onClose }) => {
  useEffect(() => {
    if (!photo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [photo, onClose]);

  if (!photo) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={photo.alt}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/92 p-4 backdrop-blur-xs sm:p-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col"
      >
        <div className="mb-3 flex items-center justify-between gap-4 text-white">
          <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-300">
            <span className="font-semibold tracking-[0.08em] uppercase text-white">
              {photo.microLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{photo.date}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close expanded photo"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-neutral-700 bg-[#1A1A1A] text-white transition-colors hover:bg-neutral-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-hidden rounded-sm bg-black">
          <img
            src={photo.src}
            alt={photo.alt}
            referrerPolicy="no-referrer"
            className="max-h-[75vh] w-full object-contain"
          />
        </div>

        <p className="mt-3 font-serif text-base italic leading-relaxed text-neutral-200">
          {photo.caption}
        </p>
      </div>
    </div>
  );
};
