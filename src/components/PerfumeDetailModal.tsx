import React, { useState } from 'react';
import { X, ShoppingBag, Box, Sparkles } from 'lucide-react';
import { PerfumeItem } from '../types/perfume';
import { formatUzs } from '../data/perfumes';

interface PerfumeDetailModalProps {
  perfume: PerfumeItem | null;
  onClose: () => void;
  onAddToCart: (perfume: PerfumeItem, ml: number, priceUzs: number, engraving: string) => void;
  onInspect3D: (perfume: PerfumeItem) => void;
}

export const PerfumeDetailModal: React.FC<PerfumeDetailModalProps> = ({
  perfume,
  onClose,
  onAddToCart,
  onInspect3D,
}) => {
  const [selectedVolIdx, setSelectedVolIdx] = useState(1);
  const [engraving, setEngraving] = useState('');

  if (!perfume) return null;

  const activeOption = perfume.volumeOptions[selectedVolIdx] || perfume.volumeOptions[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddToCart(perfume, activeOption.ml, activeOption.priceUzs, engraving.trim());
    setEngraving('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-[#131217] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Yopish"
          className="absolute top-4 right-4 z-20 rounded-lg border border-white/15 bg-[#0B0A0D] p-2 text-[#A39E93] transition-colors hover:text-[#F5F2EB]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Sticky Left Media Column */}
          <div className="flex flex-col justify-between bg-[#0E0D12] p-6 md:col-span-5">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10 bg-[#18161E]">
              {perfume.imageUrl ? (
                <img
                  src={perfume.imageUrl}
                  alt={perfume.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                  <span className="font-display text-3xl font-semibold text-[#D4A857]">
                    {perfume.name}
                  </span>
                  <span className="mt-1 text-xs text-[#A39E93]">{perfume.subtitle}</span>
                </div>
              )}
            </div>

            {/* Olfactory Pyramid Summary */}
            <div className="mt-5 space-y-3 border-t border-white/10 pt-4 text-xs">
              <div>
                <div className="text-[11px] font-medium text-[#D4A857]">Yuqori notalar</div>
                <div className="mt-0.5 text-[#E5E0D5]">{perfume.pyramid.top.join(' · ')}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#D4A857]">Yurak notalar</div>
                <div className="mt-0.5 text-[#E5E0D5]">{perfume.pyramid.heart.join(' · ')}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#D4A857]">Asos notalar</div>
                <div className="mt-0.5 text-[#E5E0D5]">{perfume.pyramid.base.join(' · ')}</div>
              </div>
            </div>
          </div>

          {/* Right Contiguous Purchase Module */}
          <form onSubmit={handleSubmit} className="flex flex-col justify-between p-6 md:col-span-7">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#A39E93]">
                <span>{perfume.familyLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{perfume.origin}</span>
              </div>

              <h2 id="pdp-title" className="mt-1.5 font-display text-3xl font-bold text-[#F5F2EB]">
                {perfume.name}
              </h2>
              <p className="text-sm text-[#D4A857]">{perfume.subtitle}</p>

              <p className="mt-4 text-sm leading-relaxed text-[#C8C2B6]">
                {perfume.description}
              </p>

              {/* Specs Grid */}
              <div className="mt-5 grid grid-cols-3 gap-3 border-y border-white/10 py-3.5 text-xs">
                <div>
                  <div className="text-[#8E897E]">Konsentratsiya</div>
                  <div className="mt-0.5 font-mono font-semibold text-[#F5F2EB] tabular-nums">
                    {perfume.concentrationPercent}%
                  </div>
                </div>
                <div>
                  <div className="text-[#8E897E]">Saqlanishi</div>
                  <div className="mt-0.5 font-semibold text-[#F5F2EB]">{perfume.longevityHours}</div>
                </div>
                <div>
                  <div className="text-[#8E897E]">Shleyf</div>
                  <div className="mt-0.5 font-semibold text-[#F5F2EB]">{perfume.sillage}</div>
                </div>
              </div>

              {/* Volume Selector */}
              <div className="mt-5">
                <div className="text-xs font-medium text-[#C8C2B6]">Flakon hajmini tanlang</div>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {perfume.volumeOptions.map((opt, idx) => {
                    const active = selectedVolIdx === idx;
                    return (
                      <button
                        key={opt.ml}
                        type="button"
                        onClick={() => setSelectedVolIdx(idx)}
                        className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-[#D4A857] bg-[#D4A857]/12 text-[#F5F2EB]'
                            : 'border-white/12 bg-[#0B0A0D] text-[#A39E93] hover:border-white/25'
                        }`}
                      >
                        <span className="font-mono text-xs font-semibold tabular-nums">
                          {opt.ml} ml
                        </span>
                        <span className="font-mono text-xs text-[#D4A857] tabular-nums">
                          {formatUzs(opt.priceUzs)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Personal Engraving Option */}
              <div className="mt-4">
                <label htmlFor="engraving-input" className="block text-xs font-medium text-[#C8C2B6]">
                  Flakonga bepul gravirovka (ixtiyoriy)
                </label>
                <input
                  id="engraving-input"
                  type="text"
                  maxLength={16}
                  value={engraving}
                  onChange={(e) => setEngraving(e.target.value)}
                  placeholder="Masalan: A. Karimov"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0A0D] px-3.5 py-2 text-xs text-[#F5F2EB] placeholder-[#6B665D] focus:border-[#D4A857] focus:outline-none"
                />
              </div>
            </div>

            {/* Purchase Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3 pt-4 border-t border-white/10">
              <div className="mr-auto">
                <div className="text-[11px] text-[#8E897E]">Jami narx</div>
                <div className="font-mono text-xl font-bold text-[#F5F2EB] tabular-nums">
                  {formatUzs(activeOption.priceUzs)}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onInspect3D(perfume);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#191720] px-4 py-2.5 text-xs font-medium text-[#F5F2EB] hover:border-[#D4A857]/60 whitespace-nowrap"
              >
                <Box className="h-4 w-4 text-[#D4A857]" />
                <span>3D Sahnada</span>
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-[#D4A857] px-5 py-2.5 text-xs font-semibold text-[#0B0A0D] transition-opacity hover:opacity-90 whitespace-nowrap"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Savatga qo‘shish</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
