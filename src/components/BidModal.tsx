import React, { useState } from 'react';
import { Gavel, AlertCircle, Wallet, X } from 'lucide-react';
import { PlateLot, WalletState } from '../types/auction';
import { formatPlateCode, formatUzs } from '../data/plates';
import { PlateMiniRender } from './PlateVisual3DCard';

interface BidModalProps {
  lot: PlateLot | null;
  wallet: WalletState;
  onClose: () => void;
  onConfirmBid: (lotId: string, newBidAmount: number) => void;
  onOpenPayments: () => void;
}

export const BidModal: React.FC<BidModalProps> = ({
  lot,
  wallet,
  onClose,
  onConfirmBid,
  onOpenPayments,
}) => {
  const [stepMultiplier, setStepMultiplier] = useState(1);

  if (!lot) return null;

  const nextMinBid = lot.currentBid + lot.minStep * stepMultiplier;
  const needsDepositLock = lot.userBidStatus === 'none';
  const requiredNow = needsDepositLock ? lot.depositAmount : 0;
  const hasEnoughBalance = wallet.availableBalance >= requiredNow;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasEnoughBalance) return;
    onConfirmBid(lot.id, nextMinBid);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-lg rounded-xl border border-white/15 bg-[#111116] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <div className="text-xs text-[#F97316]">
              {lot.lotNumber} · {lot.regionName}
            </div>
            <h3 className="font-display text-xl font-bold text-white">
              Stavka qo‘yish · {formatPlateCode(lot)}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="my-5">
          <PlateMiniRender
            regionCode={lot.regionCode}
            leftLetters={lot.leftLetters}
            digits={lot.digits}
            rightLetters={lot.rightLetters}
            plateType={lot.plateType}
          />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#09090B] p-3.5 text-xs">
            <div>
              <div className="text-zinc-400">Joriy eng yuqori narx</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-white tabular-nums">
                {formatUzs(lot.currentBid)}
              </div>
            </div>
            <div>
              <div className="text-zinc-400">Minimal qadam</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-[#FB923C] tabular-nums">
                +{formatUzs(lot.minStep)}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs text-zinc-400">Qadamni tanlang</label>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 5].map((mult) => (
                <button
                  key={mult}
                  type="button"
                  onClick={() => setStepMultiplier(mult)}
                  className={`rounded-lg border py-2 font-mono text-xs font-semibold transition-colors ${
                    stepMultiplier === mult
                      ? 'border-[#F97316] bg-[#F97316]/15 text-[#FDBA74]'
                      : 'border-white/10 bg-[#09090B] text-zinc-300 hover:border-white/25'
                  }`}
                >
                  +{mult} qadam ({formatUzs(lot.minStep * mult)})
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Yangi stavkangiz:</span>
              <span className="font-mono text-lg font-bold text-white tabular-nums">
                {formatUzs(nextMinBid)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-zinc-400">
                {needsDepositLock ? 'Band qilinadigan zalog (10%):' : 'Zalog holati:'}
              </span>
              <span className="font-mono text-[#FB923C] tabular-nums">
                {needsDepositLock ? formatUzs(lot.depositAmount) : 'Oldindan band qilingan'}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-zinc-400">Mavjud balansingiz:</span>
              <span className="font-mono text-zinc-200 tabular-nums">{formatUzs(wallet.availableBalance)}</span>
            </div>
          </div>

          {!hasEnoughBalance && (
            <div className="flex items-start gap-2 rounded-lg border border-[#EF4444]/50 bg-[#DC2626]/15 p-3 text-xs text-[#FCA5A5]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex-1">
                Balansingizda yetarli zalog mablag‘i mavjud emas. Avval hisobingizni to‘ldiring.
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPayments();
                }}
                className="inline-flex items-center gap-1 rounded bg-[#DC2626] px-2.5 py-1 font-semibold text-white hover:bg-[#B91C1C] whitespace-nowrap"
              >
                <Wallet className="h-3 w-3" />
                <span>To‘ldirish</span>
              </button>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-1/3 rounded-lg border border-white/15 bg-[#18181F] py-2.5 text-sm font-medium text-zinc-300 hover:text-white"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={!hasEnoughBalance}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#EA580C] py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Gavel className="h-4 w-4" />
              <span>Tasdiqlash · {formatUzs(nextMinBid)}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
