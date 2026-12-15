import React, { useState } from 'react';
import { ImageOff, Maximize2 } from 'lucide-react';
import type { PostPhoto } from '../types/blog';

interface PostPhotoFigureProps {
  photo: PostPhoto;
  onZoom: (photo: PostPhoto) => void;
}

export const PostPhotoFigure: React.FC<PostPhotoFigureProps> = ({
  photo,
  onZoom,
}) => {
  const [imgError, setImgError] = useState(false);

  if (!photo.src) return null;

  return (
    <figure className="group my-7">
      <div className="relative overflow-hidden rounded-sm border border-[#E5E5E0] bg-[#F7F7F5]">
        {!imgError ? (
          <img
            src={photo.src}
            alt={photo.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            onClick={() => onZoom(photo)}
            className="max-h-[460px] w-full cursor-zoom-in object-cover transition-transform duration-300 ease-out group-hover:scale-[1.01]"
          />
        ) : (
          <div className="flex min-h-[220px] flex-col items-center justify-center p-6 text-center">
            <ImageOff className="mb-2 h-5 w-5 text-[#555555]" aria-hidden="true" />
            <p className="text-xs text-[#555555]">Unable to load image.</p>
          </div>
        )}

        {!imgError && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onZoom(photo);
            }}
            aria-label={`Zoom image: ${photo.alt}`}
            className="absolute bottom-3 right-3 inline-flex min-h-[34px] items-center gap-1.5 rounded-sm bg-[#1A1A1A]/85 px-2.5 py-1 text-xs font-medium text-white opacity-0 transition-opacity duration-150 hover:bg-[#1A1A1A] group-hover:opacity-100 focus:opacity-100"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Expand</span>
          </button>
        )}
      </div>

      {(photo.microLabel || photo.caption) && (
        <figcaption className="mt-2.5 flex flex-col gap-0.5 border-b border-[#E5E5E0]/70 pb-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {photo.microLabel ? (
              <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#555555]">
                {photo.microLabel}
              </span>
            ) : (
              <span />
            )}
            {photo.date && (
              <span className="text-xs text-[#555555] tabular-nums">{photo.date}</span>
            )}
          </div>
          {photo.caption && (
            <p className="font-serif text-[14px] italic leading-snug text-[#555555]">
              {photo.caption}
            </p>
          )}
        </figcaption>
      )}
    </figure>
  );
};
