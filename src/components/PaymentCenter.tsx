import React, { useMemo, useRef, useState } from 'react';
import { CreditCard, CheckCircle2, Receipt, ArrowUpRight, Lock, RotateCcw, X } from 'lucide-react';
import { PaymentMethod, PaymentTransaction, WalletState } from '../types/auction';
import { formatUzs } from '../data/plates';

interface PaymentCenterProps {
  wallet: WalletState;
  transactions: PaymentTransaction[];
  onTopUp: (amount: number, method: PaymentMethod, cardLast4: string) => void;
}

const PAYMENT_METHODS: { id: PaymentMethod; label: string; subtitle: string; gradient: string }[] = [
  { id: 'uzcard', label: 'Uzcard', subtitle: '0% komissiya · Darhol', gradient: 'from-[#18181B] via-[#7F1D1D] to-[#DC2626]' },
  { id: 'humo', label: 'Humo', subtitle: '0% komissiya · Tezkor', gradient: 'from-[#18181B] via-[#9A3412] to-[#F97316]' },
  { id: 'payme', label: 'Payme', subtitle: 'Ilova orqali tasdiqlash', gradient: 'from-[#09090B] via-[#B91C1C] to-[#EA580C]' },
  { id: 'click', label: 'Click Up', subtitle: 'Bir bosishda to‘lov', gradient: 'from-[#141418] via-[#DC2626] to-[#F59E0B]' },
  { id: 'visa', label: 'Visa / MC', subtitle: 'Xalqaro karta', gradient: 'from-[#111115] via-[#450A0A] to-[#EA580C]' },
];

const QUICK_AMOUNTS = [1_000_000, 5_000_000, 20_000_000, 50_000_000];

export const PaymentCenter: React.FC<PaymentCenterProps> = ({ wallet, transactions, onTopUp }) => {
  const [method, setMethod] = useState<PaymentMethod>('uzcard');
  const [cardNumber, setCardNumber] = useState('8600 4912 3301 4821');
  const [expiry, setExpiry] = useState('09/28');
  const [amountInput, setAmountInput] = useState('10000000');
  const [txnFilter, setTxnFilter] = useState<'all' | 'topup' | 'deposit_lock'>('all');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentTransaction | null>(null);

  // 3D interactive card tilt
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0, active: false });

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setCardTilt({
      rx: (0.5 - py) * 16,
      ry: (px - 0.5) * 20,
      active: true,
    });
  };

  const activeMethodObj = PAYMENT_METHODS.find((m) => m.id === method) || PAYMENT_METHODS[0];

  const handleFormatCard = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    const groups = digits.match(/.{1,4}/g) || [];
    setCardNumber(groups.join(' '));
  };

  const handleFormatExpiry = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      setExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setExpiry(digits);
    }
  };

  const parsedAmount = Math.max(0, Number(amountInput.replace(/\D/g, '')) || 0);

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedAmount < 100_000) return;
    const digitsOnly = cardNumber.replace(/\D/g, '');
    const last4 = digitsOnly.slice(-4) || '0000';
    onTopUp(parsedAmount, method, last4);
    setSuccessMsg(`${formatUzs(parsedAmount)} hisobingizga muvaffaqiyatli tushirildi.`);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const filteredTxns = useMemo(() => {
    if (txnFilter === 'all') return transactions;
    return transactions.filter((t) => t.type === txnFilter);
  }, [transactions, txnFilter]);

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="mb-6">
        <p className="text-xs font-medium text-[#F97316]">Tezkor va xavfsiz moliyaviy tizim</p>
        <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
          Qulay To‘lov va Balans Boshqaruvi
        </h2>
      </div>

      {/* Wallet Summary Strip */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#111116] p-5">
          <div className="text-xs text-zinc-400">Foydalanish mumkin bo‘lgan balans</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
            {formatUzs(wallet.availableBalance)}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Yangi stavkalar va to‘lovlar uchun tayyor</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111116] p-5">
          <div className="text-xs text-zinc-400">Band qilingan zalog (Garov)</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#FB923C] tabular-nums">
            {formatUzs(wallet.lockedDeposit)}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Auksion yakunida yutmagan taqdirda qaytariladi</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111116] p-5">
          <div className="text-xs text-zinc-400">Jami aylanma</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-zinc-200 tabular-nums">
            {formatUzs(wallet.availableBalance + wallet.lockedDeposit + wallet.totalSpent)}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Barcha kiritilgan va sarflangan mablag‘lar</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Top-up + 3D Card Form */}
        <div className="rounded-xl border border-white/10 bg-[#111116] p-6 lg:col-span-5">
          <h3 className="font-display text-lg font-semibold text-white">Hisobni to‘ldirish</h3>

          {/* Payment System Selector */}
          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {PAYMENT_METHODS.map((pm) => (
              <button
                key={pm.id}
                type="button"
                onClick={() => setMethod(pm.id)}
                className={`rounded-lg border px-2 py-2 text-center text-xs font-semibold transition-colors whitespace-nowrap ${
                  method === pm.id
                    ? 'border-[#F97316] bg-[#F97316]/15 text-white'
                    : 'border-white/10 bg-[#09090B] text-zinc-400 hover:border-white/25 hover:text-white'
                }`}
              >
                {pm.label}
              </button>
            ))}
          </div>

          {/* Interactive 3D Bank Card */}
          <div className="perspective-1000 my-5">
            <div
              ref={cardRef}
              onMouseMove={handleCardMouseMove}
              onMouseLeave={() => setCardTilt({ rx: 0, ry: 0, active: false })}
              style={{
                transform: cardTilt.active
                  ? `rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg)`
                  : 'rotateX(0deg) rotateY(0deg)',
                transition: cardTilt.active ? 'transform 80ms ease-out' : 'transform 250ms ease-out',
              }}
              className={`preserve-3d relative flex h-44 w-full flex-col justify-between overflow-hidden rounded-xl border border-white/20 bg-gradient-to-br ${activeMethodObj.gradient} p-5 shadow-2xl`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-base font-bold tracking-wider text-white">
                  {activeMethodObj.label.toUpperCase()}
                </span>
                <span className="text-xs font-medium text-white/80">{activeMethodObj.subtitle}</span>
              </div>

              <div>
                <div className="font-mono text-lg font-semibold tracking-widest text-white sm:text-xl">
                  {cardNumber || '8600 •••• •••• 4821'}
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-white/85">
                  <span>AVTORAQAM HAMYON</span>
                  <span className="font-mono">{expiry || '09/28'}</span>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmitPayment} className="space-y-4">
            {(method === 'uzcard' || method === 'humo' || method === 'visa') && (
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs text-zinc-400">Karta raqami</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => handleFormatCard(e.target.value)}
                    placeholder="8600 0000 0000 0000"
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 font-mono text-sm text-white focus:border-[#F97316] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Muddati</label>
                  <input
                    type="text"
                    value={expiry}
                    onChange={(e) => handleFormatExpiry(e.target.value)}
                    placeholder="MM/YY"
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-center font-mono text-sm text-white focus:border-[#F97316] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs text-zinc-400">To‘lov summasi (so‘m)</label>
              <input
                type="text"
                value={parsedAmount ? parsedAmount.toLocaleString('fr-FR').replace(/\u202f/g, ' ') : ''}
                onChange={(e) => setAmountInput(e.target.value.replace(/\D/g, ''))}
                placeholder="10 000 000"
                className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3.5 py-2.5 font-mono text-base font-bold text-white focus:border-[#F97316] focus:outline-none"
              />
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountInput(String(amt))}
                    className="rounded-md border border-white/10 bg-[#09090B] px-2 py-1.5 font-mono text-xs text-zinc-300 hover:border-[#F97316] hover:text-white"
                  >
                    +{(amt / 1_000_000).toFixed(0)} mln
                  </button>
                ))}
              </div>
            </div>

            {successMsg && (
              <div className="flex items-center gap-2 rounded-lg border border-[#F97316]/50 bg-[#F97316]/15 px-3 py-2 text-xs text-[#FDBA74]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={parsedAmount < 100_000}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#EA580C] px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-40"
            >
              <CreditCard className="h-4 w-4" />
              <span>Hisobni to‘ldirish · {formatUzs(parsedAmount)}</span>
            </button>
          </form>
        </div>

        {/* Transaction Ledger */}
        <div className="rounded-xl border border-white/10 bg-[#111116] p-6 lg:col-span-7">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-display text-lg font-semibold text-white">To‘lovlar va Zalog Tarixi</h3>
            <div className="flex items-center gap-1 rounded-lg bg-[#09090B] p-1">
              {(
                [
                  ['all', 'Barchasi'],
                  ['topup', 'Kirimlar'],
                  ['deposit_lock', 'Zaloglar'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTxnFilter(key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    txnFilter === key ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-white/8">
            {filteredTxns.map((txn) => (
              <div key={txn.id} className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#09090B]">
                    {txn.type === 'topup' ? (
                      <ArrowUpRight className="h-4 w-4 text-[#FB923C]" />
                    ) : txn.type === 'deposit_lock' ? (
                      <Lock className="h-4 w-4 text-[#EF4444]" />
                    ) : (
                      <RotateCcw className="h-4 w-4 text-zinc-300" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">{txn.title}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-400">
                      <span className="font-mono">{txn.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {new Date(txn.timestamp).toLocaleString('uz-UZ', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase">{txn.method}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-right">
                    <div
                      className={`font-mono text-sm font-bold tabular-nums ${
                        txn.type === 'topup' ? 'text-[#FB923C]' : 'text-white'
                      }`}
                    >
                      {txn.type === 'topup' ? '+' : '-'}
                      {formatUzs(txn.amount)}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {txn.status === 'completed'
                        ? 'Muvaffaqiyatli'
                        : txn.status === 'locked'
                          ? 'Band qilingan'
                          : 'Qaytarilgan'}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedReceipt(txn)}
                    className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#09090B] px-2.5 py-1.5 text-xs text-zinc-300 hover:border-white/25 hover:text-white whitespace-nowrap"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    <span>Chek</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl border border-white/15 bg-[#111116] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <div className="text-xs text-[#F97316]">Elektron to‘lov kvitansiyasi</div>
                <h4 className="font-display text-lg font-bold text-white">{selectedReceipt.id}</h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="my-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">Amaliyot:</span>
                <span className="text-right font-medium text-white">{selectedReceipt.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">To‘lov usuli:</span>
                <span className="font-mono uppercase text-white">{selectedReceipt.method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Sana va vaqt:</span>
                <span className="font-mono text-zinc-200">
                  {new Date(selectedReceipt.timestamp).toLocaleString('uz-UZ')}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3">
                <span className="text-zinc-400">Summa:</span>
                <span className="font-mono text-lg font-bold text-[#FB923C] tabular-nums">
                  {formatUzs(selectedReceipt.amount)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedReceipt(null)}
              className="w-full rounded-lg bg-[#DC2626] py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C]"
            >
              Yopish
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
