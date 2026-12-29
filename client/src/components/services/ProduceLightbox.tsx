import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight, ShieldCheck, MapPin } from 'lucide-react';
import { ProduceListing } from '../../types/frontend';
import { useTranslatedList, useTranslation } from '../../i18n';

interface ProduceLightboxProps {
  listing: ProduceListing | null;
  photoIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}

export const ProduceLightbox: React.FC<ProduceLightboxProps> = ({
  listing,
  photoIndex,
  onChangeIndex,
  onClose,
}) => {
  const { t } = useTranslation();
  const tr = useTranslatedList([
    'Photo',
    'of',
    'Verification Notes:',
    'Close photo lightbox',
    'Previous sample photo',
    'Next sample photo',
    ...(listing ? [listing.cropName, listing.variety, ...listing.photos.flatMap((p) => [p.caption, p.verificationNote])] : []),
  ]);
  useEffect(() => {
    if (!listing) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') {
        onChangeIndex((photoIndex - 1 + listing.photos.length) % listing.photos.length);
      }
      if (e.key === 'ArrowRight') {
        onChangeIndex((photoIndex + 1) % listing.photos.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [listing, photoIndex, onChangeIndex, onClose]);

  if (!listing || typeof document === 'undefined') return null;

  const currentPhoto = listing.photos[photoIndex] || listing.photos[0];

  return createPortal(
    <div
      id="produce-lightbox-backdrop"
      className="fixed inset-0 z-[90] h-dvh bg-[#0B301D]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="produce-lightbox-modal"
        className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto bg-[#FAF8EF] rounded-3xl shadow-2xl border border-white/15"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="bg-white px-5 py-4 border-b border-[#123F27]/10 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-[#4D8B38]">
              <span>{listing.listingCode}</span>
              <span>•</span>
              <span>
                {tr('Photo')} {photoIndex + 1} {tr('of')} {listing.photos.length}
              </span>
            </div>
            <h3 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27] truncate">
              {tr(listing.cropName)} ({tr(listing.variety)})
            </h3>
          </div>

          <button
            type="button"
            id="lightbox-close-btn"
            onClick={onClose}
            aria-label={tr('Close photo lightbox')}
            className="w-9 h-9 rounded-full bg-[#EAF3DF] hover:bg-[#123F27] text-[#123F27] hover:text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Enlarged Image & Prev/Next Controls */}
        <div className="relative bg-[#202820] aspect-[16/10] max-h-[60vh] w-full flex items-center justify-center overflow-hidden">
          <img
            src={currentPhoto.url}
            alt={currentPhoto.caption}
            className="w-full h-full object-contain"
          />

          <button
            type="button"
            id="lightbox-prev-btn"
            onClick={() =>
              onChangeIndex((photoIndex - 1 + listing.photos.length) % listing.photos.length)
            }
            aria-label={tr('Previous sample photo')}
            className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#123F27] shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            id="lightbox-next-btn"
            onClick={() => onChangeIndex((photoIndex + 1) % listing.photos.length)}
            aria-label={tr('Next sample photo')}
            className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#123F27] shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Caption & Verification Notes */}
        <div className="bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-bold text-[#123F27]">{tr(currentPhoto.caption)}</div>
            <div className="inline-flex items-center gap-1.5 text-xs text-[#687269]">
              <MapPin className="w-3.5 h-3.5 text-[#4D8B38]" />
              <span>
                {listing.village}, {listing.mandal}, {listing.district}, {listing.state}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#EAF3DF]/80 border border-[#4D8B38]/25 flex items-start gap-2.5 text-xs text-[#123F27]">
            <ShieldCheck className="w-4 h-4 text-[#4D8B38] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">{tr('Verification Notes:')} </span>
              <span className="text-[#202820]">{tr(currentPhoto.verificationNote)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              {listing.photos.map((p, idx) => (
                <button
                  key={p.caption}
                  type="button"
                  onClick={() => onChangeIndex(idx)}
                  className={`w-14 h-10 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                    idx === photoIndex ? 'border-[#123F27]' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={p.url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-[#123F27] text-white text-xs font-semibold hover:bg-[#0B301D] transition-colors cursor-pointer"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
