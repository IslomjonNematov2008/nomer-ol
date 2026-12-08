import React, { useState } from 'react';
import { Box, ShoppingBag, Eye } from 'lucide-react';
import { PerfumeItem } from '../types/perfume';
import { formatUzs } from '../data/perfumes';

interface Perfume3DCardProps {
  perfume: PerfumeItem;
  isSelectedInStage: boolean;
  onInspect3D: (perfume: PerfumeItem) => void;
  onOpenDetail: (perfume: PerfumeItem) => void;
  onQuickAdd: (perfume: PerfumeItem) => void;
}

const FlaconArtwork: React.FC<{ perfume: PerfumeItem }> = ({ perfume }) => (
  <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#1A171E] via-[#131117] to-[#0D0C10]">
    <div
      className="pointer-events-none absolute h-40 w-40 rounded-full opacity-25 blur-2xl"
      style={{ backgroundColor: perfume.accentHex }}
    />
    <svg
      viewBox="0 0 240 200"
      className="relative z-10 h-44 w-52 drop-shadow-2xl animate-float-slow"
      aria-hidden="true"
    >
      {/* Stone Plinth */}
      <rect x="52" y="164" width="136" height="16" rx="2" fill="#231F28" stroke="#3B3544" strokeWidth="1" />
      {/* Sculpted Cap */}
      <rect x="102" y="26" width="36" height="28" rx="3" fill={perfume.accentHex} />
      <rect x="109" y="54" width="22" height="10" fill="#B58E49" />
      {/* Crystal Body */}
      <polygon
        points="82,66 158,66 168,78 168,154 156,164 84,164 72,154 72,78"
        fill={perfume.glassTint}
        stroke={perfume.accentHex}
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
      {/* Inner Elixir */}
      <polygon
        points="86,84 154,84 160,92 160,150 152,158 88,158 80,150 80,92"
        fill={perfume.liquidColor}
        fillOpacity="0.72"
      />
      {/* Engraved Plaque */}
      <rect x="92" y="96" width="56" height="46" rx="1" fill="#121016" stroke={perfume.accentHex} strokeWidth="1" />
      <text
        x="120"
        y="114"
        textAnchor="middle"
        fill={perfume.accentHex}
        fontSize="7"
        fontFamily="serif"
        letterSpacing="2"
      >
        ZARRIN
      </text>
      <text
        x="120"
        y="128"
        textAnchor="middle"
        fill="#F5F2EB"
        fontSize="8.5"
        fontFamily="serif"
        fontWeight="bold"
      >
        {perfume.name.toUpperCase()}
      </text>
    </svg>
  </div>
);

export const Perfume3DCard: React.FC<Perfume3DCardProps> = ({
  perfume,
  isSelectedInStage,
  onInspect3D,
  onOpenDetail,
  onQuickAdd,
}) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  const [imgFailed, setImgFailed] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 14;
    const rx = (0.5 - py) * 12;
    setTilt({ rx, ry, mx: px * 100, my: py * 100, active: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  };

  const basePrice = perfume.volumeOptions[0]?.priceUzs ?? 0;

  return (
    <div
      className="perspective-1200"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <article
        className={`preserve-3d group relative flex h-full flex-col overflow-hidden rounded-xl border bg-[#131217] transition-transform duration-200 ease-out ${
          isSelectedInStage
            ? 'border-[#D4A857]/70 shadow-[0_18px_40px_rgba(212,168,87,0.12)]'
            : 'border-white/10 hover:border-white/25'
        }`}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(${tilt.active ? -3 : 0}px)`,
        }}
      >
        {/* Dynamic Specular Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(212,168,87,0.14), transparent 55%)`,
          }}
        />

        {/* Visual Area (4:3 uniform aspect ratio) */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#18161E]">
          {perfume.imageUrl && !imgFailed ? (
            <img
              src={perfume.imageUrl}
              alt={`${perfume.name} — ${perfume.subtitle}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <FlaconArtwork perfume={perfume} />
          )}

          {/* Subtle bottom contrast scrim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#131217] via-[#131217]/40 to-transparent"
          />

          {/* 3D Inspect Trigger on Media Corner */}
          <button
            type="button"
            onClick={() => onInspect3D(perfume)}
            className={`absolute top-3 right-3 z-30 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              isSelectedInStage
                ? 'border-[#D4A857] bg-[#D4A857] text-[#0B0A0D]'
                : 'border-white/15 bg-[#0B0A0D]/85 text-[#F5F2EB] hover:border-[#D4A857]/70'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            <span>{isSelectedInStage ? '3D Sahnada' : '3D Ko‘rish'}</span>
          </button>
        </div>

        {/* Editorial Card Metadata */}
        <div className="relative z-10 flex flex-1 flex-col justify-between p-5">
          <div>
            {/* Zero-Pill Metadata Row */}
            <div className="flex items-center gap-2 text-[11px] font-medium text-[#A39E93]">
              <span>{perfume.familyLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{perfume.concentrationPercent}%</span>
              {perfume.tag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#D4A857]">{perfume.tag}</span>
                </>
              )}
            </div>

            <div className="mt-1.5 flex items-baseline justify-between gap-3">
              <h3 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                {perfume.name}
              </h3>
              <span className="font-mono text-sm font-semibold text-[#D4A857] tabular-nums whitespace-nowrap">
                {formatUzs(basePrice)}
              </span>
            </div>

            <p className="mt-0.5 text-xs text-[#C8C2B6]">{perfume.subtitle}</p>

            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#8E897E]">
              {perfume.description}
            </p>
          </div>

          <div className="mt-5 flex items-center gap-2.5 border-t border-white/8 pt-4">
            <button
              type="button"
              onClick={() => onQuickAdd(perfume)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D4A857] px-3.5 py-2 text-xs font-semibold text-[#0B0A0D] transition-opacity hover:opacity-90 whitespace-nowrap"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Savatga qo‘shish</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenDetail(perfume)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#191720] px-3.5 py-2 text-xs font-medium text-[#E5E0D5] transition-colors hover:border-white/30 hover:text-white whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Batafsil</span>
            </button>
          </div>
        </div>
      </article>
    </div>
  );
};
