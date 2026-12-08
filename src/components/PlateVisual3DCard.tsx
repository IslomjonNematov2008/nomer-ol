import React, { useRef, useState } from 'react';
import { Eye, Gavel, Box } from 'lucide-react';
import { PlateLot } from '../types/auction';
import { formatCountdown, formatUzs } from '../data/plates';

interface PlateMiniRenderProps {
  regionCode: string;
  leftLetters: string;
  digits: string;
  rightLetters: string;
  plateType?: 'physical' | 'vip-legal';
}

export const PlateMiniRender: React.FC<PlateMiniRenderProps> = ({
  regionCode,
  leftLetters,
  digits,
  rightLetters,
  plateType = 'physical',
}) => {
  const isVip = plateType === 'vip-legal';
  return (
    <div
      className={`relative flex h-16 w-full items-center justify-between overflow-hidden rounded-lg border-2 border-zinc-950 px-3 shadow-inner ${
        isVip
          ? 'bg-gradient-to-br from-amber-50 via-amber-100 to-amber-200 text-zinc-950'
          : 'bg-gradient-to-br from-slate-50 via-slate-100 to-slate-200 text-zinc-950'
      }`}
    >
      {/* Top metallic specular streak */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/55 to-transparent" />

      {/* Region Code */}
      <div className="relative flex h-full items-center border-r-2 border-zinc-950 pr-2.5">
        <span className="font-display text-2xl font-bold tracking-tight">{regionCode}</span>
      </div>

      {/* Main Plate Number */}
      <div className="relative flex flex-1 items-center justify-center gap-2 px-2">
        {leftLetters && <span className="font-display text-2xl font-bold">{leftLetters}</span>}
        <span className="font-display text-[26px] font-bold tracking-wider">{digits}</span>
        {rightLetters && <span className="font-display text-2xl font-bold">{rightLetters}</span>}
      </div>

      {/* Flag + UZ */}
      <div className="relative flex flex-col items-center justify-center pl-1">
        <div className="flex h-3.5 w-6 flex-col overflow-hidden rounded-[1px] border border-zinc-800/40">
          <div className="h-[32%] bg-[#0099B5]" />
          <div className="h-[6%] bg-[#CE1126]" />
          <div className="h-[24%] bg-white" />
          <div className="h-[6%] bg-[#CE1126]" />
          <div className="h-[32%] bg-[#1EB53A]" />
        </div>
        <span className="mt-0.5 font-display text-[11px] font-bold leading-none text-[#0099B5]">UZ</span>
      </div>
    </div>
  );
};

interface PlateVisual3DCardProps {
  lot: PlateLot;
  now: number;
  isSelectedInStage: boolean;
  onInspect3D: (lot: PlateLot) => void;
  onBid: (lot: PlateLot) => void;
  onToggleWatch: (lotId: string) => void;
}

export const PlateVisual3DCard: React.FC<PlateVisual3DCardProps> = ({
  lot,
  now,
  isSelectedInStage,
  onInspect3D,
  onBid,
  onToggleWatch,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const remaining = Math.max(0, lot.endsAt - now);
  const isEndingSoon = remaining > 0 && remaining < 45 * 60 * 1000;
  const isEnded = remaining <= 0;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 11,
      ry: (px - 0.5) * 13,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  const statusText =
    lot.userBidStatus === 'leading'
      ? 'Siz yetakchisiz'
      : lot.userBidStatus === 'outbid'
        ? 'Stavka oshirildi'
        : isEnded
          ? 'Yakunlangan'
          : isEndingSoon
            ? 'Tez tugaydi'
            : 'Faol savdo';

  const statusColorClass =
    lot.userBidStatus === 'leading'
      ? 'text-[#FB923C]'
      : lot.userBidStatus === 'outbid'
        ? 'text-[#EF4444]'
        : isEndingSoon
          ? 'text-[#F97316]'
          : 'text-zinc-400';

  return (
    <div className="perspective-1000">
      <article
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-2px)`
            : 'rotateX(0deg) rotateY(0deg) translateY(0px)',
          transition: tilt.active ? 'transform 80ms ease-out' : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className={`preserve-3d relative flex flex-col justify-between overflow-hidden rounded-xl border bg-[#111116] p-5 ${
          isSelectedInStage
            ? 'border-[#F97316] shadow-[0_0_28px_rgba(249,115,22,0.16)]'
            : 'border-white/10 hover:border-white/25'
        }`}
      >
        {/* Dynamic 3D Crimson-Orange Specular Sheen */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(249, 115, 22, 0.14), rgba(220, 38, 38, 0.06) 40%, transparent 70%)`,
          }}
        />

        <div className="relative z-10 flex flex-col gap-4">
          {/* Clean Unboxed Metadata Line (Zero-Pill Rule) */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-zinc-400 truncate">
              <span className="font-mono text-zinc-300">{lot.lotNumber}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{lot.regionName}</span>
            </div>
            <span className={`font-medium whitespace-nowrap shrink-0 ${statusColorClass}`}>
              {statusText}
            </span>
          </div>

          {/* License Plate 3D Preview */}
          <div
            onClick={() => onInspect3D(lot)}
            className="cursor-pointer transition-transform duration-200 hover:scale-[1.01]"
            title="3D sahnada ko'rish"
          >
            <PlateMiniRender
              regionCode={lot.regionCode}
              leftLetters={lot.leftLetters}
              digits={lot.digits}
              rightLetters={lot.rightLetters}
              plateType={lot.plateType}
            />
          </div>

          {/* Pricing & Countdown Row */}
          <div className="flex items-end justify-between border-t border-white/8 pt-3.5">
            <div>
              <div className="text-xs text-zinc-400">Joriy narx</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                {formatUzs(lot.currentBid)}
              </div>
              <div className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                Zalog: {formatUzs(lot.depositAmount)} · {lot.bidsCount} stavka
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs text-zinc-400">Qolgan vaqt</div>
              <div
                className={`mt-0.5 font-mono text-base font-semibold tabular-nums ${
                  isEndingSoon ? 'text-[#EF4444]' : 'text-[#FB923C]'
                }`}
              >
                {formatCountdown(remaining)}
              </div>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="relative z-10 mt-4 flex items-center gap-2">
          <button
            type="button"
            disabled={isEnded}
            onClick={() => onBid(lot)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#EA580C] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Gavel className="h-3.5 w-3.5" />
            <span>Stavka qo‘yish</span>
          </button>

          <button
            type="button"
            onClick={() => onInspect3D(lot)}
            title="3D sahnada ko‘rish"
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isSelectedInStage
                ? 'border-[#F97316] bg-[#F97316]/15 text-[#FDBA74]'
                : 'border-white/15 bg-[#18181F] text-zinc-200 hover:border-white/30 hover:text-white'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            <span>3D</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleWatch(lot.id)}
            aria-label={lot.isWatched ? 'Kuzatuvdan olish' : "Kuzatuvga qo'shish"}
            title={lot.isWatched ? 'Kuzatuvdan olish' : "Kuzatuvga qo'shish"}
            className={`inline-flex items-center justify-center rounded-lg border px-2.5 py-2 text-xs transition-colors shrink-0 ${
              lot.isWatched
                ? 'border-[#EF4444]/60 bg-[#DC2626]/20 text-[#FCA5A5]'
                : 'border-white/15 bg-[#18181F] text-zinc-400 hover:border-white/30 hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
        </div>
      </article>
    </div>
  );
};
