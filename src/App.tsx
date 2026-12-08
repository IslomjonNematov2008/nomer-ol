import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ShoppingBag,
  Sparkles,
  ArrowRight,
  SlidersHorizontal,
  Droplets,
} from 'lucide-react';
import {
  CartEntry,
  FragranceFamily,
  MetalFinish,
  PerfumeItem,
  SeasonMood,
} from './types/perfume';
import { ATELIER_BANNER_IMAGE, PERFUMES, formatUzs } from './data/perfumes';
import { Perfume3DStage } from './components/Perfume3DStage';
import { Olfactory3DScene, PyramidTier } from './components/Olfactory3DScene';
import { Perfume3DCard } from './components/Perfume3DCard';
import { PerfumeDetailModal } from './components/PerfumeDetailModal';
import { CartDrawer } from './components/CartDrawer';

const CART_STORAGE_KEY = 'zarrin_parfum_cart_v1';

function loadCart(): CartEntry[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to empty cart
  }
  return [];
}

export default function App() {
  const [activePerfumeId, setActivePerfumeId] = useState<string>(PERFUMES[0].id);
  const [finish, setFinish] = useState<MetalFinish>(PERFUMES[0].defaultFinish);
  const [sprayTrigger, setSprayTrigger] = useState(0);

  // Catalog Filters
  const [familyFilter, setFamilyFilter] = useState<FragranceFamily>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');

  // 3D Pyramid & Scent Finder
  const [activeTier, setActiveTier] = useState<PyramidTier>('heart');
  const [selectedMood, setSelectedMood] = useState<SeasonMood>('evening');

  // Detail Modal & Cart Drawer
  const [detailPerfume, setDetailPerfume] = useState<PerfumeItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartEntry[]>(() => loadCart());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const activePerfume = useMemo(
    () => PERFUMES.find((p) => p.id === activePerfumeId) || PERFUMES[0],
    [activePerfumeId]
  );

  const filteredPerfumes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = PERFUMES.filter((p) => {
      if (familyFilter !== 'all' && p.family !== familyFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.subtitle} ${p.familyLabel} ${p.pyramid.top.join(' ')} ${p.pyramid.heart.join(' ')} ${p.pyramid.base.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.volumeOptions[0].priceUzs - b.volumeOptions[0].priceUzs);
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => b.volumeOptions[0].priceUzs - a.volumeOptions[0].priceUzs);
    }
    return list;
  }, [familyFilter, searchQuery, sortBy]);

  const moodRecommendations = useMemo(
    () => PERFUMES.filter((p) => p.moods.includes(selectedMood)),
    [selectedMood]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSelectStagePerfume = (perfume: PerfumeItem, shouldScroll = false) => {
    setActivePerfumeId(perfume.id);
    setFinish(perfume.defaultFinish);
    if (shouldScroll) {
      document.getElementById('studio-3d')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAddToCart = (
    perfume: PerfumeItem,
    ml = perfume.volumeOptions[1]?.ml ?? 100,
    priceUzs = perfume.volumeOptions[1]?.priceUzs ?? perfume.volumeOptions[0].priceUzs,
    engraving = ''
  ) => {
    const key = `${perfume.id}-${ml}-${engraving || 'plain'}`;
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key,
          perfumeId: perfume.id,
          name: perfume.name,
          ml,
          priceUzs,
          quantity: 1,
          engraving: engraving || undefined,
          accentHex: perfume.accentHex,
          imageUrl: perfume.imageUrl,
        },
      ];
    });
    showToast(`${perfume.name} (${ml} ml) savatga qo‘shildi`);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#0B0A0D] text-[#F5F2EB] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0A0D]/95">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#studio-3d"
            className="font-display text-2xl font-bold tracking-[0.18em] text-[#F5F2EB] whitespace-nowrap shrink-0"
          >
            ZARRIN
          </a>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A39E93]">
            <a
              href="#studio-3d"
              className="py-1 transition-colors hover:text-[#F5F2EB] whitespace-nowrap shrink-0"
            >
              3D Studiya
            </a>
            <a
              href="#kolleksiya"
              className="py-1 transition-colors hover:text-[#F5F2EB] whitespace-nowrap shrink-0"
            >
              Kolleksiya
            </a>
            <a
              href="#piramida"
              className="py-1 transition-colors hover:text-[#F5F2EB] whitespace-nowrap shrink-0"
            >
              Piramida
            </a>
            <a
              href="#atelye"
              className="py-1 transition-colors hover:text-[#F5F2EB] whitespace-nowrap shrink-0"
            >
              Atelye
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0D] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 tabular-nums"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Savat ({totalCartItems})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed right-4 bottom-5 z-50 rounded-lg border border-[#D4A857]/50 bg-[#141318] px-4 py-3 text-xs font-medium text-[#F5F2EB] shadow-2xl">
          {toastMessage}
        </div>
      )}

      <main className="flex-1">
        {/* 1. Hero 2-Column Interactive 3D Flacon Stage */}
        <section id="studio-3d" className="relative overflow-hidden border-b border-white/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-36 right-0 h-[440px] w-[520px] rounded-full opacity-15 blur-3xl"
            style={{
              background: `radial-gradient(circle, ${activePerfume.accentHex} 0%, transparent 70%)`,
            }}
          />

          <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:py-12">
            <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
              {/* Left Editorial & Active Fragrance Controls */}
              <div className="flex flex-col justify-between lg:col-span-5">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#D4A857]">
                    {activePerfume.origin}
                  </p>
                  <h1 className="mt-2 font-display text-4xl font-bold leading-[1.08] text-[#F5F2EB] text-balance sm:text-5xl">
                    Nafis parfyumeriya san’atining 3D olami
                  </h1>
                  <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#B5AFA4]">
                    Har bir flakonni 360° burchakdan aylantirib ko‘ring, qopqoqni ochib 3D sepilish animatsiyasini sinang va o‘z iforingizni kashf eting.
                  </p>

                  {/* Fragrance Quick Selector */}
                  <div className="mt-6">
                    <div className="text-[11px] font-medium text-[#8E897E]">
                      3D sahna uchun atirni tanlang
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {PERFUMES.map((item) => {
                        const active = item.id === activePerfume.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectStagePerfume(item, false)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                              active
                                ? 'border-[#D4A857] bg-[#D4A857]/15 text-[#F5F2EB]'
                                : 'border-white/12 bg-[#141318] text-[#A39E93] hover:border-white/25 hover:text-[#F5F2EB]'
                            }`}
                          >
                            {item.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Selected Perfume Summary Card */}
                <div className="mt-6 rounded-xl border border-white/10 bg-[#131217] p-5">
                  <div className="flex items-center justify-between text-xs text-[#A39E93]">
                    <span>
                      {activePerfume.familyLabel} · {activePerfume.longevityHours}
                    </span>
                    <span className="font-mono text-[#D4A857] tabular-nums">
                      {activePerfume.concentrationPercent}% Essence
                    </span>
                  </div>

                  <div className="mt-2 flex items-baseline justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#F5F2EB]">
                        {activePerfume.name}
                      </h2>
                      <p className="text-xs text-[#C8C2B6]">{activePerfume.subtitle}</p>
                    </div>
                    <div className="font-mono text-lg font-bold text-[#D4A857] tabular-nums whitespace-nowrap">
                      {formatUzs(activePerfume.volumeOptions[1]?.priceUzs ?? activePerfume.volumeOptions[0].priceUzs)}
                    </div>
                  </div>

                  <div className="mt-3 text-xs leading-relaxed text-[#9C968B]">
                    {activePerfume.pyramid.top[0]} · {activePerfume.pyramid.heart[0]} ·{' '}
                    {activePerfume.pyramid.base[0]}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSprayTrigger((c) => c + 1)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#D4A857] px-4 py-2.5 text-xs font-semibold text-[#0B0A0D] transition-opacity hover:opacity-90 whitespace-nowrap"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Sepib ko‘rish (3D)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddToCart(activePerfume)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#1B1921] px-4 py-2.5 text-xs font-medium text-[#F5F2EB] transition-colors hover:border-[#D4A857]/60 whitespace-nowrap"
                    >
                      <ShoppingBag className="h-4 w-4 text-[#D4A857]" />
                      <span>Savatga qo‘shish</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Interactive Three.js 3D Stage */}
              <div className="lg:col-span-7">
                <Perfume3DStage
                  perfume={activePerfume}
                  finish={finish}
                  onFinishChange={setFinish}
                  sprayTrigger={sprayTrigger}
                />
              </div>
            </div>

            {/* Full-Width 4-Column Craftsmanship Strip Below Hero */}
            <div className="mt-10 grid grid-cols-2 gap-6 border-t border-white/10 pt-6 lg:grid-cols-4">
              <div>
                <div className="text-xs text-[#8E897E]">Essensiya manbasi</div>
                <div className="mt-1 font-display text-xl font-semibold text-[#F5F2EB]">
                  Grasse, Fransiya
                </div>
              </div>
              <div>
                <div className="text-xs text-[#8E897E]">Ekstrakt konsentratsiyasi</div>
                <div className="mt-1 font-mono text-xl font-semibold text-[#D4A857] tabular-nums">
                  24% – 36%
                </div>
              </div>
              <div>
                <div className="text-xs text-[#8E897E]">Maseratsiya muddati</div>
                <div className="mt-1 font-mono text-xl font-semibold text-[#F5F2EB] tabular-nums">
                  90 kun
                </div>
              </div>
              <div>
                <div className="text-xs text-[#8E897E]">Shaxsiy gravirovka</div>
                <div className="mt-1 font-display text-xl font-semibold text-[#F5F2EB]">
                  Har bir flakonda bepul
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Featured Collection Grid with 3D Perspective Cards */}
        <section id="kolleksiya" className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:py-16">
          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-medium text-[#D4A857]">Imzo kolleksiyasi</p>
              <h2 className="mt-1 font-display text-3xl font-bold text-[#F5F2EB] sm:text-4xl">
                Eksklyuziv Atirlar Kolleksiyasi
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Search */}
              <div className="relative flex-1 sm:w-56 sm:flex-initial">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8E897E]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nota yoki nom qidirish..."
                  className="w-full rounded-lg border border-white/12 bg-[#131217] py-2 pr-3 pl-9 text-xs text-[#F5F2EB] placeholder-[#6E695F] focus:border-[#D4A857] focus:outline-none"
                />
              </div>

              {/* Sort */}
              <div className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#131217] px-3 py-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#8E897E]" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Saralash"
                  className="bg-transparent text-xs text-[#F5F2EB] focus:outline-none"
                >
                  <option value="featured" className="bg-[#131217]">Tavsiya etilgan</option>
                  <option value="price_asc" className="bg-[#131217]">Arzonidan qimmatiga</option>
                  <option value="price_desc" className="bg-[#131217]">Qimmatidan arzoniga</option>
                </select>
              </div>
            </div>
          </div>

          {/* Family Filter Tabs */}
          <div className="mb-8 flex w-fit flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#131217] p-1">
            {(
              [
                ['all', 'Barchasi'],
                ['oriental', 'Sharqona & Ud'],
                ['floral', 'Guldor'],
                ['citrus', 'Sitrus & Tetik'],
                ['woody', 'Yog‘ochli'],
              ] as [FragranceFamily, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFamilyFilter(key)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  familyFilter === key
                    ? 'bg-[#D4A857] text-[#0B0A0D]'
                    : 'text-[#A39E93] hover:text-[#F5F2EB]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredPerfumes.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#131217] py-14 text-center">
              <p className="text-sm text-[#A39E93]">So‘rovingiz bo‘yicha atir topilmadi.</p>
              <button
                type="button"
                onClick={() => {
                  setFamilyFilter('all');
                  setSearchQuery('');
                }}
                className="mt-4 rounded-lg bg-[#D4A857] px-4 py-2 text-xs font-semibold text-[#0B0A0D]"
              >
                Filtrlarni tozalash
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
              {filteredPerfumes.map((perfume) => (
                <Perfume3DCard
                  key={perfume.id}
                  perfume={perfume}
                  isSelectedInStage={activePerfume.id === perfume.id}
                  onInspect3D={(item) => handleSelectStagePerfume(item, true)}
                  onOpenDetail={(item) => setDetailPerfume(item)}
                  onQuickAdd={(item) => handleAddToCart(item)}
                />
              ))}
            </div>
          )}
        </section>

        {/* 3. Interactive 3D Olfactory Pyramid & Mood Finder */}
        <section id="piramida" className="border-y border-white/10 bg-[#0F0E13]">
          <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:py-16">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              {/* Left Interactive 3D Orbital Sculpture */}
              <div className="lg:col-span-6">
                <Olfactory3DScene
                  perfume={activePerfume}
                  activeTier={activeTier}
                  onSelectTier={setActiveTier}
                />
              </div>

              {/* Right Pyramid Layer Details & Mood Selector */}
              <div className="lg:col-span-6">
                <p className="text-xs font-medium text-[#D4A857]">Olfaktor arxitektura</p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#F5F2EB] sm:text-4xl">
                  {activePerfume.name} notalar piramidasi
                </h2>
                <p className="mt-2 text-sm text-[#A39E93]">
                  3D halqalarni bosing yoki quyidagi qatlamlarni tanlab, iforning vaqt o‘tishi bilan qanday ochilishini kuzating.
                </p>

                <div className="mt-6 space-y-3">
                  {(
                    [
                      {
                        tier: 'top' as PyramidTier,
                        title: '01. Yuqori notalar (0 – 20 daqiqa)',
                        desc: 'Ilk taassurot va yengil uchuvchi essensiyalar.',
                        notes: activePerfume.pyramid.top,
                      },
                      {
                        tier: 'heart' as PyramidTier,
                        title: '02. Yurak notalar (20 daqiqa – 4 soat)',
                        desc: 'Atirning asosiy xarakteri va gulli-ziravorli o‘zagi.',
                        notes: activePerfume.pyramid.heart,
                      },
                      {
                        tier: 'base' as PyramidTier,
                        title: '03. Asos notalar (4 – 16 soat)',
                        desc: 'Terida uzoq saqlanuvchi chuqur shleyf va smolalar.',
                        notes: activePerfume.pyramid.base,
                      },
                    ]
                  ).map((layer) => {
                    const isSelected = activeTier === layer.tier;
                    return (
                      <button
                        key={layer.tier}
                        type="button"
                        onClick={() => setActiveTier(layer.tier)}
                        className={`w-full rounded-xl border p-4 text-left transition-colors ${
                          isSelected
                            ? 'border-[#D4A857]/70 bg-[#17151D]'
                            : 'border-white/10 bg-[#121116] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#F5F2EB]">
                            {layer.title}
                          </span>
                          <span className="text-xs font-medium text-[#D4A857]">
                            {layer.notes.join(' · ')}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#8E897E]">{layer.desc}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Occasion / Mood Matcher */}
                <div className="mt-7 border-t border-white/10 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8C2B6]">
                      <Droplets className="h-3.5 w-3.5 text-[#D4A857]" />
                      <span>Vaziyatga mos tanlov:</span>
                    </span>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ['evening', 'Kechki tadbir'],
                          ['daily', 'Kundalik'],
                          ['warm', 'Issiq fasl'],
                          ['cool', 'Sovuq fasl'],
                        ] as [SeasonMood, string][]
                      ).map(([mood, label]) => (
                        <button
                          key={mood}
                          type="button"
                          onClick={() => setSelectedMood(mood)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                            selectedMood === mood
                              ? 'bg-[#D4A857] text-[#0B0A0D]'
                              : 'bg-[#17151D] text-[#A39E93] hover:text-[#F5F2EB]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {moodRecommendations.map((rec) => (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => handleSelectStagePerfume(rec, true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#131217] px-3 py-1.5 text-xs text-[#E5E0D5] hover:border-[#D4A857]"
                      >
                        <span>{rec.name}</span>
                        <ArrowRight className="h-3 w-3 text-[#D4A857]" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Artisanal Craftsmanship Section */}
        <section id="atelye" className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#131217] lg:col-span-7">
              {!bannerImgFailed ? (
                <img
                  src={ATELIER_BANNER_IMAGE}
                  alt="ZARRIN parfyumeriya atelyesi va tabiiy essensiyalar"
                  referrerPolicy="no-referrer"
                  onError={() => setBannerImgFailed(true)}
                  className="h-full min-h-[280px] w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[280px] items-center justify-center bg-[#16141C] p-8 text-center">
                  <span className="font-display text-3xl text-[#D4A857]">
                    ZARRIN Master Atelier
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#131217] p-6 sm:p-8 lg:col-span-5">
              <div>
                <p className="text-xs font-medium text-[#D4A857]">Hunarmandchilik falsafasi</p>
                <h2 className="mt-2 font-display text-3xl font-bold text-[#F5F2EB]">
                  Tabiiy xomashyo va 90 kunlik sokin yetilish
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#B5AFA4]">
                  ZARRIN atelyesida har bir kompozitsiya Fransiya va Sharqning noyob efir moylaridan qo‘lda aralashtiriladi. Shisha flakonlarga quyilishidan oldin ekstrakt 90 kun davomida qorong‘i harorat nazoratidagi bochkalarda yetiltiriladi.
                </p>
              </div>

              <div className="mt-8 space-y-3 border-t border-white/10 pt-6 text-xs text-[#C8C2B6]">
                <div className="flex justify-between">
                  <span className="text-[#8E897E]">Distillatsiya usuli</span>
                  <span>Bug‘ va sovuq presslash</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8E897E]">Flakon materiallari</span>
                  <span>Optik billur va og‘ir jez</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8E897E]">Toshkent butigi</span>
                  <span>Amir Temur shoh ko‘chasi, 88</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/10 bg-[#0B0A0D]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-[#8E897E] sm:flex-row sm:px-6">
          <div>ZARRIN · Zamonaviy Parfyumeriya Atelyesi</div>
          <div className="flex items-center gap-6">
            <a href="#studio-3d" className="hover:text-[#F5F2EB]">
              3D Studiya
            </a>
            <a href="#kolleksiya" className="hover:text-[#F5F2EB]">
              Kolleksiya
            </a>
            <a href="#piramida" className="hover:text-[#F5F2EB]">
              Piramida
            </a>
          </div>
        </div>
      </footer>

      {/* Product Detail Modal */}
      <PerfumeDetailModal
        perfume={detailPerfume}
        onClose={() => setDetailPerfume(null)}
        onAddToCart={handleAddToCart}
        onInspect3D={(item) => handleSelectStagePerfume(item, true)}
      />

      {/* Slide-Over Cart & Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
      />
    </div>
  );
}
