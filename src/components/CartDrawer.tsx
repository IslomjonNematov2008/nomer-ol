import React, { useState } from 'react';
import { X, Minus, Plus, Trash2, CheckCircle2, ShoppingBag } from 'lucide-react';
import { CartEntry, OrderReceipt } from '../types/perfume';
import { formatUzs } from '../data/perfumes';

interface CartDrawerProps {
  open: boolean;
  items: CartEntry[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

const FREE_DELIVERY_THRESHOLD = 2_500_000;

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'naqd' | 'payme' | 'click'>('payme');
  const [formError, setFormError] = useState('');
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.priceUzs * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : 45_000;
  const grandTotal = subtotal + deliveryFee;

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      setFormError('Iltimos, ism, telefon raqam va yetkazib berish manzilini kiriting.');
      return;
    }
    setFormError('');
    const orderNum = `ZR-${Math.floor(10000 + Math.random() * 89999)}`;
    setReceipt({
      orderNumber: orderNum,
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      paymentMethod,
      totalUzs: grandTotal,
      itemsCount: totalCount,
      createdAt: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
    });
    onClearCart();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70">
      <div className="flex h-full w-full max-w-md flex-col border-l border-white/12 bg-[#111015] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#D4A857]" />
            <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
              Xarid Savati ({totalCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setReceipt(null);
              onClose();
            }}
            aria-label="Savatni yopish"
            className="rounded-lg border border-white/12 bg-[#191720] p-1.5 text-[#A39E93] hover:text-[#F5F2EB]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {receipt ? (
            <div className="rounded-xl border border-[#D4A857]/40 bg-[#17151C] p-5">
              <div className="flex items-center gap-2 text-[#D4A857]">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-sm font-semibold">Buyurtma tasdiqlandi</span>
              </div>
              <div className="mt-3 font-mono text-lg font-bold text-[#F5F2EB] tabular-nums">
                #{receipt.orderNumber}
              </div>
              <p className="mt-1 text-xs text-[#C8C2B6]">
                Hurmatli {receipt.customerName}, {receipt.itemsCount} ta atiringiz qadoqlashga yuborildi. Kuryer {receipt.phone} raqamiga bog‘lanadi.
              </p>

              <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-xs text-[#A39E93]">
                <div className="flex justify-between">
                  <span>Manzil:</span>
                  <span className="text-right text-[#F5F2EB]">{receipt.address}</span>
                </div>
                <div className="flex justify-between">
                  <span>To‘lov usuli:</span>
                  <span className="uppercase text-[#F5F2EB]">{receipt.paymentMethod}</span>
                </div>
                <div className="flex justify-between font-mono text-sm font-semibold text-[#D4A857] tabular-nums">
                  <span>Jami to‘lov:</span>
                  <span>{formatUzs(receipt.totalUzs)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  onClose();
                }}
                className="mt-5 w-full rounded-lg bg-[#D4A857] py-2.5 text-xs font-semibold text-[#0B0A0D]"
              >
                Kolleksiyaga qaytish
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-[#3B3645]" />
              <p className="mt-3 font-display text-xl text-[#F5F2EB]">Savatingiz bo‘sh</p>
              <p className="mt-1 text-xs text-[#8E897E]">
                Kolleksiyadan o‘zingizga yoqqan atirni tanlab savatga qo‘shing.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Free shipping note */}
              <div className="rounded-lg border border-white/10 bg-[#17151C] px-3.5 py-2.5 text-xs text-[#C8C2B6]">
                {subtotal >= FREE_DELIVERY_THRESHOLD ? (
                  <span className="text-[#D4A857]">
                    Bepul ekspress yetkazib berish faollashtirildi.
                  </span>
                ) : (
                  <span>
                    Bepul yetkazish uchun yana{' '}
                    <strong className="font-mono text-[#F5F2EB] tabular-nums">
                      {formatUzs(FREE_DELIVERY_THRESHOLD - subtotal)}
                    </strong>{' '}
                    qoldi.
                  </span>
                )}
              </div>

              {/* Cart Items */}
              <div className="divide-y divide-white/10">
                {items.map((item) => (
                  <div key={item.key} className="flex items-start gap-3.5 py-4">
                    <div
                      className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#1A1820]"
                      style={{ borderColor: `${item.accentHex}44` }}
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="font-display text-lg font-bold text-[#D4A857]">
                          {item.name.slice(0, 1)}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-[#F5F2EB]">
                            {item.name}
                          </h3>
                          <div className="text-[11px] text-[#A39E93]">
                            <span className="font-mono tabular-nums">{item.ml} ml</span>
                            {item.engraving && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span className="text-[#D4A857]">«{item.engraving}»</span>
                              </>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          aria-label={`${item.name} o‘chirish`}
                          className="text-[#78736A] hover:text-[#E56B6F]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-md border border-white/12 bg-[#0B0A0D]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label="Kamaytirish"
                            className="px-2 py-1 text-[#A39E93] hover:text-white"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-2.5 font-mono text-xs text-[#F5F2EB] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            aria-label="Oshirish"
                            className="px-2 py-1 text-[#A39E93] hover:text-white"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="font-mono text-xs font-semibold text-[#F5F2EB] tabular-nums">
                          {formatUzs(item.priceUzs * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Checkout Form */}
              <form id="checkout-form" onSubmit={handleCheckout} className="space-y-3 border-t border-white/10 pt-4">
                <h3 className="text-xs font-semibold tracking-wide text-[#D4A857] uppercase">
                  Rasmiylashtirish
                </h3>

                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ism va familiyangiz"
                  className="w-full rounded-lg border border-white/15 bg-[#0B0A0D] px-3 py-2 text-xs text-[#F5F2EB] placeholder-[#6B665D] focus:border-[#D4A857] focus:outline-none"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="w-full rounded-lg border border-white/15 bg-[#0B0A0D] px-3 py-2 text-xs text-[#F5F2EB] placeholder-[#6B665D] focus:border-[#D4A857] focus:outline-none"
                />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Shahar, tuman va ko‘cha manzili"
                  className="w-full rounded-lg border border-white/15 bg-[#0B0A0D] px-3 py-2 text-xs text-[#F5F2EB] placeholder-[#6B665D] focus:border-[#D4A857] focus:outline-none"
                />

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['payme', 'Payme'],
                      ['click', 'Click'],
                      ['naqd', 'Naqd'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPaymentMethod(val)}
                      className={`rounded-lg border py-2 text-xs font-medium transition-colors ${
                        paymentMethod === val
                          ? 'border-[#D4A857] bg-[#D4A857]/15 text-[#F5F2EB]'
                          : 'border-white/12 bg-[#0B0A0D] text-[#A39E93]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {formError && <p className="text-xs text-[#E56B6F]">{formError}</p>}
              </form>
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && !receipt && (
          <div className="border-t border-white/10 bg-[#0E0D12] px-6 py-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#A39E93]">
                <span>Mahsulotlar:</span>
                <span className="font-mono tabular-nums">{formatUzs(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#A39E93]">
                <span>Yetkazib berish:</span>
                <span className="font-mono tabular-nums">
                  {deliveryFee === 0 ? 'Bepul' : formatUzs(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 text-sm font-semibold text-[#F5F2EB]">
                <span>Jami:</span>
                <span className="font-mono text-[#D4A857] tabular-nums">{formatUzs(grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              form="checkout-form"
              className="mt-4 w-full rounded-lg bg-[#D4A857] py-3 text-xs font-semibold text-[#0B0A0D] transition-opacity hover:opacity-90"
            >
              Buyurtmani tasdiqlash
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
