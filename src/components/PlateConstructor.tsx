import React, { useMemo, useState } from 'react';
import { PlusCircle, Sparkles, ArrowRight } from 'lucide-react';
import { FrameFinish, PlateLot } from '../types/auction';
import { UZ_REGIONS, estimatePlateValue, formatPlateCode, formatUzs } from '../data/plates';
import { Plate3DCanvas } from './Plate3DCanvas';

interface PlateConstructorProps {
  existingLots: PlateLot[];
  finish: FrameFinish;
  onFinishChange: (f: FrameFinish) => void;
  onCreateCustomLot: (lot: PlateLot) => void;
  onSelectExistingLot: (lot: PlateLot) => void;
}

const POPULAR_PRESETS = [
  { regionCode: '01', leftLetters: 'Z', digits: '777', rightLetters: 'ZZ', plateType: 'physical' as const },
  { regionCode: '01', leftLetters: '', digits: '001', rightLetters: 'VIP', plateType: 'vip-legal' as const },
  { regionCode: '10', leftLetters: 'A', digits: '707', rightLetters: 'AA', plateType: 'physical' as const },
  { regionCode: '30', leftLetters: 'S', digits: '555', rightLetters: 'SS', plateType: 'physical' as const },
];

export const PlateConstructor: React.FC<PlateConstructorProps> = ({
  existingLots,
  finish,
  onFinishChange,
  onCreateCustomLot,
  onSelectExistingLot,
}) => {
  const [regionCode, setRegionCode] = useState('01');
  const [leftLetters, setLeftLetters] = useState('X');
  const [digits, setDigits] = useState('777');
  const [rightLetters, setRightLetters] = useState('XX');
  const [plateType, setPlateType] = useState<'physical' | 'vip-legal'>('physical');
  const [createdNotice, setCreatedNotice] = useState<string | null>(null);

  const cleanDigits = digits.replace(/\D/g, '').slice(0, 3).padStart(3, '0');
  const cleanLeft = plateType === 'vip-legal' ? '' : leftLetters.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 1);
  const cleanRight = rightLetters.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 3);

  const valuation = useMemo(
    () => estimatePlateValue(cleanDigits, cleanLeft, cleanRight),
    [cleanDigits, cleanLeft, cleanRight]
  );

  const matchingLot = useMemo(() => {
    const target = formatPlateCode({
      regionCode,
      leftLetters: cleanLeft,
      digits: cleanDigits,
      rightLetters: cleanRight,
    });
    return existingLots.find((l) => formatPlateCode(l) === target) || null;
  }, [existingLots, regionCode, cleanLeft, cleanDigits, cleanRight]);

  const regionObj = UZ_REGIONS.find((r) => r.code === regionCode) || UZ_REGIONS[0];

  const handlePublishToAuction = () => {
    if (matchingLot) {
      onSelectExistingLot(matchingLot);
      return;
    }

    const now = Date.now();
    const newLot: PlateLot = {
      id: `lot-custom-${now}`,
      lotNumber: `LOT-${String(8900 + existingLots.length + 1)}`,
      regionCode,
      regionName: regionObj.name,
      leftLetters: cleanLeft,
      digits: cleanDigits,
      rightLetters: cleanRight || 'AA',
      category: valuation.startPrice >= 60_000_000 ? 'vip' : valuation.startPrice >= 30_000_000 ? 'triple' : 'mirror',
      plateType,
      startPrice: valuation.startPrice,
      currentBid: valuation.startPrice,
      minStep: Math.max(500_000, Math.round(valuation.startPrice * 0.03)),
      depositAmount: valuation.deposit,
      bidsCount: 0,
      endsAt: now + 3 * 60 * 60 * 1000,
      isWatched: true,
      userBidStatus: 'none',
      bidHistory: [
        {
          time: new Date(now).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
          amount: valuation.startPrice,
          bidder: "Boshlang'ich narx",
        },
      ],
    };

    onCreateCustomLot(newLot);
    setCreatedNotice(`${formatPlateCode(newLot)} auksionga muvaffaqiyatli qo‘shildi`);
    setTimeout(() => setCreatedNotice(null), 4000);
  };

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#F97316]">Shaxsiy avtoraqam konstruktori</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            3D Avtoraqam Yaratish va Baholash
          </h2>
        </div>
        <p className="max-w-md text-sm text-zinc-400">
          O‘zingizga yoqqan kombinatsiyani tering, 3D sahnada har tomondan tekshiring va auksionga buyurtma bering.
        </p>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left Controls */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111116] p-6 lg:col-span-5">
          <div className="space-y-5">
            {/* Plate Format Toggle */}
            <div>
              <label className="mb-2 block text-xs font-medium text-zinc-400">Raqam turi</label>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#09090B] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setPlateType('physical');
                    if (!leftLetters) setLeftLetters('A');
                    if (rightLetters === 'VIP') setRightLetters('AA');
                  }}
                  className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    plateType === 'physical' ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Jismoniy shaxs
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlateType('vip-legal');
                    setRightLetters('VIP');
                  }}
                  className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    plateType === 'vip-legal' ? 'bg-[#F97316] text-black font-semibold' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  VIP Yuridik
                </button>
              </div>
            </div>

            {/* Region & Characters Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">Hudud</label>
                <select
                  value={regionCode}
                  onChange={(e) => setRegionCode(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2.5 font-mono text-sm font-semibold text-white focus:border-[#F97316] focus:outline-none"
                >
                  {UZ_REGIONS.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.code} · {r.name}
                    </option>
                  ))}
                </select>
              </div>

              {plateType === 'physical' && (
                <div>
                  <label className="mb-1.5 block text-xs text-zinc-400">Harf</label>
                  <input
                    type="text"
                    maxLength={1}
                    value={leftLetters}
                    onChange={(e) => setLeftLetters(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())}
                    placeholder="A"
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-center font-display text-base font-bold uppercase text-white focus:border-[#F97316] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">Raqam (3 ta)</label>
                <input
                  type="text"
                  maxLength={3}
                  value={digits}
                  onChange={(e) => setDigits(e.target.value.replace(/\D/g, ''))}
                  placeholder="777"
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-center font-display text-base font-bold text-white focus:border-[#F97316] focus:outline-none"
                />
              </div>

              <div className={plateType === 'vip-legal' ? 'col-span-2' : ''}>
                <label className="mb-1.5 block text-xs text-zinc-400">Seriya</label>
                <input
                  type="text"
                  maxLength={plateType === 'vip-legal' ? 3 : 2}
                  value={rightLetters}
                  onChange={(e) => setRightLetters(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())}
                  placeholder={plateType === 'vip-legal' ? 'VIP' : 'AA'}
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-center font-display text-base font-bold uppercase text-white focus:border-[#F97316] focus:outline-none"
                />
              </div>
            </div>

            {/* Popular Quick Combinations */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs text-zinc-400">
                <Sparkles className="h-3.5 w-3.5 text-[#F97316]" />
                <span>Mashhur kombinatsiyalar</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {POPULAR_PRESETS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setRegionCode(p.regionCode);
                      setLeftLetters(p.leftLetters);
                      setDigits(p.digits);
                      setRightLetters(p.rightLetters);
                      setPlateType(p.plateType);
                    }}
                    className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-left font-display text-xs font-semibold text-zinc-200 transition-colors hover:border-[#F97316]/60 hover:text-white"
                  >
                    {p.regionCode} {p.leftLetters} {p.digits} {p.rightLetters}
                  </button>
                ))}
              </div>
            </div>

            {/* Valuation Breakdown */}
            <div className="border-t border-white/10 pt-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Toifa</span>
                <span className="font-medium text-[#FB923C]">{valuation.categoryLabel}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-zinc-400">Taxminiy boshlang‘ich narx</span>
                <span className="font-mono text-lg font-bold text-white tabular-nums">
                  {formatUzs(valuation.startPrice)}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs">
                <span className="text-zinc-400">Talab etiladigan zalog (10%)</span>
                <span className="font-mono text-zinc-300 tabular-nums">{formatUzs(valuation.deposit)}</span>
              </div>
            </div>
          </div>

          <div className="mt-6">
            {createdNotice && (
              <div className="mb-3 rounded-lg border border-[#F97316]/40 bg-[#F97316]/10 px-3 py-2 text-xs text-[#FDBA74]">
                {createdNotice}
              </div>
            )}

            {matchingLot ? (
              <button
                type="button"
                onClick={handlePublishToAuction}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#F97316] px-4 py-3 text-sm font-semibold text-black transition-opacity hover:opacity-95"
              >
                <span>Bu raqam auksionda mavjud · Savdoga o‘tish</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePublishToAuction}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#EA580C] px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Auksionga lot sifatida chiqarish</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Live 3D Stage */}
        <div className="lg:col-span-7">
          <Plate3DCanvas
            regionCode={regionCode}
            leftLetters={cleanLeft}
            digits={cleanDigits}
            rightLetters={cleanRight || 'AA'}
            plateType={plateType}
            lotNumber={matchingLot ? matchingLot.lotNumber : 'MAXSUS BUYURTMA'}
            priceLabel={matchingLot ? `Joriy: ${formatUzs(matchingLot.currentBid)}` : `Boshlang'ich: ${formatUzs(valuation.startPrice)}`}
            finish={finish}
            onFinishChange={onFinishChange}
          />
        </div>
      </div>
    </section>
  );
};
