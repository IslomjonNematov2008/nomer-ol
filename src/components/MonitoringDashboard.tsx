import React, { useMemo, useState } from 'react';
import { Bell, Eye, Gavel, TrendingUp, Activity, CheckCheck, Box } from 'lucide-react';
import { MonitoringAlert, PlateLot, WalletState } from '../types/auction';
import { formatCountdown, formatPlateCode, formatUzs } from '../data/plates';
import { PlateMiniRender } from './PlateVisual3DCard';

interface MonitoringDashboardProps {
  lots: PlateLot[];
  alerts: MonitoringAlert[];
  wallet: WalletState;
  now: number;
  liveSimulation: boolean;
  onToggleSimulation: () => void;
  onMarkAllAlertsRead: () => void;
  onQuickRebid: (lot: PlateLot) => void;
  onInspect3D: (lot: PlateLot) => void;
  onToggleWatch: (lotId: string) => void;
}

type MonitorFilter = 'all' | 'leading' | 'outbid' | 'watched';

export const MonitoringDashboard: React.FC<MonitoringDashboardProps> = ({
  lots,
  alerts,
  wallet,
  now,
  liveSimulation,
  onToggleSimulation,
  onMarkAllAlertsRead,
  onQuickRebid,
  onInspect3D,
  onToggleWatch,
}) => {
  const [filter, setFilter] = useState<MonitorFilter>('all');
  const [chartLotId, setChartLotId] = useState<string>(lots[0]?.id || '');

  const activeChartLot = useMemo(
    () => lots.find((l) => l.id === chartLotId) || lots[0],
    [lots, chartLotId]
  );

  const monitoredLots = useMemo(() => {
    return lots.filter((l) => {
      const isParticipating = l.userBidStatus !== 'none' || l.isWatched;
      if (!isParticipating) return false;
      if (filter === 'leading') return l.userBidStatus === 'leading';
      if (filter === 'outbid') return l.userBidStatus === 'outbid';
      if (filter === 'watched') return l.isWatched;
      return true;
    });
  }, [lots, filter]);

  const stats = useMemo(() => {
    const activeBids = lots.filter((l) => l.userBidStatus === 'leading' || l.userBidStatus === 'outbid').length;
    const leading = lots.filter((l) => l.userBidStatus === 'leading').length;
    const watched = lots.filter((l) => l.isWatched).length;
    return { activeBids, leading, watched };
  }, [lots]);

  // SVG Trajectory Chart coordinates
  const chartPoints = useMemo(() => {
    if (!activeChartLot || activeChartLot.bidHistory.length === 0) return null;
    const history = activeChartLot.bidHistory;
    const amounts = history.map((h) => h.amount);
    const min = Math.min(...amounts) * 0.94;
    const max = Math.max(...amounts) * 1.03;
    const span = Math.max(1, max - min);
    const width = 620;
    const height = 190;
    const padX = 24;
    const padY = 20;

    const coords = history.map((pt, i) => {
      const x =
        history.length === 1
          ? width / 2
          : padX + (i / (history.length - 1)) * (width - padX * 2);
      const y = height - padY - ((pt.amount - min) / span) * (height - padY * 2);
      return { ...pt, x, y };
    });

    const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;

    return { coords, linePath, areaPath, width, height };
  }, [activeChartLot]);

  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      {/* Header Row */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#F97316]">Real vaqt monitoring markazi</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Stavkalar va Raqamlar Monitoringi
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSimulation}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              liveSimulation
                ? 'border-[#F97316]/60 bg-[#F97316]/15 text-[#FDBA74]'
                : 'border-white/15 bg-[#111116] text-zinc-400 hover:text-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Jonli raqobat: {liveSimulation ? 'Faol' : "O'chirilgan"}</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#111116] p-4">
          <div className="text-xs text-zinc-400">Faol stavkalarim</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">{stats.activeBids}</div>
          <div className="mt-1 text-xs text-zinc-500">Ishtirok etilayotgan lotlar</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111116] p-4">
          <div className="text-xs text-zinc-400">Yetakchi lotlar</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#FB923C] tabular-nums">{stats.leading}</div>
          <div className="mt-1 text-xs text-zinc-500">Eng yuqori taklif sizda</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111116] p-4">
          <div className="text-xs text-zinc-400">Kuzatuv ro‘yxati</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">{stats.watched}</div>
          <div className="mt-1 text-xs text-zinc-500">Tanlangan avtoraqamlar</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111116] p-4">
          <div className="text-xs text-zinc-400">Band qilingan zalog</div>
          <div className="mt-1.5 font-mono text-xl font-bold text-[#EF4444] tabular-nums">
            {formatUzs(wallet.lockedDeposit)}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Garov mablag‘i</div>
        </div>
      </div>

      {/* Chart + Live Alerts Split */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Price Trajectory SVG Chart */}
        <div className="rounded-xl border border-white/10 bg-[#111116] p-5 lg:col-span-7">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#F97316]" />
              <h3 className="font-display text-base font-semibold text-white">Narx o‘sish dinamikasi</h3>
            </div>
            <select
              value={activeChartLot?.id || ''}
              onChange={(e) => setChartLotId(e.target.value)}
              className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 font-mono text-xs text-white focus:border-[#F97316] focus:outline-none"
            >
              {lots.map((l) => (
                <option key={l.id} value={l.id}>
                  {formatPlateCode(l)} ({l.lotNumber})
                </option>
              ))}
            </select>
          </div>

          {activeChartLot && chartPoints ? (
            <div>
              <div className="mb-2 flex items-baseline justify-between text-xs text-zinc-400">
                <span>
                  Boshlang‘ich: <strong className="font-mono text-zinc-200">{formatUzs(activeChartLot.startPrice)}</strong>
                </span>
                <span>
                  Joriy: <strong className="font-mono text-[#FB923C]">{formatUzs(activeChartLot.currentBid)}</strong>
                </span>
              </div>

              <div className="w-full overflow-hidden rounded-lg bg-[#09090B] p-2">
                <svg
                  viewBox={`0 0 ${chartPoints.width} ${chartPoints.height}`}
                  className="h-48 w-full"
                  role="img"
                  aria-label="Stavka narxlari grafigi"
                >
                  <defs>
                    <linearGradient id="bidAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F97316" stopOpacity="0.4" />
                      <stop offset="55%" stopColor="#DC2626" stopOpacity="0.16" />
                      <stop offset="100%" stopColor="#DC2626" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="bidLineGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#DC2626" />
                      <stop offset="100%" stopColor="#F97316" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal reference grid lines */}
                  {[0.25, 0.5, 0.75].map((ratio) => (
                    <line
                      key={ratio}
                      x1={20}
                      x2={chartPoints.width - 20}
                      y1={chartPoints.height * ratio}
                      y2={chartPoints.height * ratio}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="4 4"
                    />
                  ))}

                  <path d={chartPoints.areaPath} fill="url(#bidAreaGrad)" />
                  <path
                    d={chartPoints.linePath}
                    fill="none"
                    stroke="url(#bidLineGrad)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {chartPoints.coords.map((pt, i) => (
                    <g key={i}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={pt.isUser ? 6 : 4.5}
                        fill={pt.isUser ? '#F97316' : '#DC2626'}
                        stroke="#09090B"
                        strokeWidth="2"
                      />
                      <text
                        x={pt.x}
                        y={chartPoints.height - 4}
                        textAnchor="middle"
                        fill="#71717A"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.time}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          ) : (
            <div className="flex h-48 items-center justify-center text-sm text-zinc-500">
              Grafik uchun ma’lumot mavjud emas
            </div>
          )}
        </div>

        {/* Real-Time Alerts Feed */}
        <div className="flex flex-col rounded-xl border border-white/10 bg-[#111116] p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#EF4444]" />
              <h3 className="font-display text-base font-semibold text-white">
                Jonli bildirishnomalar {unreadCount > 0 ? `(${unreadCount})` : ''}
              </h3>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllAlertsRead}
                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>O‘qildi</span>
              </button>
            )}
          </div>

          <div className="flex max-h-[245px] flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
            {alerts.length === 0 ? (
              <div className="flex flex-1 items-center justify-center py-10 text-sm text-zinc-500">
                Hozircha yangi bildirishnomalar yo‘q
              </div>
            ) : (
              alerts.map((alert) => {
                const targetLot = lots.find((l) => l.id === alert.lotId);
                return (
                  <div
                    key={alert.id}
                    className={`flex flex-col gap-1.5 rounded-lg border px-3.5 py-2.5 text-xs ${
                      !alert.read
                        ? 'border-[#EF4444]/45 bg-[#1B1214]'
                        : 'border-white/8 bg-[#0D0D11]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-white">{alert.plateDisplay}</span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {new Date(alert.timestamp).toLocaleTimeString('uz-UZ', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-zinc-300">{alert.message}</p>
                    {alert.type === 'outbid' && targetLot && (
                      <div className="mt-1 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onQuickRebid(targetLot)}
                          className="rounded bg-[#DC2626] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#B91C1C]"
                        >
                          Tezkor stavka (+{formatUzs(targetLot.minStep)})
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Monitored Lots Table */}
      <div className="rounded-xl border border-white/10 bg-[#111116] p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display text-lg font-semibold text-white">Kuzatuv va Mening Stavkalarim</h3>
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#09090B] p-1">
            {(
              [
                ['all', 'Barchasi'],
                ['leading', 'Yetakchiman'],
                ['outbid', 'Oshirilgan'],
                ['watched', 'Kuzatuvda'],
              ] as [MonitorFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === key ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {monitoredLots.length === 0 ? (
          <div className="py-12 text-center text-sm text-zinc-400">
            Ushbu bo‘limda hozircha lotlar mavjud emas. Auksion katalogidan raqam tanlab stavka qo‘ying yoki kuzatuvga qo‘shing.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-zinc-400">
                  <th className="pb-3 font-medium">Avtoraqam</th>
                  <th className="pb-3 font-medium">Lot / Hudud</th>
                  <th className="pb-3 font-medium">Holat</th>
                  <th className="pb-3 text-right font-medium">Joriy narx</th>
                  <th className="pb-3 text-right font-medium">Sizning stavkangiz</th>
                  <th className="pb-3 text-right font-medium">Qolgan vaqt</th>
                  <th className="pb-3 text-right font-medium">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {monitoredLots.map((lot) => {
                  const remaining = Math.max(0, lot.endsAt - now);
                  return (
                    <tr key={lot.id} className="transition-colors hover:bg-white/[0.02]">
                      <td className="py-3 pr-4">
                        <div className="w-44 scale-90 origin-left">
                          <PlateMiniRender
                            regionCode={lot.regionCode}
                            leftLetters={lot.leftLetters}
                            digits={lot.digits}
                            rightLetters={lot.rightLetters}
                            plateType={lot.plateType}
                          />
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-mono text-xs text-zinc-200">{lot.lotNumber}</div>
                        <div className="text-xs text-zinc-400">{lot.regionName}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium">
                        {lot.userBidStatus === 'leading' && (
                          <span className="text-[#FB923C]">Yetakchi taklif</span>
                        )}
                        {lot.userBidStatus === 'outbid' && (
                          <span className="text-[#EF4444]">Raqib oshirdi</span>
                        )}
                        {lot.userBidStatus === 'none' && <span className="text-zinc-400">Kuzatuvda</span>}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono font-semibold text-white tabular-nums">
                        {formatUzs(lot.currentBid)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-zinc-300 tabular-nums">
                        {lot.userLastBid ? formatUzs(lot.userLastBid) : '—'}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-[#FB923C] tabular-nums">
                        {formatCountdown(remaining)}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onQuickRebid(lot)}
                            className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-[#DC2626] to-[#EA580C] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-95 whitespace-nowrap"
                          >
                            <Gavel className="h-3 w-3" />
                            <span>Stavka</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspect3D(lot)}
                            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#18181F] px-2.5 py-1.5 text-xs text-zinc-200 hover:text-white"
                            title="3D ko‘rish"
                          >
                            <Box className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleWatch(lot.id)}
                            className="inline-flex items-center rounded-md border border-white/15 bg-[#18181F] px-2 py-1.5 text-xs text-zinc-400 hover:text-white"
                            title="Kuzatuvdan olish"
                          >
                            <Eye className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
