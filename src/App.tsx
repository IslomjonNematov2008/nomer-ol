import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Bell, Gavel, ArrowRight, RotateCcw } from 'lucide-react';
import {
  AppSection,
  FrameFinish,
  MonitoringAlert,
  PaymentMethod,
  PaymentTransaction,
  PlateCategory,
  PlateLot,
  WalletState,
} from './types/auction';
import {
  UZ_REGIONS,
  createInitialLots,
  createInitialTransactions,
  formatCountdown,
  formatPlateCode,
  formatUzs,
} from './data/plates';
import { Plate3DCanvas } from './components/Plate3DCanvas';
import { PlateVisual3DCard } from './components/PlateVisual3DCard';
import { PlateConstructor } from './components/PlateConstructor';
import { MonitoringDashboard } from './components/MonitoringDashboard';
import { PaymentCenter } from './components/PaymentCenter';
import { BidModal } from './components/BidModal';

const STORAGE_KEY = 'avtoraqam_auction_v1';

interface PersistedState {
  lots: PlateLot[];
  wallet: WalletState;
  transactions: PaymentTransaction[];
  alerts: MonitoringAlert[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (Array.isArray(parsed.lots) && parsed.lots.length > 0 && parsed.wallet) {
        return parsed;
      }
    }
  } catch {
    // Fallback to fresh seed data
  }
  const now = Date.now();
  return {
    lots: createInitialLots(now),
    wallet: {
      availableBalance: 76_700_000,
      lockedDeposit: 23_300_000,
      totalSpent: 0,
    },
    transactions: createInitialTransactions(now),
    alerts: [
      {
        id: 'alert-init-1',
        lotId: 'lot-01-001-aa',
        plateDisplay: '01 A 001 AA',
        type: 'outbid',
        message: 'Raqib ishtirokchi stavkani 186 000 000 so‘mga oshirdi.',
        timestamp: now - 4 * 60 * 1000,
        read: false,
      },
      {
        id: 'alert-init-2',
        lotId: 'lot-01-777-zz',
        plateDisplay: '01 Z 777 ZZ',
        type: 'leading',
        message: 'Sizning 142 500 000 so‘mlik stavkangiz hozircha yetakchi.',
        timestamp: now - 15 * 60 * 1000,
        read: true,
      },
    ],
  };
}

export default function App() {
  const [initialState] = useState<PersistedState>(() => loadInitialState());
  const [lots, setLots] = useState<PlateLot[]>(initialState.lots);
  const [wallet, setWallet] = useState<WalletState>(initialState.wallet);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>(initialState.transactions);
  const [alerts, setAlerts] = useState<MonitoringAlert[]>(initialState.alerts);

  const [section, setSection] = useState<AppSection>('auction');
  const [selectedLotId, setSelectedLotId] = useState<string>(initialState.lots[0]?.id || '');
  const [frameFinish, setFrameFinish] = useState<FrameFinish>('carbon');
  const [bidModalLot, setBidModalLot] = useState<PlateLot | null>(null);

  // Catalog Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState<PlateCategory>('all');
  const [sortBy, setSortBy] = useState<'ending' | 'price_asc' | 'price_desc' | 'bids'>('ending');

  // Real-time clock & live market simulation
  const [now, setNow] = useState(() => Date.now());
  const [liveSimulation, setLiveSimulation] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = { lots, wallet, transactions, alerts };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [lots, wallet, transactions, alerts]);

  // Live competing auction simulation (updates one active lot every ~18s)
  useEffect(() => {
    if (!liveSimulation) return;
    const simTimer = window.setInterval(() => {
      setLots((prevLots) => {
        const currentNow = Date.now();
        const activePool = prevLots.filter((l) => l.endsAt > currentNow + 30_000);
        if (activePool.length === 0) return prevLots;

        const target = activePool[Math.floor(Math.random() * activePool.length)];
        // Avoid spamming if already updated very recently
        const newBid = target.currentBid + target.minStep;
        const bidderCode = `ID #${Math.floor(1200 + Math.random() * 8700)}`;
        const timeStr = new Date(currentNow).toLocaleTimeString('uz-UZ', {
          hour: '2-digit',
          minute: '2-digit',
        });

        const wasLeading = target.userBidStatus === 'leading';
        if (wasLeading || target.isWatched) {
          const plateStr = formatPlateCode(target);
          setAlerts((prevAlerts) => [
            {
              id: `alert-${currentNow}-${Math.random().toString(36).slice(2, 6)}`,
              lotId: target.id,
              plateDisplay: plateStr,
              type: wasLeading ? 'outbid' : 'ending_soon',
              message: wasLeading
                ? `Raqib (${bidderCode}) stavkangizdan o‘zib ketdi: ${formatUzs(newBid)}.`
                : `Kuzatuvdagi raqam bo‘yicha yangi taklif: ${formatUzs(newBid)}.`,
              timestamp: currentNow,
              read: false,
            },
            ...prevAlerts.slice(0, 24),
          ]);
        }

        return prevLots.map((l) => {
          if (l.id !== target.id) return l;
          return {
            ...l,
            currentBid: newBid,
            bidsCount: l.bidsCount + 1,
            userBidStatus: l.userBidStatus === 'leading' ? 'outbid' : l.userBidStatus,
            bidHistory: [
              ...l.bidHistory.slice(-11),
              { time: timeStr, amount: newBid, bidder: bidderCode },
            ],
          };
        });
      });
    }, 18000);

    return () => window.clearInterval(simTimer);
  }, [liveSimulation]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const selectedLot = useMemo(
    () => lots.find((l) => l.id === selectedLotId) || lots[0],
    [lots, selectedLotId]
  );

  const filteredLots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/\s+/g, '');
    const list = lots.filter((l) => {
      if (regionFilter !== 'all' && l.regionCode !== regionFilter) return false;
      if (categoryFilter === 'ending') {
        if (l.endsAt - now > 45 * 60 * 1000) return false;
      } else if (categoryFilter !== 'all' && l.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const plateRaw = `${l.regionCode}${l.leftLetters}${l.digits}${l.rightLetters}`.toLowerCase();
        const lotRaw = l.lotNumber.toLowerCase();
        const regionRaw = l.regionName.toLowerCase();
        if (!plateRaw.includes(q) && !lotRaw.includes(q) && !regionRaw.includes(q)) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'ending') return a.endsAt - b.endsAt;
      if (sortBy === 'price_asc') return a.currentBid - b.currentBid;
      if (sortBy === 'price_desc') return b.currentBid - a.currentBid;
      return b.bidsCount - a.bidsCount;
    });
  }, [lots, searchQuery, regionFilter, categoryFilter, sortBy, now]);

  const handleInspect3D = (lot: PlateLot) => {
    setSelectedLotId(lot.id);
    if (section !== 'auction') {
      setSection('auction');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleWatch = (lotId: string) => {
    setLots((prev) =>
      prev.map((l) => (l.id === lotId ? { ...l, isWatched: !l.isWatched } : l))
    );
  };

  const handleConfirmBid = (lotId: string, newBidAmount: number) => {
    const target = lots.find((l) => l.id === lotId);
    if (!target) return;

    const needsLock = target.userBidStatus === 'none';
    const depositNeeded = needsLock ? target.depositAmount : 0;

    if (wallet.availableBalance < depositNeeded) {
      showToast('Zalog uchun balans yetarli emas.');
      return;
    }

    const currentNow = Date.now();
    const timeStr = new Date(currentNow).toLocaleTimeString('uz-UZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (needsLock) {
      setWallet((w) => ({
        ...w,
        availableBalance: w.availableBalance - depositNeeded,
        lockedDeposit: w.lockedDeposit + depositNeeded,
      }));
      setTransactions((txns) => [
        {
          id: `TXN-${Math.floor(10000 + Math.random() * 89999)}`,
          type: 'deposit_lock',
          title: `Zalog band qilindi · ${formatPlateCode(target)}`,
          amount: depositNeeded,
          method: 'uzcard',
          status: 'locked',
          timestamp: currentNow,
          lotNumber: target.lotNumber,
        },
        ...txns,
      ]);
    }

    setLots((prev) =>
      prev.map((l) => {
        if (l.id !== lotId) return l;
        return {
          ...l,
          currentBid: newBidAmount,
          bidsCount: l.bidsCount + 1,
          isWatched: true,
          userBidStatus: 'leading',
          userLastBid: newBidAmount,
          bidHistory: [
            ...l.bidHistory.slice(-11),
            { time: timeStr, amount: newBidAmount, bidder: 'Siz', isUser: true },
          ],
        };
      })
    );

    setAlerts((prev) => [
      {
        id: `alert-bid-${currentNow}`,
        lotId,
        plateDisplay: formatPlateCode(target),
        type: 'leading',
        message: `${formatUzs(newBidAmount)} miqdorida stavkangiz qabul qilindi.`,
        timestamp: currentNow,
        read: false,
      },
      ...prev.slice(0, 24),
    ]);

    showToast(`${formatPlateCode(target)} uchun stavka qabul qilindi`);
  };

  const handleTopUp = (amount: number, method: PaymentMethod, cardLast4: string) => {
    const currentNow = Date.now();
    setWallet((w) => ({
      ...w,
      availableBalance: w.availableBalance + amount,
    }));
    setTransactions((prev) => [
      {
        id: `TXN-${Math.floor(10000 + Math.random() * 89999)}`,
        type: 'topup',
        title: `Hisobni to‘ldirish · ${method.toUpperCase()}`,
        amount,
        method,
        status: 'completed',
        timestamp: currentNow,
        cardLast4,
      },
      ...prev,
    ]);
    setAlerts((prev) => [
      {
        id: `alert-pay-${currentNow}`,
        lotId: selectedLot?.id || '',
        plateDisplay: 'BALANS',
        type: 'payment',
        message: `Hisobingiz ${formatUzs(amount)} ga to‘ldirildi.`,
        timestamp: currentNow,
        read: false,
      },
      ...prev.slice(0, 24),
    ]);
  };

  const handleCreateCustomLot = (newLot: PlateLot) => {
    setLots((prev) => [newLot, ...prev]);
    setSelectedLotId(newLot.id);
    setSection('auction');
    showToast(`${formatPlateCode(newLot)} auksion katalogiga qo‘shildi`);
  };

  const handleResetDemo = () => {
    const freshNow = Date.now();
    const freshLots = createInitialLots(freshNow);
    setLots(freshLots);
    setSelectedLotId(freshLots[0].id);
    setWallet({
      availableBalance: 76_700_000,
      lockedDeposit: 23_300_000,
      totalSpent: 0,
    });
    setTransactions(createInitialTransactions(freshNow));
    setAlerts([]);
    localStorage.removeItem(STORAGE_KEY);
    showToast('Ma’lumotlar boshlang‘ich holatga qaytarildi');
  };

  const unreadAlertsCount = alerts.filter((a) => !a.read).length;
  const leadingLotsCount = lots.filter((l) => l.userBidStatus === 'leading').length;

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F8FAFC] flex flex-col">
      {/* Strict 3-Zone Single-Row Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/95">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setSection('auction')}
            className="font-display text-xl font-bold tracking-wider text-white whitespace-nowrap shrink-0"
          >
            AVTORAQAM
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {(
              [
                ['auction', 'Auksion'],
                ['constructor', '3D Konstruktor'],
                ['monitoring', unreadAlertsCount > 0 ? `Monitoring (${unreadAlertsCount})` : 'Monitoring'],
                ['payments', 'To‘lovlar'],
              ] as [AppSection, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSection(key)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  section === key
                    ? 'text-white after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-gradient-to-r after:from-[#DC2626] after:to-[#F97316]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setSection('payments')}
              className="rounded-lg bg-gradient-to-r from-[#DC2626] to-[#EA580C] px-4 py-2 font-mono text-xs font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0 tabular-nums"
            >
              {formatUzs(wallet.availableBalance)}
            </button>
          </div>
        </div>

        {/* Mobile Compact Nav Row */}
        <div className="flex md:hidden items-center justify-around border-t border-white/8 px-2 py-2 text-xs font-medium">
          {(
            [
              ['auction', 'Auksion'],
              ['constructor', '3D Yasash'],
              ['monitoring', 'Monitoring'],
              ['payments', 'To‘lovlar'],
            ] as [AppSection, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={`rounded-md px-2.5 py-1 whitespace-nowrap ${
                section === key ? 'bg-[#DC2626] text-white' : 'text-zinc-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed right-4 bottom-5 z-50 rounded-lg border border-[#F97316]/50 bg-[#141418] px-4 py-3 text-xs font-medium text-white shadow-2xl">
          {toastMessage}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {section === 'auction' && (
          <>
            {/* Hero 2-Column 3D Showroom Split */}
            <section className="relative overflow-hidden border-b border-white/10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-32 right-0 h-[420px] w-[520px] rounded-full opacity-20 blur-3xl"
                style={{ background: 'radial-gradient(circle, #DC2626 0%, #F97316 45%, transparent 70%)' }}
              />

              <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:py-10">
                <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
                  {/* Left Editorial & Featured Lot Controls */}
                  <div className="flex flex-col justify-between lg:col-span-5">
                    <div>
                      <p className="text-xs font-medium text-[#F97316]">
                        O‘zbekiston avtoraqamlar elektron savdosi
                      </p>
                      <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-white text-balance sm:text-4xl lg:text-[42px]">
                        Eksklyuziv avtoraqamlar elektron auksioni
                      </h1>
                      <p className="mt-3 max-w-lg text-sm leading-relaxed text-zinc-400">
                        Tanlangan raqamni 3D sahnada har tomondan ko‘ring, Uzcard, Humo yoki Payme orqali tezkor zalog qo‘ying va stavkalarni real vaqtda kuzating.
                      </p>
                    </div>

                    {selectedLot && (
                      <div className="mt-6 rounded-xl border border-white/10 bg-[#111116] p-5">
                        <div className="flex items-center justify-between text-xs text-zinc-400">
                          <span>
                            {selectedLot.lotNumber} · {selectedLot.regionName}
                          </span>
                          <span className="font-mono text-[#FB923C] tabular-nums">
                            {formatCountdown(Math.max(0, selectedLot.endsAt - now))}
                          </span>
                        </div>

                        <div className="mt-2 flex items-baseline justify-between gap-4">
                          <div className="font-display text-2xl font-bold tracking-wide text-white">
                            {formatPlateCode(selectedLot)}
                          </div>
                          <div className="text-right">
                            <div className="font-mono text-lg font-bold text-[#EF4444] tabular-nums">
                              {formatUzs(selectedLot.currentBid)}
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setBidModalLot(selectedLot)}
                            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap"
                          >
                            <Gavel className="h-4 w-4" />
                            <span>Stavka qo‘yish</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSection('constructor')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#18181F] px-4 py-2.5 text-sm font-medium text-zinc-200 hover:border-white/30 hover:text-white whitespace-nowrap"
                          >
                            <span>Raqam yasash</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Interactive Three.js 3D Stage */}
                  <div className="lg:col-span-7">
                    {selectedLot && (
                      <Plate3DCanvas
                        regionCode={selectedLot.regionCode}
                        leftLetters={selectedLot.leftLetters}
                        digits={selectedLot.digits}
                        rightLetters={selectedLot.rightLetters}
                        plateType={selectedLot.plateType}
                        lotNumber={selectedLot.lotNumber}
                        priceLabel={`Joriy narx: ${formatUzs(selectedLot.currentBid)}`}
                        finish={frameFinish}
                        onFinishChange={setFrameFinish}
                      />
                    )}
                  </div>
                </div>

                {/* Full-Width 4-Column KPI Strip Below Hero */}
                <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/10 pt-6 lg:grid-cols-4">
                  <div>
                    <div className="text-xs text-zinc-400">Faol auksion lotlari</div>
                    <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                      {lots.length} ta
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Jami stavkalar soni</div>
                    <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                      {lots.reduce((sum, l) => sum + l.bidsCount, 0)} ta
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Yetakchi lotlaringiz</div>
                    <div className="mt-1 font-mono text-2xl font-bold text-[#FB923C] tabular-nums">
                      {leadingLotsCount} ta
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Band qilingan zalog</div>
                    <div className="mt-1 font-mono text-2xl font-bold text-[#EF4444] tabular-nums">
                      {formatUzs(wallet.lockedDeposit)}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Auction Catalog & Filters */}
            <section className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
              <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Faol Auksion Lotlari</h2>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Karta ustiga olib borsangiz 3D effekt ishlaydi · To‘liq aylanish uchun «3D» tugmasini bosing
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Search Input */}
                  <div className="relative flex-1 sm:w-56 sm:flex-initial">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Qidirish (777, VIP, 01)..."
                      className="w-full rounded-lg border border-white/15 bg-[#111116] py-2 pr-3 pl-9 text-xs text-white placeholder-zinc-500 focus:border-[#F97316] focus:outline-none"
                    />
                  </div>

                  {/* Region Select */}
                  <select
                    value={regionFilter}
                    onChange={(e) => setRegionFilter(e.target.value)}
                    className="rounded-lg border border-white/15 bg-[#111116] px-3 py-2 text-xs text-white focus:border-[#F97316] focus:outline-none"
                  >
                    <option value="all">Barcha hududlar</option>
                    {UZ_REGIONS.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.code} · {r.name}
                      </option>
                    ))}
                  </select>

                  {/* Sort Select */}
                  <div className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111116] px-2.5 py-1.5">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      className="bg-transparent text-xs text-white focus:outline-none"
                    >
                      <option value="ending" className="bg-[#111116]">Tez tugaydigan</option>
                      <option value="price_asc" className="bg-[#111116]">Arzonidan</option>
                      <option value="price_desc" className="bg-[#111116]">Qimmatidan</option>
                      <option value="bids" className="bg-[#111116]">Ko‘p stavkali</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Category Filter Tabs */}
              <div className="mb-6 flex flex-wrap items-center gap-1.5 rounded-lg bg-[#111116] p-1 w-fit border border-white/10">
                {(
                  [
                    ['all', 'Barchasi'],
                    ['vip', 'VIP / Oltin'],
                    ['triple', 'Bir xil raqamlar'],
                    ['mirror', "Ko'zguli"],
                    ['ending', 'Tez tugaydigan'],
                  ] as [PlateCategory, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategoryFilter(key)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      categoryFilter === key
                        ? 'bg-[#DC2626] text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* 3-Column Lot Cards Grid */}
              {filteredLots.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#111116] py-14 text-center">
                  <p className="text-sm text-zinc-400">
                    Qidiruv shartlariga mos avtoraqam topilmadi.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setRegionFilter('all');
                      setCategoryFilter('all');
                    }}
                    className="mt-3 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                  >
                    Filtrlarni tozalash
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredLots.map((lot) => (
                    <PlateVisual3DCard
                      key={lot.id}
                      lot={lot}
                      now={now}
                      isSelectedInStage={selectedLot?.id === lot.id}
                      onInspect3D={handleInspect3D}
                      onBid={(targetLot) => setBidModalLot(targetLot)}
                      onToggleWatch={handleToggleWatch}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {section === 'constructor' && (
          <PlateConstructor
            existingLots={lots}
            finish={frameFinish}
            onFinishChange={setFrameFinish}
            onCreateCustomLot={handleCreateCustomLot}
            onSelectExistingLot={handleInspect3D}
          />
        )}

        {section === 'monitoring' && (
          <MonitoringDashboard
            lots={lots}
            alerts={alerts}
            wallet={wallet}
            now={now}
            liveSimulation={liveSimulation}
            onToggleSimulation={() => setLiveSimulation((v) => !v)}
            onMarkAllAlertsRead={() =>
              setAlerts((prev) => prev.map((a) => ({ ...a, read: true })))
            }
            onQuickRebid={(lot) => setBidModalLot(lot)}
            onInspect3D={handleInspect3D}
            onToggleWatch={handleToggleWatch}
          />
        )}

        {section === 'payments' && (
          <PaymentCenter
            wallet={wallet}
            transactions={transactions}
            onTopUp={handleTopUp}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/10 bg-[#09090B]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
          <div>AVTORAQAM · Elektron Avtoraqamlar Auksioni, To‘lov va Monitoring Tizimi</div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSection('monitoring')}
              className="inline-flex items-center gap-1 hover:text-zinc-300"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Monitoring</span>
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1 hover:text-zinc-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Demo ma’lumotlarni yangilash</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Bid Confirmation Modal */}
      <BidModal
        lot={bidModalLot}
        wallet={wallet}
        onClose={() => setBidModalLot(null)}
        onConfirmBid={handleConfirmBid}
        onOpenPayments={() => setSection('payments')}
      />
    </div>
  );
}
