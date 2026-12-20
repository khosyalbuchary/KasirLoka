import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FNB_HERO_BACKDROP } from '../utils/menuMedia';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  LayoutGrid,
  List,
  Moon,
  Pause,
  Percent,
  Play,
  RotateCcw,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useBusiness } from '../store/BusinessContext';
import { DiningTable, ModuleId } from '../types';
import { formatIDR, formatNumber } from '../utils/format';
import { Modal } from '../components/Modal';

interface OverviewModuleProps {
  onNavigate: (mod: ModuleId) => void;
}

type DataScope = 'today' | 'all';
type MenuQuadrant = 'Semua' | 'Bintang' | 'Laris Tipis' | 'Potensial' | 'Evaluasi';
type SortKey = 'name' | 'qty' | 'marginPct' | 'profit';
type SortDir = 'asc' | 'desc';
type MatrixView = 'map' | 'table';
type HourMetric = 'orders' | 'bersih' | 'grossProfit';

interface ChannelRow {
  channel: string;
  orders: number;
  kotor: number;
  bersih: number;
  komisi: number;
  avgTicket: number;
  netPct: number;
  color: string;
}

interface ChannelTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: ChannelRow }>;
}

const QUADRANT_META: Record<
  Exclude<MenuQuadrant, 'Semua'>,
  { dot: string; labelClass: string; badgeClass: string; wash: string }
> = {
  Bintang: {
    dot: 'bg-[#0F766E]',
    labelClass: 'text-emerald-800 bg-white/85 border border-emerald-200/80',
    badgeClass: 'bg-emerald-50 text-[#0F766E] border border-emerald-200',
    wash: 'rgba(16, 185, 129, 0.065)',
  },
  Potensial: {
    dot: 'bg-sky-600',
    labelClass: 'text-sky-800 bg-white/85 border border-sky-200/80',
    badgeClass: 'bg-sky-50 text-sky-700 border border-sky-200',
    wash: 'rgba(14, 165, 233, 0.065)',
  },
  'Laris Tipis': {
    dot: 'bg-amber-500',
    labelClass: 'text-amber-800 bg-white/85 border border-amber-200/80',
    badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200',
    wash: 'rgba(245, 158, 11, 0.075)',
  },
  Evaluasi: {
    dot: 'bg-rose-500',
    labelClass: 'text-rose-800 bg-white/85 border border-rose-200/80',
    badgeClass: 'bg-rose-50 text-rose-700 border border-rose-200',
    wash: 'rgba(244, 63, 94, 0.055)',
  },
};

function getChannelColor(channel: string): string {
  const key = channel.toLowerCase();
  if (key.includes('shopee')) return '#B45309';
  if (key.includes('gofood') || key.includes('go food')) return '#047857';
  if (key.includes('grab')) return '#0E7490';
  if (key.includes('tiktok') || key.includes('tokopedia')) return '#0369A1';
  return '#14263E';
}

function getSlotIcon(minHour: number, isPeak: boolean) {
  if (isPeak) return Flame;
  if (minHour < 11) return Sunrise;
  if (minHour < 17) return Sun;
  if (minHour < 20) return Sunset;
  return Moon;
}

function getTableStatusText(status: DiningTable['status']): string {
  if (status === 'kosong') return 'Kosong';
  if (status === 'terisi') return 'Terisi';
  if (status === 'menunggu_bayar') return 'Menunggu bayar';
  return status;
}

function handleSatinMove(e: React.PointerEvent<HTMLElement>) {
  if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--sx', `${(e.clientX - rect.left).toFixed(0)}px`);
  el.style.setProperty('--sy', `${(e.clientY - rect.top).toFixed(0)}px`);
}

function SmoothNumber({
  value,
  duration = 480,
  format = (n) => String(Math.round(n)),
}: {
  value: number;
  duration?: number;
  format?: (n: number) => string;
}) {
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      currentRef.current = value;
      setDisplay(value);
      return;
    }

    const from = currentRef.current;
    const diff = value - from;
    if (Math.abs(diff) < 0.01) return;

    let rafId = 0;
    const start = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + diff * eased;
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        currentRef.current = value;
        setDisplay(value);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, duration]);

  return <>{format(display)}</>;
}

function ChannelTooltip({ active, payload }: ChannelTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-xl border border-white/15 bg-[#0F1D2E]/95 px-3.5 py-2.5 text-[11px] text-white shadow-xl backdrop-blur-sm">
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-white/12 pb-1">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: row.color }} />
          {row.channel}
        </span>
        <span className="font-mono text-[10.5px] font-semibold text-emerald-300 tabular-nums">
          {row.netPct}% bersih
        </span>
      </div>
      <div className="space-y-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-5 text-slate-300">
          <span>Omzet kotor</span>
          <span>{formatIDR(row.kotor)}</span>
        </div>
        <div className="flex items-center justify-between gap-5 text-rose-300">
          <span>Komisi / MDR</span>
          <span>-{formatIDR(row.komisi)}</span>
        </div>
        <div className="flex items-center justify-between gap-5 border-t border-white/12 pt-1 font-semibold text-white">
          <span>Terima bersih</span>
          <span>{formatIDR(row.bersih)}</span>
        </div>
      </div>
    </div>
  );
}

export function OverviewModule({ onNavigate }: OverviewModuleProps) {
  const { state, activeBranch, updateBranchTargets, adjustStock } = useBusiness();

  const [dataScope, setDataScope] = useState<DataScope>('all');
  const [briefIdx, setBriefIdx] = useState(0);
  const [quadrantFilter, setQuadrantFilter] = useState<MenuQuadrant>('Semua');
  const [hoverQuadrant, setHoverQuadrant] = useState<Exclude<MenuQuadrant, 'Semua'> | null>(null);
  const [matrixView, setMatrixView] = useState<MatrixView>('map');
  const [sortBy, setSortBy] = useState<SortKey>('profit');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null);
  const [hoveredHour, setHoveredHour] = useState<string | null>(null);
  const [pinnedHour, setPinnedHour] = useState<string | null>(null);
  const [hourMetric, setHourMetric] = useState<HourMetric>('orders');
  const [isTouring, setIsTouring] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<string | null>(null);
  const [hoveredMixChannel, setHoveredMixChannel] = useState<string | null>(null);
  const [hoveredTableIdx, setHoveredTableIdx] = useState<number | null>(null);
  const [expandedKpi, setExpandedKpi] = useState<'foodCost' | 'waste' | null>(null);

  // Simulator controls inside Hero
  const [simOrders, setSimOrders] = useState(0);
  const [simWastePct, setSimWastePct] = useState(0);
  const [simPriceLift, setSimPriceLift] = useState<0 | 2000 | 5000>(0);

  // Per-menu price testing in Matrix
  const [priceBumpMap, setPriceBumpMap] = useState<Record<string, number>>({});
  const [restockedIds, setRestockedIds] = useState<Record<string, boolean>>({});
  const [plotCursor, setPlotCursor] = useState<{ x: number; y: number } | null>(null);

  // Target modal
  const [isTargetOpen, setIsTargetOpen] = useState(false);
  const [fixedCostInput, setFixedCostInput] = useState(activeBranch.dailyFixedCost);
  const [revTargetInput, setRevTargetInput] = useState(activeBranch.dailyRevenueTarget);

  const matrixSectionRef = useRef<HTMLDivElement | null>(null);
  const channelSectionRef = useRef<HTMLDivElement | null>(null);
  const peakSectionRef = useRef<HTMLDivElement | null>(null);
  const restockSectionRef = useRef<HTMLDivElement | null>(null);

  const scrollTo = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const branchSales = useMemo(
    () => state.sales.filter((s) => s.branchId === activeBranch.id),
    [state.sales, activeBranch.id]
  );

  const todaySales = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const liveToday = branchSales.filter((s) => s.date.startsWith(todayStr));
    if (liveToday.length > 0) return liveToday;
    return branchSales.filter((s) => s.date.startsWith('2026-12-17'));
  }, [branchSales]);

  // Scoped dataset controlled by the top "Hari Ini | Semua Data" switch
  const scopedSales = dataScope === 'today' ? todaySales : branchSales;

  const operationalPulse = useMemo(() => {
    const totalRev = scopedSales.reduce((s, t) => s + t.total, 0);
    const totalHpp = scopedSales.reduce((s, t) => s + t.totalHpp, 0);
    const totalFees = scopedSales.reduce((s, t) => s + t.channelFee, 0);
    const foodCostRatio = totalRev > 0 ? (totalHpp / totalRev) * 100 : 0;

    const activeKitchen = state.kitchenTickets.filter(
      (k) => k.branchId === activeBranch.id && k.status !== 'selesai'
    );
    const urgentKitchen = activeKitchen.filter((k) => k.priority === 'rush').length;

    const branchWaste = state.wasteLogs
      .filter((w) => w.branchId === activeBranch.id)
      .sort((a, b) => b.lossValue - a.lossValue);
    const totalWasteLoss = branchWaste.reduce((s, w) => s + w.lossValue, 0);
    const wasteRatioPct = totalRev > 0 ? (totalWasteLoss / totalRev) * 100 : 0;

    const occupiedTables = state.tables.filter((t) => t.status !== 'kosong').length;
    const criticalStock = state.products.filter(
      (p) => p.stock !== null && p.stock <= p.minThreshold
    );

    return {
      totalRev,
      totalHpp,
      totalFees,
      foodCostRatio,
      activeKitchenCount: activeKitchen.length,
      urgentKitchen,
      branchWaste,
      totalWasteLoss,
      wasteCount: branchWaste.length,
      wasteRatioPct,
      occupiedTables,
      totalTables: state.tables.length,
      criticalStock,
    };
  }, [
    scopedSales,
    state.kitchenTickets,
    state.wasteLogs,
    state.tables,
    state.products,
    activeBranch.id,
  ]);

  // BEP Daily Monitor + 3-Lever What-If Simulation (always anchored to today's daily BEP)
  const bepStats = useMemo(() => {
    const baseRevenue = todaySales.reduce((s, t) => s + t.total, 0);
    const baseHpp = todaySales.reduce((s, t) => s + t.totalHpp, 0);
    const baseFees = todaySales.reduce((s, t) => s + t.channelFee, 0);
    const baseQty = todaySales.reduce((s, t) => s + t.items.reduce((q, i) => q + i.qty, 0), 0);
    const baseContribution = baseRevenue - baseHpp - baseFees;

    const avgRevenuePerOrder =
      todaySales.length > 0 ? Math.round(baseRevenue / todaySales.length) : 85000;
    const avgContributionPerOrder =
      todaySales.length > 0
        ? Math.max(15000, Math.round(baseContribution / todaySales.length))
        : 45000;
    const avgItemsPerOrder = todaySales.length > 0 ? Math.max(1, baseQty / todaySales.length) : 2;

    const wasteBonus = Math.round(operationalPulse.totalWasteLoss * (simWastePct / 100));
    const priceLiftBonus = Math.round((baseQty + simOrders * avgItemsPerOrder) * simPriceLift);
    const simRevenue = baseRevenue + simOrders * avgRevenuePerOrder + priceLiftBonus;
    const simContribution =
      baseContribution + simOrders * avgContributionPerOrder + wasteBonus + priceLiftBonus;

    const fixedCost = Math.max(1, activeBranch.dailyFixedCost);
    const rawBepPercent = Math.round((simContribution / fixedCost) * 100);
    const bepPercent = Math.min(100, Math.max(0, rawBepPercent));
    const remainingToBep = Math.max(0, fixedCost - simContribution);
    const surplusAfterBep = Math.max(0, simContribution - fixedCost);
    const ordersNeededForBep =
      remainingToBep > 0 ? Math.ceil(remainingToBep / avgContributionPerOrder) : 0;

    // Exact orders needed from current base (for 1-click "Kejar 100% BEP" preset)
    const baseGapAfterSavings = Math.max(
      0,
      fixedCost - (baseContribution + wasteBonus + Math.round(baseQty * simPriceLift))
    );
    const exactPresetOrders =
      baseGapAfterSavings > 0
        ? Math.min(30, Math.ceil(baseGapAfterSavings / (avgContributionPerOrder + Math.round(avgItemsPerOrder * simPriceLift))))
        : 0;

    const revPercent = Math.min(
      100,
      Math.round((simRevenue / Math.max(1, activeBranch.dailyRevenueTarget)) * 100)
    );

    return {
      baseRevenue,
      baseHpp,
      baseFees,
      todayRevenue: simRevenue,
      todayNetContribution: simContribution,
      bepPercent,
      rawBepPercent,
      remainingToBep,
      surplusAfterBep,
      ordersNeededForBep,
      exactPresetOrders,
      revPercent,
      txCount: todaySales.length + simOrders,
      wasteBonus,
      priceLiftBonus,
      isSimulating: simOrders > 0 || simWastePct > 0 || simPriceLift > 0,
    };
  }, [
    todaySales,
    activeBranch.dailyFixedCost,
    activeBranch.dailyRevenueTarget,
    simOrders,
    simWastePct,
    simPriceLift,
    operationalPulse.totalWasteLoss,
  ]);

  const isBepReached = bepStats.remainingToBep === 0;

  // Menu Engineering Matrix
  const menuAnalysis = useMemo(() => {
    const statsMap: Record<
      string,
      {
        id: string;
        name: string;
        category: string;
        basePrice: number;
        unitHpp: number;
        qty: number;
        revenue: number;
        profit: number;
        baseProfit: number;
        marginPct: number;
        baseMarginPct: number;
        bump: number;
        bumpGain: number;
      }
    > = {};

    state.products
      .filter((p) => p.type === 'menu')
      .forEach((p) => {
        const bump = priceBumpMap[p.id] ?? 0;
        const adjPrice = Math.max(1000, p.price + bump);
        const baseMarginPct = p.price > 0 ? ((p.price - p.hpp) / p.price) * 100 : 0;
        statsMap[p.id] = {
          id: p.id,
          name: p.name,
          category: p.category,
          basePrice: p.price,
          unitHpp: p.hpp,
          qty: 0,
          revenue: 0,
          profit: 0,
          baseProfit: 0,
          marginPct: adjPrice > 0 ? ((adjPrice - p.hpp) / adjPrice) * 100 : 0,
          baseMarginPct,
          bump,
          bumpGain: 0,
        };
      });

    scopedSales.forEach((tx) => {
      tx.items.forEach((item) => {
        const bump = priceBumpMap[item.productId] ?? 0;
        const adjPrice = Math.max(1000, item.unitPrice + bump);
        if (!statsMap[item.productId]) {
          const baseMarginPct =
            item.unitPrice > 0 ? ((item.unitPrice - item.unitHpp) / item.unitPrice) * 100 : 0;
          statsMap[item.productId] = {
            id: item.productId,
            name: item.productName,
            category: 'Menu',
            basePrice: item.unitPrice,
            unitHpp: item.unitHpp,
            qty: 0,
            revenue: 0,
            profit: 0,
            baseProfit: 0,
            marginPct: adjPrice > 0 ? ((adjPrice - item.unitHpp) / adjPrice) * 100 : 0,
            baseMarginPct,
            bump,
            bumpGain: 0,
          };
        }
        statsMap[item.productId].qty += item.qty;
        statsMap[item.productId].revenue += item.qty * adjPrice;
        statsMap[item.productId].profit += item.qty * (adjPrice - item.unitHpp);
        statsMap[item.productId].baseProfit += item.qty * (item.unitPrice - item.unitHpp);
        statsMap[item.productId].bumpGain += item.qty * (adjPrice - item.unitPrice);
      });
    });

    const list = Object.values(statsMap);
    const avgQty = list.reduce((s, i) => s + i.qty, 0) / Math.max(1, list.length);
    const avgMargin = list.reduce((s, i) => s + i.baseMarginPct, 0) / Math.max(1, list.length);
    const totalBumpGain = list.reduce((s, i) => s + i.bumpGain, 0);
    const bumpedCount = list.filter((i) => i.bump !== 0).length;

    const items = list.map((item) => {
      const highPop = item.qty >= avgQty;
      const highMargin = item.marginPct >= avgMargin;
      let quadrant: Exclude<MenuQuadrant, 'Semua'>;
      let advice: string;
      if (highPop && highMargin) {
        quadrant = 'Bintang';
        advice = 'Pertahankan konsistensi rasa dan jadikan menu unggulan di etalase.';
      } else if (highPop && !highMargin) {
        quadrant = 'Laris Tipis';
        advice = 'Volume tinggi — pertimbangkan penyesuaian harga tipis atau paket bundling.';
      } else if (!highPop && highMargin) {
        quadrant = 'Potensial';
        advice = 'Margin sehat — dorong lewat rekomendasi kasir atau foto promo.';
      } else {
        quadrant = 'Evaluasi';
        advice = 'Tinjau ulang porsi bahan baku, HPP, atau rotasi varian baru.';
      }
      return { ...item, quadrant, advice };
    });

    const counts: Record<MenuQuadrant, number> = {
      Semua: items.length,
      Bintang: items.filter((i) => i.quadrant === 'Bintang').length,
      'Laris Tipis': items.filter((i) => i.quadrant === 'Laris Tipis').length,
      Potensial: items.filter((i) => i.quadrant === 'Potensial').length,
      Evaluasi: items.filter((i) => i.quadrant === 'Evaluasi').length,
    };

    const topProfitItem = [...items].sort((a, b) => b.profit - a.profit)[0] ?? null;
    const larisTipisIds = items.filter((i) => i.quadrant === 'Laris Tipis').map((i) => i.id);
    const maxQty = Math.max(10, ...items.map((i) => i.qty));
    const allMargins = items.flatMap((i) => [i.marginPct, i.baseMarginPct]);
    const minMargin = allMargins.length ? Math.min(...allMargins) : 20;
    const maxMargin = allMargins.length ? Math.max(...allMargins) : 70;
    const yMin = Math.max(0, Math.floor((minMargin - 8) / 5) * 5);
    const yMax = Math.max(yMin + 20, Math.min(100, Math.ceil((maxMargin + 10) / 5) * 5));

    return {
      items,
      counts,
      topProfitItem,
      larisTipisIds,
      avgQty,
      avgMargin,
      maxQty,
      yMin,
      yMax,
      totalBumpGain,
      bumpedCount,
    };
  }, [state.products, scopedSales, priceBumpMap]);

  const filteredMenuMatrix = useMemo(() => {
    const base =
      quadrantFilter === 'Semua'
        ? menuAnalysis.items
        : menuAnalysis.items.filter((m) => m.quadrant === quadrantFilter);
    return [...base].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortBy === 'name') return a.name.localeCompare(b.name) * mul;
      return (a[sortBy] - b[sortBy]) * mul;
    });
  }, [menuAnalysis.items, quadrantFilter, sortBy, sortDir]);

  const maxMenuProfit = useMemo(
    () => Math.max(1, ...menuAnalysis.items.map((m) => m.profit)),
    [menuAnalysis.items]
  );

  const activePlotItem = useMemo(() => {
    if (selectedMenuId) {
      const found = menuAnalysis.items.find((i) => i.id === selectedMenuId);
      if (found) return found;
    }
    return filteredMenuMatrix[0] ?? menuAnalysis.topProfitItem ?? null;
  }, [selectedMenuId, menuAnalysis.items, filteredMenuMatrix, menuAnalysis.topProfitItem]);

  // Channel Summary
  const channelSummary = useMemo(() => {
    const map: Record<
      string,
      { channel: string; orders: number; kotor: number; bersih: number; komisi: number }
    > = {};
    let totalKotor = 0;
    let totalBersih = 0;
    let totalKomisi = 0;
    let totalOrders = 0;

    scopedSales.forEach((tx) => {
      if (!map[tx.channel]) {
        map[tx.channel] = { channel: tx.channel, orders: 0, kotor: 0, bersih: 0, komisi: 0 };
      }
      const bersih = Math.max(0, tx.total - tx.channelFee);
      map[tx.channel].orders += 1;
      map[tx.channel].kotor += tx.total;
      map[tx.channel].komisi += tx.channelFee;
      map[tx.channel].bersih += bersih;
      totalKotor += tx.total;
      totalBersih += bersih;
      totalKomisi += tx.channelFee;
      totalOrders += 1;
    });

    const rows: ChannelRow[] = Object.values(map)
      .map((r) => ({
        ...r,
        avgTicket: r.orders > 0 ? Math.round(r.kotor / r.orders) : 0,
        netPct: r.kotor > 0 ? Math.round((r.bersih / r.kotor) * 100) : 100,
        color: getChannelColor(r.channel),
      }))
      .sort((a, b) => b.kotor - a.kotor);

    const bestChannel = [...rows].sort((a, b) => b.netPct - a.netPct)[0] ?? null;
    const netRate = totalKotor > 0 ? Math.round((totalBersih / totalKotor) * 100) : 100;
    const avgTicket = totalOrders > 0 ? Math.round(totalKotor / totalOrders) : 0;
    return { rows, totalOrders, totalKotor, totalBersih, totalKomisi, netRate, avgTicket, bestChannel };
  }, [scopedSales]);

  const focusedChannelRow = useMemo(
    () =>
      selectedChannel
        ? channelSummary.rows.find((r) => r.channel === selectedChannel) ?? null
        : null,
    [selectedChannel, channelSummary.rows]
  );

  // Peak Hours Rhythm
  const peakHours = useMemo(() => {
    const slots = [
      { label: '09–11', min: 9, max: 11, orders: 0, omzet: 0, komisi: 0, hpp: 0, totalQty: 0, channels: {} as Record<string, { orders: number; omzet: number }>, menus: {} as Record<string, { name: string; qty: number }> },
      { label: '11–13', min: 11, max: 13, orders: 0, omzet: 0, komisi: 0, hpp: 0, totalQty: 0, channels: {} as Record<string, { orders: number; omzet: number }>, menus: {} as Record<string, { name: string; qty: number }> },
      { label: '13–15', min: 13, max: 15, orders: 0, omzet: 0, komisi: 0, hpp: 0, totalQty: 0, channels: {} as Record<string, { orders: number; omzet: number }>, menus: {} as Record<string, { name: string; qty: number }> },
      { label: '15–17', min: 15, max: 17, orders: 0, omzet: 0, komisi: 0, hpp: 0, totalQty: 0, channels: {} as Record<string, { orders: number; omzet: number }>, menus: {} as Record<string, { name: string; qty: number }> },
      { label: '17–20', min: 17, max: 20, orders: 0, omzet: 0, komisi: 0, hpp: 0, totalQty: 0, channels: {} as Record<string, { orders: number; omzet: number }>, menus: {} as Record<string, { name: string; qty: number }> },
      { label: '20–22', min: 20, max: 23, orders: 0, omzet: 0, komisi: 0, hpp: 0, totalQty: 0, channels: {} as Record<string, { orders: number; omzet: number }>, menus: {} as Record<string, { name: string; qty: number }> },
    ];

    scopedSales.forEach((tx) => {
      const hour = new Date(tx.date).getUTCHours();
      const slot = slots.find((s) => hour >= s.min && hour < s.max) || slots[1];
      slot.orders += 1;
      slot.omzet += tx.total;
      slot.komisi += tx.channelFee;
      slot.hpp += tx.totalHpp;

      if (!slot.channels[tx.channel]) {
        slot.channels[tx.channel] = { orders: 0, omzet: 0 };
      }
      slot.channels[tx.channel].orders += 1;
      slot.channels[tx.channel].omzet += tx.total;

      tx.items.forEach((item) => {
        slot.totalQty += item.qty;
        if (!slot.menus[item.productId]) {
          slot.menus[item.productId] = { name: item.productName, qty: 0 };
        }
        slot.menus[item.productId].qty += item.qty;
      });
    });

    const getVal = (s: { orders: number; omzet: number; komisi: number; hpp: number }) => {
      const bersih = Math.max(0, s.omzet - s.komisi);
      if (hourMetric === 'bersih') return bersih;
      if (hourMetric === 'grossProfit') return Math.max(0, bersih - s.hpp);
      return s.orders;
    };

    const totalOrdersSum = slots.reduce((s, x) => s + x.orders, 0);
    const totalMetricSum = Math.max(1, slots.reduce((s, x) => s + getVal(x), 0));
    const avgOrdersPerSlot = totalOrdersSum / slots.length;
    const maxMetric = Math.max(1, ...slots.map(getVal));

    const enriched = slots.map((slot) => {
      const bersih = Math.max(0, slot.omzet - slot.komisi);
      const netPct = slot.omzet > 0 ? Math.round((bersih / slot.omzet) * 100) : null;
      const grossProfit = bersih - slot.hpp;
      const avgOrder = slot.orders > 0 ? Math.round(slot.omzet / slot.orders) : 0;
      const metricValue = getVal(slot);
      const sharePct = Math.round((metricValue / totalMetricSum) * 100);
      const vsAvgPct =
        avgOrdersPerSlot > 0
          ? Math.round(((slot.orders - avgOrdersPerSlot) / avgOrdersPerSlot) * 100)
          : 0;
      const ratio = metricValue / maxMetric;
      const heightPct = Math.max(12, Math.round(ratio * 74));

      const channelBreakdown = Object.entries(slot.channels)
        .map(([channel, data]) => ({
          channel,
          orders: data.orders,
          omzet: data.omzet,
          pct: slot.omzet > 0 ? Math.round((data.omzet / slot.omzet) * 100) : 0,
          color: getChannelColor(channel),
        }))
        .sort((a, b) => b.omzet - a.omzet);

      const topMenu = Object.values(slot.menus).sort((a, b) => b.qty - a.qty)[0] ?? null;

      let statusLabel: 'Puncak' | 'Ramai' | 'Sedang' | 'Santai';
      let badgeClass: string;
      let shiftAdvice: string;

      if (slot.orders === 0) {
        statusLabel = 'Santai';
        badgeClass = 'bg-slate-100 text-slate-600 border border-slate-200';
        shiftAdvice = 'Belum ada transaksi — waktu tepat untuk persiapan bahan atau promo jam sepi.';
      } else if (metricValue === maxMetric) {
        statusLabel = 'Puncak';
        badgeClass = 'bg-emerald-50 text-[#0F766E] border border-emerald-200';
        shiftAdvice = topMenu
          ? `Pastikan stok ${topMenu.name} ekstra aman dan buka alur dapur penuh.`
          : 'Pastikan kru dapur & kasir siap menghadapi arus tertinggi.';
      } else if (ratio >= 0.6) {
        statusLabel = 'Ramai';
        badgeClass = 'bg-sky-50 text-sky-700 border border-sky-200';
        shiftAdvice = 'Jaga waktu tunggu dan kualitas kemasan untuk pesanan delivery.';
      } else if (ratio >= 0.35) {
        statusLabel = 'Sedang';
        badgeClass = 'bg-amber-50 text-amber-800 border border-amber-200';
        shiftAdvice = 'Ritme ideal untuk menawarkan menu pendamping atau bundling minuman.';
      } else {
        statusLabel = 'Santai';
        badgeClass = 'bg-slate-100 text-slate-600 border border-slate-200';
        shiftAdvice = 'Cocok untuk cek ulang stok, hitung HPP, atau uji promo kecil.';
      }

      return {
        ...slot,
        bersih,
        netPct,
        grossProfit,
        metricValue,
        heightPct,
        channelBreakdown,
        topMenu,
        avgOrder,
        sharePct,
        vsAvgPct,
        statusLabel,
        badgeClass,
        shiftAdvice,
      };
    });

    const busiest = [...enriched].sort((a, b) => b.metricValue - a.metricValue)[0];
    const quietest = [...enriched].sort((a, b) => a.orders - b.orders)[0];

    const pts = enriched.map((s, idx) => ({
      x: (idx + 0.5) * 100,
      y: 100 - s.heightPct,
    }));
    const curvePath = pts.reduce((acc, pt, idx) => {
      if (idx === 0) return `M ${pt.x} ${pt.y}`;
      const prev = pts[idx - 1];
      const cx = (prev.x + pt.x) / 2;
      return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    }, '');
    const areaPath = `${curvePath} L ${pts[pts.length - 1].x} 100 L ${pts[0].x} 100 Z`;

    return { slots: enriched, maxMetric, busiest, quietest, curvePath, areaPath };
  }, [scopedSales, hourMetric]);

  // Actionable Daily Brief insights derived strictly from live data
  const dailyBriefs = useMemo(() => {
    const items: Array<{
      tag: string;
      text: string;
      cta: string;
      action: () => void;
    }> = [];

    if (menuAnalysis.larisTipisIds.length > 0) {
      items.push({
        tag: 'Peluang margin',
        text: `${menuAnalysis.larisTipisIds.length} menu masuk kategori Laris Tipis — penyesuaian +Rp 2.000 langsung menaikkan profit tanpa mengubah volume.`,
        cta: 'Lihat di Matrix',
        action: () => {
          setQuadrantFilter('Laris Tipis');
          setMatrixView('map');
          scrollTo(matrixSectionRef);
        },
      });
    }

    if (channelSummary.totalKomisi > 0) {
      items.push({
        tag: 'Komisi channel',
        text: `Potongan platform & QRIS sebesar ${formatIDR(channelSummary.totalKomisi)} (${100 - channelSummary.netRate}% dari omzet kotor). Bandingkan margin bersih per channel.`,
        cta: 'Bedah channel',
        action: () => scrollTo(channelSectionRef),
      });
    }

    if (peakHours.busiest && peakHours.busiest.orders > 0) {
      items.push({
        tag: 'Ritme operasional',
        text: `Puncak transaksi terjadi pukul ${peakHours.busiest.label} (${peakHours.busiest.orders} order · ${peakHours.busiest.sharePct}% dari total).`,
        cta: 'Cek jam ramai',
        action: () => {
          setPinnedHour(peakHours.busiest.label);
          scrollTo(peakSectionRef);
        },
      });
    }

    if (operationalPulse.criticalStock.length > 0) {
      items.push({
        tag: 'Peringatan stok',
        text: `${operationalPulse.criticalStock.length} bahan baku berada di bawah batas aman dan siap direstok cepat dari beranda.`,
        cta: 'Restok cepat',
        action: () => scrollTo(restockSectionRef),
      });
    } else if (operationalPulse.totalWasteLoss > 0) {
      items.push({
        tag: 'Kendali waste',
        text: `Kerugian food waste tercatat ${formatIDR(operationalPulse.totalWasteLoss)} (${operationalPulse.wasteCount} kejadian) — menekan separuhnya langsung menambah margin bersih.`,
        cta: 'Lihat rincian',
        action: () => setExpandedKpi('waste'),
      });
    }

    return items;
  }, [menuAnalysis.larisTipisIds.length, channelSummary, peakHours.busiest, operationalPulse]);

  const activeBrief = dailyBriefs[briefIdx % Math.max(1, dailyBriefs.length)] ?? null;

  // Auto-tour playback
  useEffect(() => {
    if (!isTouring) return;
    const labels = peakHours.slots.map((s) => s.label);
    let idx = pinnedHour ? Math.max(0, labels.indexOf(pinnedHour)) : 0;
    setPinnedHour(labels[idx]);
    const timer = window.setInterval(() => {
      idx += 1;
      if (idx >= labels.length) {
        setIsTouring(false);
        setPinnedHour(null);
        return;
      }
      setPinnedHour(labels[idx]);
    }, 1600);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTouring]);

  const focusedHour = hoveredHour ?? pinnedHour;
  const focusedSlot = focusedHour
    ? peakHours.slots.find((s) => s.label === focusedHour) ?? null
    : null;
  const activeHourSlot = focusedSlot ?? peakHours.busiest;

  const handleSortHeader = (key: SortKey) => {
    if (sortBy === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const adjustMenuPriceBump = (id: string, delta: number) => {
    setPriceBumpMap((prev) => ({
      ...prev,
      [id]: Math.max(-5000, Math.min(10000, (prev[id] ?? 0) + delta)),
    }));
  };

  const applyBumpAllLarisTipis = () => {
    setPriceBumpMap((prev) => {
      const next = { ...prev };
      menuAnalysis.larisTipisIds.forEach((id) => {
        next[id] = (next[id] ?? 0) + 2000;
      });
      return next;
    });
  };

  const handleQuickRestock = (item: { id: string; hpp: number }) => {
    adjustStock(item.id, 10, {
      unitCost: item.hpp,
      account: 'Bank',
      note: 'Restok cepat dari Beranda',
    });
    setRestockedIds((prev) => ({ ...prev, [item.id]: true }));
    window.setTimeout(() => {
      setRestockedIds((prev) => ({ ...prev, [item.id]: false }));
    }, 1500);
  };

  // Scatter plot math
  const plotX = (qty: number) =>
    Math.min(91, Math.max(9, (qty / (menuAnalysis.maxQty * 1.15)) * 100));
  const plotY = (margin: number) =>
    Math.min(
      87,
      Math.max(
        13,
        ((margin - menuAnalysis.yMin) / Math.max(1, menuAnalysis.yMax - menuAnalysis.yMin)) * 100
      )
    );
  const splitX = Math.min(80, Math.max(20, plotX(menuAnalysis.avgQty)));
  const splitY = Math.min(78, Math.max(22, plotY(menuAnalysis.avgMargin)));

  const cursorReadout = useMemo(() => {
    if (!plotCursor) return null;
    const qtyVal = Math.max(0, Math.round((plotCursor.x / 100) * (menuAnalysis.maxQty * 1.15)));
    const marginVal = Math.round(
      menuAnalysis.yMin +
        ((100 - plotCursor.y) / 100) * Math.max(1, menuAnalysis.yMax - menuAnalysis.yMin)
    );
    return { qty: qtyVal, margin: Math.min(100, Math.max(0, marginVal)) };
  }, [plotCursor, menuAnalysis.maxQty, menuAnalysis.yMin, menuAnalysis.yMax]);

  // BEP Dial Geometry
  const dialR = 52;
  const dialC = 2 * Math.PI * dialR;
  const dialOffset = dialC * (1 - bepStats.bepPercent / 100);
  const dialTicks = Array.from({ length: 36 }, (_, i) => i * 10);

  // Food Cost Status
  const fcStatus =
    operationalPulse.foodCostRatio <= 38
      ? { color: 'bg-[#0F766E]', text: 'text-[#0F766E]', label: 'Sehat (≤38%)' }
      : operationalPulse.foodCostRatio <= 46
      ? { color: 'bg-amber-500', text: 'text-amber-700', label: 'Pantau porsi' }
      : { color: 'bg-rose-600', text: 'text-rose-700', label: 'Di atas target' };

  const displayTables = state.tables.slice(0, 8);
  const hoveredTable = hoveredTableIdx !== null ? displayTables[hoveredTableIdx] ?? null : null;
  const hasCriticalStock = operationalPulse.criticalStock.length > 0;
  const activeChannelNetPct = focusedChannelRow ? focusedChannelRow.netPct : channelSummary.netRate;

  const formattedDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return '';
    }
  }, []);

  return (
    <div className="space-y-6 pb-4">
      {/* 1. Editorial Masthead + Data Scope Switcher */}
      <header className="kl-dash-in flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-800">{activeBranch.name}</span>
            {formattedDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>{formattedDate}</span>
              </>
            )}
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-[30px] font-bold tracking-[-0.025em] text-[#0F1D2E] leading-tight">
            Ringkasan Performa Outlet
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            {channelSummary.totalOrders} transaksi
            <span className="mx-1.5" aria-hidden="true">·</span>
            Omzet kotor{' '}
            <span className="font-mono font-semibold text-slate-800 tabular-nums">
              {formatIDR(channelSummary.totalKotor)}
            </span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            Rata-rata{' '}
            <span className="font-mono font-semibold text-slate-800 tabular-nums">
              {formatIDR(channelSummary.avgTicket)}
            </span>
            /order
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Interactive Scope Segmented Toggle */}
          <div className="relative inline-grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100/90 p-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-sm transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: dataScope === 'all' ? 'translateX(100%)' : 'translateX(0%)',
              }}
            />
            <button
              type="button"
              onClick={() => setDataScope('today')}
              className={`relative z-10 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                dataScope === 'today' ? 'text-[#0F1D2E]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setDataScope('all')}
              className={`relative z-10 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                dataScope === 'all' ? 'text-[#0F1D2E]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Semua Data
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('kitchen')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap cursor-pointer"
          >
            <ChefHat className="h-3.5 w-3.5 text-slate-600" />
            <span>Dapur ({operationalPulse.activeKitchenCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('pos')}
            className="group inline-flex items-center gap-2 rounded-xl bg-[#0F1D2E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#19304C] active:scale-[0.98] whitespace-nowrap cursor-pointer"
          >
            <ShoppingCart className="h-3.5 w-3.5 text-emerald-300" />
            <span>Buka Kasir</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>
      </header>

      {/* Quiet Interactive Daily Brief Strip */}
      {activeBrief && (
        <div
          style={{ animationDelay: '40ms' }}
          className="kl-dash-in flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div key={briefIdx} className="kl-dash-swap min-w-0 flex-1 text-[13px] leading-relaxed">
            <span className="font-semibold text-[#0F1D2E]">{activeBrief.tag}</span>
            <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
            <span className="text-slate-600">{activeBrief.text}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={activeBrief.action}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#0F1D2E] transition hover:bg-slate-100 whitespace-nowrap cursor-pointer"
            >
              <span>{activeBrief.cta}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
            </button>

            {dailyBriefs.length > 1 && (
              <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
                <button
                  type="button"
                  aria-label="Catatan sebelumnya"
                  onClick={() => setBriefIdx((i) => (i - 1 + dailyBriefs.length) % dailyBriefs.length)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-[28px] text-center font-mono text-[11px] font-medium text-slate-500 tabular-nums">
                  {(briefIdx % dailyBriefs.length) + 1}/{dailyBriefs.length}
                </span>
                <button
                  type="button"
                  aria-label="Catatan berikutnya"
                  onClick={() => setBriefIdx((i) => (i + 1) % dailyBriefs.length)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Architectural Hero: Interactive BEP Studio */}
      <section
        onPointerMove={handleSatinMove}
        style={{ animationDelay: '70ms' }}
        className="kl-dash-in kl-dash-satin relative overflow-hidden rounded-3xl border border-[#1E344F] bg-gradient-to-br from-[#0E1B2A] via-[#12243A] to-[#102838] text-white shadow-[0_24px_48px_-28px_rgba(15,29,46,0.55)]"
      >
        {/* Editorial Culinary Bar Backdrop with Slow Ken Burns Drift */}
        <img
          src={FNB_HERO_BACKDROP}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="kl-kenburns pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.34]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1626]/95 via-[#0F1E32]/86 to-[#0E2433]/68"
        />
        <div aria-hidden="true" className="kl-hero-rim pointer-events-none absolute inset-x-0 top-0 h-[1.5px]" />
        <div aria-hidden="true" className="kl-hero-beam" />
        {/* Subtle hairline architectural grid */}
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]">
          <defs>
            <pattern id="kl-hero-grid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#93C5FD" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#kl-hero-grid)" />
        </svg>

        <div className="relative z-10 flex flex-col gap-7 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Clear Readout + Live Equation */}
          <div className="min-w-0 flex-1 space-y-5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className={`font-semibold ${isBepReached ? 'text-emerald-300' : 'text-sky-200'}`}>
                {isBepReached ? 'Titik impas harian tercapai' : 'Monitor titik impas harian (BEP)'}
              </span>
              {bepStats.isSimulating && (
                <>
                  <span className="text-white/25" aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] font-medium text-amber-200">
                    Skenario simulasi aktif
                  </span>
                </>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
                <span className="font-mono text-3xl sm:text-[42px] font-semibold tracking-[-0.03em] text-white tabular-nums leading-none">
                  {isBepReached ? '+' : ''}
                  <SmoothNumber
                    value={isBepReached ? bepStats.surplusAfterBep : bepStats.remainingToBep}
                    format={(n) => formatIDR(Math.round(n))}
                  />
                </span>
                <span className="text-xs sm:text-sm text-slate-300">
                  {isBepReached
                    ? 'surplus kontribusi di atas biaya tetap'
                    : `lagi (~${bepStats.ordersNeededForBep} transaksi) menuju BEP`}
                </span>
              </div>

              {/* Clean Live Contribution Equation */}
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/10 pt-4 text-xs font-mono tabular-nums">
                <div>
                  <span className="block font-sans text-[10px] text-slate-400">Omzet hari ini</span>
                  <span className="font-semibold text-white">{formatIDR(bepStats.todayRevenue)}</span>
                </div>
                <span className="text-slate-500">−</span>
                <div>
                  <span className="block font-sans text-[10px] text-slate-400">HPP &amp; komisi</span>
                  <span className="font-semibold text-slate-200">
                    {formatIDR(bepStats.baseHpp + bepStats.baseFees)}
                  </span>
                </div>
                <span className="text-slate-500">=</span>
                <div>
                  <span className="block font-sans text-[10px] text-slate-400">Kontribusi bersih</span>
                  <span className="font-semibold text-emerald-300">
                    <SmoothNumber
                      value={bepStats.todayNetContribution}
                      format={(n) => formatIDR(Math.round(n))}
                    />
                  </span>
                </div>
                <span className="text-slate-600 hidden sm:inline">/</span>
                <div>
                  <span className="block font-sans text-[10px] text-slate-400">Biaya tetap/hari</span>
                  <span className="font-semibold text-slate-200">{formatIDR(activeBranch.dailyFixedCost)}</span>
                </div>
              </div>
            </div>

            {/* Target Revenue Progress */}
            <div className="max-w-lg space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300">
                  Target omzet harian{' '}
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatIDR(activeBranch.dailyRevenueTarget)}
                  </span>
                </span>
                <span className="font-mono font-semibold text-amber-200 tabular-nums">
                  {bepStats.revPercent}%
                </span>
              </div>
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="kl-dash-bar-sheen relative h-full overflow-hidden rounded-full transition-all duration-600 ease-out"
                  style={{
                    width: `${Math.max(4, bepStats.revPercent)}%`,
                    background: isBepReached
                      ? 'linear-gradient(90deg, #10B981 0%, #6EE7B7 100%)'
                      : 'linear-gradient(90deg, #0EA5E9 0%, #34D399 75%, #FCD34D 100%)',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right: Minimalist BEP Radial Gauge */}
          <div className="flex items-center justify-between gap-4 lg:flex-col lg:items-end shrink-0">
            <div
              className={`relative flex h-32 w-32 sm:h-36 sm:w-36 items-center justify-center rounded-full border bg-[#0A1522]/75 p-2 transition-colors duration-500 ${
                isBepReached ? 'border-emerald-400/50' : 'border-white/12'
              }`}
            >
              <svg className="h-full w-full" viewBox="0 0 128 128" aria-hidden="true">
                <defs>
                  <linearGradient id="kl-bep-arc" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={isBepReached ? '#10B981' : '#38BDF8'} />
                    <stop offset="100%" stopColor="#34D399" />
                  </linearGradient>
                </defs>
                {dialTicks.map((deg) => (
                  <line
                    key={deg}
                    x1="64"
                    y1="3"
                    x2="64"
                    y2={deg % 90 === 0 ? '9' : '6'}
                    transform={`rotate(${deg} 64 64)`}
                    stroke={deg % 90 === 0 ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.12)'}
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                ))}
                <circle
                  cx="64"
                  cy="64"
                  r={dialR}
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth="6.5"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={dialR}
                  fill="none"
                  stroke="url(#kl-bep-arc)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={dialC}
                  strokeDashoffset={dialOffset}
                  transform="rotate(-90 64 64)"
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center text-center">
                <span className="font-mono text-2xl font-semibold text-white tabular-nums leading-none">
                  <SmoothNumber
                    value={bepStats.rawBepPercent}
                    format={(n) => `${Math.max(0, Math.round(n))}%`}
                  />
                </span>
                <span className="mt-1.5 text-[10px] font-medium text-slate-300">
                  {isBepReached ? 'Surplus' : 'dari BEP'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setFixedCostInput(activeBranch.dailyFixedCost);
                setRevTargetInput(activeBranch.dailyRevenueTarget);
                setIsTargetOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-white/[0.12] active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5 text-slate-300" />
              <span>Atur target</span>
            </button>
          </div>
        </div>

        {/* Interactive 3-Lever Scenario Strip */}
        <div className="relative z-10 border-t border-white/10 bg-[#0A1522]/75 px-6 py-4 sm:px-8">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 xl:flex-1 xl:max-w-3xl">
              {/* Lever 1: Extra Orders */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Simulasi order</span>
                  <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                    +{simOrders} ord
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  step={1}
                  value={simOrders}
                  aria-label="Tambah order simulasi"
                  onChange={(e) => setSimOrders(Number(e.target.value))}
                  className="kl-bep-slider w-full cursor-pointer"
                />
              </div>

              {/* Lever 2: Waste Reduction */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Pangkas waste</span>
                  <span className="font-mono font-semibold text-amber-200 tabular-nums">
                    {simWastePct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={75}
                  step={15}
                  value={simWastePct}
                  aria-label="Persentase pengurangan waste"
                  onChange={(e) => setSimWastePct(Number(e.target.value))}
                  className="kl-bep-slider kl-bep-slider-amber w-full cursor-pointer"
                />
              </div>

              {/* Lever 3: Avg Price Lift */}
              <div className="space-y-1.5">
                <span className="block text-[11px] text-slate-300">Kenaikan harga rata-rata</span>
                <div className="inline-grid w-full grid-cols-3 rounded-lg border border-white/12 bg-white/[0.05] p-0.5">
                  {([0, 2000, 5000] as const).map((lift) => {
                    const active = simPriceLift === lift;
                    return (
                      <button
                        key={lift}
                        type="button"
                        onClick={() => setSimPriceLift(lift)}
                        className={`rounded-md py-1 font-mono text-[10.5px] font-semibold transition cursor-pointer ${
                          active ? 'bg-white text-[#0F1D2E]' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {lift === 0 ? 'Normal' : `+${lift / 1000}rb`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isBepReached && bepStats.exactPresetOrders > 0 && (
                <button
                  type="button"
                  onClick={() => setSimOrders(bepStats.exactPresetOrders)}
                  className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-400/35 transition hover:bg-emerald-500/30 active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  Kejar 100% BEP (+{bepStats.exactPresetOrders} ord)
                </button>
              )}
              {bepStats.isSimulating && (
                <button
                  type="button"
                  onClick={() => {
                    setSimOrders(0);
                    setSimWastePct(0);
                    setSimPriceLift(0);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:bg-white/10 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Interactive Highlight Links */}
        <div className="relative z-10 grid grid-cols-1 divide-y divide-white/8 border-t border-white/10 bg-[#08121E]/80 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <button
            type="button"
            onClick={() => {
              if (menuAnalysis.topProfitItem) {
                setQuadrantFilter('Semua');
                setMatrixView('map');
                setSelectedMenuId(menuAnalysis.topProfitItem.id);
              }
              scrollTo(matrixSectionRef);
            }}
            className="group flex items-center justify-between gap-3 px-6 py-3.5 text-left transition hover:bg-white/[0.04] cursor-pointer"
          >
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Penyumbang profit tertinggi</p>
              <p className="truncate text-xs font-semibold text-white mt-0.5">
                {menuAnalysis.topProfitItem
                  ? `${menuAnalysis.topProfitItem.name} · ${formatIDR(menuAnalysis.topProfitItem.profit)}`
                  : 'Belum ada data menu'}
              </p>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-300" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (channelSummary.bestChannel) {
                setSelectedChannel(channelSummary.bestChannel.channel);
              }
              scrollTo(channelSectionRef);
            }}
            className="group flex items-center justify-between gap-3 px-6 py-3.5 text-left transition hover:bg-white/[0.04] cursor-pointer"
          >
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Channel paling efisien</p>
              <p className="truncate text-xs font-semibold text-white mt-0.5">
                {channelSummary.bestChannel
                  ? `${channelSummary.bestChannel.channel} · ${channelSummary.bestChannel.netPct}% bersih`
                  : '—'}
              </p>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-300" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (peakHours.busiest) {
                setIsTouring(false);
                setPinnedHour(peakHours.busiest.label);
              }
              scrollTo(peakSectionRef);
            }}
            className="group flex items-center justify-between gap-3 px-6 py-3.5 text-left transition hover:bg-white/[0.04] cursor-pointer"
          >
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Jam paling ramai</p>
              <p className="truncate text-xs font-semibold text-white mt-0.5">
                {peakHours.busiest
                  ? `Pukul ${peakHours.busiest.label} · ${peakHours.busiest.orders} order`
                  : '—'}
              </p>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amber-200" />
          </button>
        </div>
      </section>

      {/* 3. Four Minimalist, Expandable KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Food Cost */}
        <div
          style={{ animationDelay: '100ms' }}
          onPointerMove={handleSatinMove}
          className="kl-dash-in kl-dash-card kl-dash-satin flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Rasio Food Cost</span>
            <button
              type="button"
              onClick={() => setExpandedKpi((v) => (v === 'foodCost' ? null : 'foodCost'))}
              className="text-[11px] font-medium text-slate-500 transition hover:text-[#0F1D2E] cursor-pointer"
            >
              {expandedKpi === 'foodCost' ? 'Ringkas' : 'Rincian'}
            </button>
          </div>

          {expandedKpi === 'foodCost' ? (
            <div key="fc-open" className="kl-dash-swap mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between font-mono tabular-nums">
                <span className="font-sans text-slate-500">Total HPP</span>
                <span className="font-semibold text-slate-900">{formatIDR(operationalPulse.totalHpp)}</span>
              </div>
              <div className="flex items-center justify-between font-mono tabular-nums">
                <span className="font-sans text-slate-500">Total Omzet</span>
                <span className="font-semibold text-slate-900">{formatIDR(operationalPulse.totalRev)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                <span className="text-slate-500">Selisih target 38%</span>
                <span className={`font-mono font-semibold tabular-nums ${operationalPulse.foodCostRatio > 38 ? 'text-rose-700' : 'text-[#0F766E]'}`}>
                  {operationalPulse.foodCostRatio > 38 ? '+' : ''}
                  {(operationalPulse.foodCostRatio - 38).toFixed(1)}%
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('hpp')}
                className="inline-flex items-center gap-1 pt-0.5 font-semibold text-[#0F1D2E] hover:underline cursor-pointer"
              >
                <span>Buka Kalkulator HPP</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <div key="fc-closed" className="kl-dash-swap mt-3 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[28px] font-semibold tracking-[-0.03em] text-[#0F1D2E] tabular-nums leading-none">
                  <SmoothNumber value={operationalPulse.foodCostRatio} format={(n) => `${n.toFixed(1)}%`} />
                </span>
                <span className={`text-[11px] font-semibold ${fcStatus.text}`}>{fcStatus.label}</span>
              </div>
              <div className="relative pt-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${fcStatus.color}`}
                    style={{ width: `${Math.min(100, (operationalPulse.foodCostRatio / 65) * 100)}%` }}
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="absolute top-0 h-3.5 w-0.5 rounded bg-[#0F1D2E]/60"
                  style={{ left: `${(38 / 65) * 100}%` }}
                />
                <div className="mt-1.5 flex items-center justify-between text-[10.5px] font-mono text-slate-400 tabular-nums">
                  <span>0%</span>
                  <span className="text-slate-600 font-medium">target 38%</span>
                  <span>65%</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* KPI 2: Dapur & Meja (interactive architectural floorplan) */}
        <div
          style={{ animationDelay: '130ms' }}
          onPointerMove={handleSatinMove}
          onPointerLeave={() => setHoveredTableIdx(null)}
          className="kl-dash-in kl-dash-card kl-dash-satin flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Dapur &amp; Meja</span>
            <button
              type="button"
              onClick={() => onNavigate('kitchen')}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-500 transition hover:text-[#0F1D2E] cursor-pointer"
            >
              <span>KDS</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-mono text-[28px] font-semibold tracking-[-0.03em] text-[#0F1D2E] tabular-nums leading-none">
              <SmoothNumber value={operationalPulse.activeKitchenCount} />
            </span>
            <span className="text-xs text-slate-500">order aktif</span>
            {operationalPulse.urgentKitchen > 0 && (
              <span className="ml-auto text-[11px] font-semibold text-rose-700">
                {operationalPulse.urgentKitchen} prioritas
              </span>
            )}
          </div>

          <div className="mt-3 space-y-2">
            <div className="grid grid-cols-4 gap-1.5">
              {displayTables.map((t, idx) => {
                const occupied = t.status !== 'kosong';
                const hovered = hoveredTableIdx === idx;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onMouseEnter={() => setHoveredTableIdx(idx)}
                    onFocus={() => setHoveredTableIdx(idx)}
                    onClick={() => onNavigate('kitchen')}
                    className={`rounded-lg py-1 font-mono text-[10px] font-semibold transition-all duration-150 cursor-pointer ${
                      occupied
                        ? hovered
                          ? 'bg-emerald-700 text-white'
                          : 'bg-[#0F1D2E] text-white'
                        : hovered
                        ? 'border border-slate-400 bg-slate-100 text-slate-900'
                        : 'border border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    M{idx + 1}
                  </button>
                );
              })}
            </div>
            <p className="truncate text-[11px] text-slate-500 tabular-nums">
              {hoveredTable
                ? `${hoveredTable.number} (${hoveredTable.zone}) · ${getTableStatusText(hoveredTable.status)}${hoveredTable.guestName ? ` — ${hoveredTable.guestName}` : ''}`
                : `${operationalPulse.occupiedTables} dari ${operationalPulse.totalTables} meja terisi`}
            </p>
          </div>
        </div>

        {/* KPI 3: Food Waste */}
        <div
          style={{ animationDelay: '160ms' }}
          onPointerMove={handleSatinMove}
          className="kl-dash-in kl-dash-card kl-dash-satin flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Food Waste</span>
            <button
              type="button"
              onClick={() => setExpandedKpi((v) => (v === 'waste' ? null : 'waste'))}
              className="text-[11px] font-medium text-slate-500 transition hover:text-[#0F1D2E] cursor-pointer"
            >
              {expandedKpi === 'waste' ? 'Ringkas' : 'Rincian'}
            </button>
          </div>

          {expandedKpi === 'waste' ? (
            <div key="w-open" className="kl-dash-swap mt-3 space-y-2 text-[11px]">
              {operationalPulse.branchWaste.length > 0 ? (
                operationalPulse.branchWaste.slice(0, 2).map((log) => (
                  <div key={log.id} className="flex items-start justify-between gap-2 border-b border-slate-100 pb-1.5 last:border-b-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800">{log.productName}</p>
                      <p className="text-slate-500">
                        {log.qty} {log.unit} · {log.reason}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono font-semibold text-rose-700 tabular-nums">
                      {formatIDR(log.lossValue)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-slate-500">Belum ada catatan waste pada outlet ini.</p>
              )}
              <button
                type="button"
                onClick={() => onNavigate('inventory')}
                className="inline-flex items-center gap-1 pt-0.5 font-semibold text-[#0F1D2E] hover:underline cursor-pointer"
              >
                <span>Kelola catatan waste</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <div key="w-closed" className="kl-dash-swap mt-3 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl sm:text-[26px] font-semibold tracking-[-0.025em] text-[#0F1D2E] tabular-nums leading-none">
                  <SmoothNumber value={operationalPulse.totalWasteLoss} format={(n) => formatIDR(Math.round(n))} />
                </span>
                <Trash2 className="h-4 w-4 text-rose-500/80 shrink-0" />
              </div>
              <div className="space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-rose-500 transition-all duration-700"
                    style={{ width: `${Math.min(100, Math.max(6, operationalPulse.wasteRatioPct * 16))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                  <span className="font-mono font-medium text-rose-700">
                    {operationalPulse.wasteRatioPct.toFixed(1)}% omzet
                  </span>
                  <span>{operationalPulse.wasteCount} kejadian</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* KPI 4: Kesiapan Stok */}
        <button
          type="button"
          style={{ animationDelay: '190ms' }}
          onPointerMove={handleSatinMove}
          onClick={() => (hasCriticalStock ? scrollTo(restockSectionRef) : onNavigate('inventory'))}
          className="kl-dash-in kl-dash-card kl-dash-satin flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Kesiapan Stok</span>
            {hasCriticalStock ? (
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
            )}
          </div>

          <div className="mt-3 space-y-2.5">
            <div className="flex items-baseline gap-2">
              <span
                className={`font-mono text-[28px] font-semibold tracking-[-0.03em] tabular-nums leading-none ${
                  hasCriticalStock ? 'text-amber-700' : 'text-[#0F1D2E]'
                }`}
              >
                <SmoothNumber value={operationalPulse.criticalStock.length} />
              </span>
              <span className="text-xs text-slate-500">bahan kritis</span>
            </div>

            <p className={`text-[11px] font-medium truncate ${hasCriticalStock ? 'text-amber-700' : 'text-[#0F766E]'}`}>
              {hasCriticalStock
                ? operationalPulse.criticalStock
                    .slice(0, 2)
                    .map((i) => i.name)
                    .join(', ')
                : 'Semua bahan di atas batas minimum'}
            </p>
          </div>

          <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F1D2E]">
            <span>{hasCriticalStock ? 'Restok cepat di bawah' : 'Buka inventori'}</span>
            <ArrowRight className="h-3 w-3 text-slate-500" />
          </span>
        </button>
      </section>

      {/* 4. Analytics Bento Stage */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Menu Engineering Studio */}
        <div
          ref={matrixSectionRef}
          style={{ animationDelay: '220ms' }}
          className="kl-dash-in lg:col-span-7 flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white"
        >
          <div className="border-b border-slate-100 px-6 py-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold tracking-[-0.015em] text-[#0F1D2E]">
                  Menu Engineering Matrix
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Klik titik menu untuk menguji dampak kenaikan harga terhadap margin &amp; profit.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative inline-grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-0.5">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-[9px] bg-white shadow-sm transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      transform: matrixView === 'table' ? 'translateX(100%)' : 'translateX(0%)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setMatrixView('map')}
                    className={`relative z-10 inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      matrixView === 'map' ? 'text-[#0F1D2E]' : 'text-slate-500'
                    }`}
                  >
                    <LayoutGrid className="h-3 w-3" />
                    <span>Peta</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMatrixView('table')}
                    className={`relative z-10 inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      matrixView === 'table' ? 'text-[#0F1D2E]' : 'text-slate-500'
                    }`}
                  >
                    <List className="h-3 w-3" />
                    <span>Tabel</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('hpp')}
                  className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  HPP <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['Semua', 'Bintang', 'Laris Tipis', 'Potensial', 'Evaluasi'] as MenuQuadrant[]).map(
                  (q) => {
                    const active = quadrantFilter === q;
                    return (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setQuadrantFilter(q)}
                        onMouseEnter={() => q !== 'Semua' && setHoverQuadrant(q)}
                        onMouseLeave={() => setHoverQuadrant(null)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#0F1D2E] text-white'
                            : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                        }`}
                      >
                        {q !== 'Semua' && (
                          <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-300' : QUADRANT_META[q].dot}`} />
                        )}
                        <span>{q}</span>
                        <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                          {menuAnalysis.counts[q]}
                        </span>
                      </button>
                    );
                  }
                )}
              </div>

              {matrixView === 'map' && menuAnalysis.larisTipisIds.length > 0 && (
                <button
                  type="button"
                  onClick={applyBumpAllLarisTipis}
                  className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100 whitespace-nowrap cursor-pointer"
                >
                  Uji Laris Tipis +2rb
                </button>
              )}
            </div>
          </div>

          {matrixView === 'map' ? (
            <div key="matrix-map" className="kl-dash-swap flex flex-1 flex-col gap-5 p-6">
              {/* Calm Editorial Scatter Canvas */}
              <div
                onPointerMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
                  const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
                  setPlotCursor({ x, y });
                }}
                onPointerLeave={() => setPlotCursor(null)}
                className="relative h-72 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/40 select-none"
              >
                {/* Quadrant Washes */}
                <div
                  className="pointer-events-none absolute top-0 left-0 transition-opacity duration-200"
                  style={{ width: `${splitX}%`, height: `${100 - splitY}%`, backgroundColor: QUADRANT_META.Potensial.wash, opacity: hoverQuadrant && hoverQuadrant !== 'Potensial' ? 0.25 : 1 }}
                />
                <div
                  className="pointer-events-none absolute top-0 right-0 transition-opacity duration-200"
                  style={{ width: `${100 - splitX}%`, height: `${100 - splitY}%`, backgroundColor: QUADRANT_META.Bintang.wash, opacity: hoverQuadrant && hoverQuadrant !== 'Bintang' ? 0.25 : 1 }}
                />
                <div
                  className="pointer-events-none absolute bottom-0 left-0 transition-opacity duration-200"
                  style={{ width: `${splitX}%`, height: `${splitY}%`, backgroundColor: QUADRANT_META.Evaluasi.wash, opacity: hoverQuadrant && hoverQuadrant !== 'Evaluasi' ? 0.25 : 1 }}
                />
                <div
                  className="pointer-events-none absolute bottom-0 right-0 transition-opacity duration-200"
                  style={{ width: `${100 - splitX}%`, height: `${splitY}%`, backgroundColor: QUADRANT_META['Laris Tipis'].wash, opacity: hoverQuadrant && hoverQuadrant !== 'Laris Tipis' ? 0.25 : 1 }}
                />

                {/* Split Hairlines */}
                <div className="pointer-events-none absolute inset-y-0 border-l border-dashed border-slate-300" style={{ left: `${splitX}%` }} />
                <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-300" style={{ bottom: `${splitY}%` }} />

                {/* Subtle Pointer Crosshair */}
                {plotCursor && (
                  <>
                    <div className="pointer-events-none absolute inset-y-0 border-l border-slate-400/40" style={{ left: `${plotCursor.x}%` }} />
                    <div className="pointer-events-none absolute inset-x-0 border-t border-slate-400/40" style={{ top: `${plotCursor.y}%` }} />
                  </>
                )}

                {cursorReadout && (
                  <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-md border border-slate-200 bg-white/95 px-2.5 py-0.5 font-mono text-[10px] font-medium text-slate-700 shadow-sm tabular-nums">
                    {cursorReadout.qty} porsi · {cursorReadout.margin}% margin
                  </div>
                )}

                {/* Price Bump Ghost Trail SVG */}
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full">
                  {menuAnalysis.items
                    .filter((item) => item.bump !== 0)
                    .map((item) => {
                      const x = plotX(item.qty);
                      const y1 = 100 - plotY(item.baseMarginPct);
                      const y2 = 100 - plotY(item.marginPct);
                      return (
                        <g key={`ghost-${item.id}`}>
                          <line
                            x1={x}
                            y1={y1}
                            x2={x}
                            y2={y2}
                            stroke={item.bump > 0 ? '#059669' : '#BE123C'}
                            strokeWidth="0.9"
                            strokeDasharray="2 1.5"
                            vectorEffect="non-scaling-stroke"
                          />
                          <circle
                            cx={x}
                            cy={y1}
                            r="1.4"
                            fill="#ffffff"
                            stroke={item.bump > 0 ? '#059669' : '#BE123C'}
                            strokeWidth="0.7"
                            vectorEffect="non-scaling-stroke"
                          />
                        </g>
                      );
                    })}
                </svg>

                {/* Refined Quadrant Labels */}
                <span className={`pointer-events-none absolute left-3 top-3 rounded-md px-2 py-0.5 text-[10px] font-semibold ${QUADRANT_META.Potensial.labelClass}`}>
                  Potensial
                </span>
                <span className={`pointer-events-none absolute right-3 top-3 rounded-md px-2 py-0.5 text-[10px] font-semibold ${QUADRANT_META.Bintang.labelClass}`}>
                  Bintang
                </span>
                <span className={`pointer-events-none absolute left-3 bottom-3 rounded-md px-2 py-0.5 text-[10px] font-semibold ${QUADRANT_META.Evaluasi.labelClass}`}>
                  Evaluasi
                </span>
                <span className={`pointer-events-none absolute right-3 bottom-3 rounded-md px-2 py-0.5 text-[10px] font-semibold ${QUADRANT_META['Laris Tipis'].labelClass}`}>
                  Laris Tipis
                </span>

                <span className="pointer-events-none absolute left-1/2 bottom-2 -translate-x-1/2 font-mono text-[10px] text-slate-500 tabular-nums">
                  rata-rata {Math.round(menuAnalysis.avgQty)} porsi →
                </span>
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 -rotate-90 font-mono text-[10px] text-slate-500">
                  margin % →
                </span>

                {/* Interactive Dots */}
                {menuAnalysis.items.map((item) => {
                  const left = plotX(item.qty);
                  const bottom = plotY(item.marginPct);
                  const quadHoverMatch = !hoverQuadrant || item.quadrant === hoverQuadrant;
                  const isMatched = (quadrantFilter === 'Semua' || item.quadrant === quadrantFilter) && quadHoverMatch;
                  const isActive = activePlotItem?.id === item.id;
                  const meta = QUADRANT_META[item.quadrant];
                  const size = Math.min(24, Math.max(12, 11 + (item.profit / maxMenuProfit) * 13));

                  return (
                    <div
                      key={item.id}
                      style={{ left: `${left}%`, bottom: `${bottom}%` }}
                      className={`absolute -translate-x-1/2 translate-y-1/2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive ? 'z-30' : isMatched ? 'z-20' : 'z-10'
                      }`}
                    >
                      <button
                        type="button"
                        aria-label={item.name}
                        onMouseEnter={() => isMatched && setSelectedMenuId(item.id)}
                        onClick={() => {
                          if (!isMatched) setQuadrantFilter('Semua');
                          setSelectedMenuId(item.id);
                        }}
                        style={{ width: `${size}px`, height: `${size}px` }}
                        className={`rounded-full border-2 border-white shadow-sm transition-all duration-200 cursor-pointer ${meta.dot} ${
                          isActive
                            ? 'scale-125 ring-4 ring-[#0F1D2E]/15 shadow-md'
                            : isMatched
                            ? 'opacity-95 hover:scale-115'
                            : 'opacity-20 hover:opacity-70'
                        }`}
                      />
                      {(isActive || item.bump !== 0) && (
                        <span
                          className={`pointer-events-none absolute whitespace-nowrap rounded-md bg-[#0F1D2E] px-2 py-0.5 text-[10px] font-medium text-white shadow-md ${
                            left > 58
                              ? 'right-full mr-2.5 top-1/2 -translate-y-1/2'
                              : 'left-full ml-2.5 top-1/2 -translate-y-1/2'
                          }`}
                        >
                          {item.name.length > 22 ? `${item.name.slice(0, 22)}…` : item.name}
                          {item.bump !== 0 && (
                            <span className={`ml-1 font-mono ${item.bump > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                              {item.bump > 0 ? `+${item.bump / 1000}k` : `${item.bump / 1000}k`}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Clean Spotlight Menu Inspector */}
              {activePlotItem ? (
                <div
                  key={activePlotItem.id}
                  className="kl-dash-swap rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-bold text-[#0F1D2E]">
                          {activePlotItem.name}
                        </h3>
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${QUADRANT_META[activePlotItem.quadrant].badgeClass}`}>
                          {activePlotItem.quadrant}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{activePlotItem.advice}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustMenuPriceBump(activePlotItem.id, -2000)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-slate-700 transition hover:border-slate-400 active:scale-95 cursor-pointer"
                      >
                        -2rb
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustMenuPriceBump(activePlotItem.id, 2000)}
                        className="rounded-lg bg-[#0F1D2E] px-3 py-1.5 font-mono text-[11px] font-semibold text-white transition hover:bg-[#19304C] active:scale-95 cursor-pointer"
                      >
                        +2rb
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustMenuPriceBump(activePlotItem.id, 5000)}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100 active:scale-95 cursor-pointer"
                      >
                        +5rb
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-slate-200/80 pt-3 sm:grid-cols-4 font-mono tabular-nums">
                    <div>
                      <p className="font-sans text-[10.5px] text-slate-500">Harga jual</p>
                      <p className="text-xs font-semibold text-[#0F1D2E] mt-0.5">
                        {formatIDR(Math.max(1000, activePlotItem.basePrice + activePlotItem.bump))}
                      </p>
                    </div>
                    <div>
                      <p className="font-sans text-[10.5px] text-slate-500">HPP / porsi</p>
                      <p className="text-xs font-semibold text-slate-700 mt-0.5">
                        {formatIDR(activePlotItem.unitHpp)}
                      </p>
                    </div>
                    <div>
                      <p className="font-sans text-[10.5px] text-slate-500">Margin kotor</p>
                      <p className="text-xs font-semibold mt-0.5">
                        {activePlotItem.bump !== 0 && (
                          <span className="mr-1 font-normal text-slate-400 line-through">
                            {activePlotItem.baseMarginPct.toFixed(0)}%
                          </span>
                        )}
                        <span className={activePlotItem.bump > 0 ? 'text-[#0F766E]' : activePlotItem.bump < 0 ? 'text-rose-700' : 'text-[#0F1D2E]'}>
                          {activePlotItem.marginPct.toFixed(0)}%
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="font-sans text-[10.5px] text-slate-500">Total profit ({activePlotItem.qty} qty)</p>
                      <p className="text-xs font-semibold text-[#0F1D2E] mt-0.5">
                        <SmoothNumber value={activePlotItem.profit} format={(n) => formatIDR(Math.round(n))} />
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="py-6 text-center text-xs text-slate-500">
                  Belum ada data menu untuk ditampilkan.
                </p>
              )}
            </div>
          ) : (
            <div key="matrix-table" className="kl-dash-swap flex-1 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                    {([
                      { key: 'name', label: 'Menu & Status', align: 'text-left px-6' },
                      { key: 'qty', label: 'Terjual', align: 'text-right px-3' },
                      { key: 'marginPct', label: 'Margin', align: 'text-right px-3' },
                      { key: 'profit', label: 'Profit', align: 'text-right px-3' },
                    ] as const).map((col) => (
                      <th key={col.key} className={`py-3 ${col.align}`}>
                        <button
                          type="button"
                          onClick={() => handleSortHeader(col.key)}
                          className={`inline-flex items-center gap-1 transition hover:text-[#0F1D2E] cursor-pointer ${
                            col.align.includes('right') ? 'flex-row-reverse' : ''
                          }`}
                        >
                          <span>{col.label}</span>
                          {sortBy === col.key &&
                            (sortDir === 'desc' ? (
                              <ArrowDown className="h-3 w-3 text-[#0F1D2E]" />
                            ) : (
                              <ArrowUp className="h-3 w-3 text-[#0F1D2E]" />
                            ))}
                        </button>
                      </th>
                    ))}
                    <th className="px-6 py-3 text-right">Uji harga</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMenuMatrix.map((item) => {
                    const barPct = Math.round((item.profit / maxMenuProfit) * 100);
                    return (
                      <tr
                        key={item.id}
                        onClick={() => {
                          setSelectedMenuId(item.id);
                          setMatrixView('map');
                        }}
                        className="transition-colors hover:bg-slate-50 cursor-pointer"
                      >
                        <td className="px-6 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#0F1D2E]">{item.name}</span>
                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${QUADRANT_META[item.quadrant].badgeClass}`}>
                              {item.quadrant}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                          {formatNumber(item.qty)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono font-medium tabular-nums whitespace-nowrap">
                          <span className={item.marginPct >= 55 ? 'text-[#0F766E]' : item.marginPct >= 42 ? 'text-slate-800' : 'text-amber-700'}>
                            {item.marginPct.toFixed(0)}%
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-right whitespace-nowrap">
                          <div className="font-mono font-semibold text-[#0F1D2E] tabular-nums">
                            {formatIDR(item.profit)}
                          </div>
                          <div className="ml-auto mt-1 h-1 w-16 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#0F1D2E] transition-all duration-500"
                              style={{ width: `${Math.max(8, barPct)}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-6 py-3.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => adjustMenuPriceBump(item.id, item.bump >= 2000 ? -item.bump : 2000)}
                            className={`rounded-lg px-2.5 py-1 font-mono text-[10.5px] font-semibold transition cursor-pointer ${
                              item.bump > 0
                                ? 'bg-[#0F766E] text-white'
                                : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            {item.bump > 0 ? `+${item.bump / 1000}rb` : '+2rb'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {menuAnalysis.bumpedCount > 0 && (
            <div className="kl-dash-swap flex flex-wrap items-center justify-between gap-2 border-t border-emerald-100 bg-emerald-50/70 px-6 py-3 text-xs">
              <span className="text-emerald-900">
                Simulasi <strong className="font-mono">{menuAnalysis.bumpedCount}</strong> menu aktif · Estimasi perubahan profit{' '}
                <strong className={`font-mono tabular-nums ${menuAnalysis.totalBumpGain >= 0 ? 'text-[#0F766E]' : 'text-rose-700'}`}>
                  {menuAnalysis.totalBumpGain >= 0 ? '+' : ''}
                  {formatIDR(menuAnalysis.totalBumpGain)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setPriceBumpMap({})}
                className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset simulasi</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Realita Channel + Ritme Jam Ramai */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Channel Reality */}
          <div
            ref={channelSectionRef}
            style={{ animationDelay: '250ms' }}
            className="kl-dash-in rounded-2xl border border-slate-200/90 bg-white p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold tracking-[-0.015em] text-[#0F1D2E]">
                  Realita Channel
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Garis arsir = omzet kotor · solid = uang bersih masuk.
                </p>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <p className="font-sans text-[10px] font-medium text-slate-400">
                  {focusedChannelRow ? focusedChannelRow.channel : 'Efisiensi total'}
                </p>
                <p className="text-xl font-semibold text-[#0F1D2E] leading-tight">
                  <SmoothNumber value={activeChannelNetPct} format={(n) => `${Math.round(n)}%`} />
                </p>
              </div>
            </div>

            <div className="mt-4 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelSummary.rows} barGap={5}>
                  <defs>
                    <pattern id="kl-ch-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                      <rect width="6" height="6" fill="#F1F5F9" />
                      <line x1="0" y1="0" x2="0" y2="6" stroke="#CBD5E1" strokeWidth="2" />
                    </pattern>
                  </defs>
                  <CartesianGrid strokeDasharray="3 4" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="channel"
                    tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10.5, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={40}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip content={<ChannelTooltip />} cursor={{ fill: 'rgba(15, 29, 46, 0.035)' }} />
                  <Bar
                    dataKey="kotor"
                    stroke="#94A3B8"
                    strokeWidth={0.8}
                    radius={[5, 5, 0, 0]}
                    maxBarSize={26}
                    onClick={(d) => {
                      const ch = (d as { channel?: string })?.channel;
                      if (ch) setSelectedChannel((prev) => (prev === ch ? null : ch));
                    }}
                    className="cursor-pointer"
                  >
                    {channelSummary.rows.map((entry) => (
                      <Cell
                        key={`k-${entry.channel}`}
                        fill="url(#kl-ch-hatch)"
                        opacity={selectedChannel && selectedChannel !== entry.channel ? 0.3 : 1}
                      />
                    ))}
                  </Bar>
                  <Bar
                    dataKey="bersih"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={26}
                    onClick={(d) => {
                      const ch = (d as { channel?: string })?.channel;
                      if (ch) setSelectedChannel((prev) => (prev === ch ? null : ch));
                    }}
                    className="cursor-pointer"
                  >
                    {channelSummary.rows.map((entry) => (
                      <Cell
                        key={entry.channel}
                        fill={entry.color}
                        opacity={selectedChannel && selectedChannel !== entry.channel ? 0.3 : 1}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Channel Dossier */}
            <div
              key={focusedChannelRow?.channel ?? 'all'}
              className="kl-dash-swap mt-4 rounded-xl border border-slate-100 bg-slate-50/75 p-3.5 space-y-2.5"
            >
              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-rose-100">
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${activeChannelNetPct}%`,
                    backgroundColor: focusedChannelRow ? focusedChannelRow.color : '#047857',
                  }}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
                <div>
                  <span className="block font-sans text-[10px] text-slate-500">Omzet kotor</span>
                  <span className="font-semibold text-slate-800">
                    {formatIDR(focusedChannelRow ? focusedChannelRow.kotor : channelSummary.totalKotor)}
                  </span>
                </div>
                <div>
                  <span className="block font-sans text-[10px] text-slate-500">Komisi / MDR</span>
                  <span className="font-semibold text-rose-700">
                    -{formatIDR(focusedChannelRow ? focusedChannelRow.komisi : channelSummary.totalKomisi)}
                  </span>
                </div>
                <div>
                  <span className="block font-sans text-[10px] text-slate-500">Terima bersih</span>
                  <span className="font-semibold text-[#0F766E]">
                    {formatIDR(focusedChannelRow ? focusedChannelRow.bersih : channelSummary.totalBersih)}
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Channel Filter Chips */}
            <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
              {channelSummary.rows.map((r) => {
                const active = selectedChannel === r.channel;
                return (
                  <button
                    key={r.channel}
                    type="button"
                    onClick={() => setSelectedChannel((prev) => (prev === r.channel ? null : r.channel))}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-[#0F1D2E] bg-[#0F1D2E] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: active ? '#6EE7B7' : r.color }} />
                    <span>{r.channel}</span>
                    <span className={`font-mono tabular-nums ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                      {r.netPct}%
                    </span>
                  </button>
                );
              })}
              {selectedChannel && (
                <button
                  type="button"
                  onClick={() => setSelectedChannel(null)}
                  className="ml-auto text-[11px] font-medium text-slate-500 hover:text-[#0F1D2E] cursor-pointer"
                >
                  Semua
                </button>
              )}
            </div>
          </div>

          {/* Ritme Jam Ramai */}
          <div
            ref={peakSectionRef}
            style={{ animationDelay: '280ms' }}
            onMouseLeave={() => setHoveredHour(null)}
            className="kl-dash-in flex flex-1 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold tracking-[-0.015em] text-[#0F1D2E]">
                  Ritme Jam Ramai
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Pilih metrik atau putar tur untuk memantau distribusi harian.
                </p>
              </div>
              {activeHourSlot && (
                <div className="text-right font-mono tabular-nums shrink-0">
                  <p className="font-sans text-[10px] font-medium text-slate-400">
                    Jam {activeHourSlot.label}
                  </p>
                  <p className="text-xl font-semibold text-[#0F1D2E] leading-tight">
                    {activeHourSlot.sharePct}%
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                {([
                  { key: 'orders', label: 'Order' },
                  { key: 'bersih', label: 'Omzet' },
                  { key: 'grossProfit', label: 'Laba' },
                ] as const).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setHourMetric(tab.key)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap cursor-pointer ${
                      hourMetric === tab.key
                        ? 'bg-white text-[#0F1D2E] shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setIsTouring((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap cursor-pointer ${
                  isTouring
                    ? 'border-[#0F1D2E] bg-[#0F1D2E] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                {isTouring ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{isTouring ? 'Jeda' : 'Putar'}</span>
              </button>
            </div>

            {/* Smooth Spline Timeline */}
            <div className="relative mt-5 h-36">
              <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
                <defs>
                  <linearGradient id="kl-rhythm-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0F766E" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#0F766E" stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                <path d={peakHours.areaPath} fill="url(#kl-rhythm-area)" className="transition-all duration-500" />
                <path
                  d={peakHours.curvePath}
                  fill="none"
                  stroke="#0F766E"
                  strokeWidth="2"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  className="transition-all duration-500"
                />
                <path
                  d={peakHours.curvePath}
                  fill="none"
                  stroke="#5EEAD4"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  className="kl-dash-wave-glide"
                />
              </svg>

              <div className="relative z-10 grid h-full grid-cols-6 gap-2 items-end">
                {peakHours.slots.map((slot) => {
                  const isPeak = slot.metricValue > 0 && slot.metricValue === peakHours.maxMetric;
                  const isFocused = focusedHour === slot.label;
                  const isDimmed = focusedSlot !== null && !isFocused;
                  return (
                    <button
                      key={slot.label}
                      type="button"
                      onMouseEnter={() => {
                        setIsTouring(false);
                        setHoveredHour(slot.label);
                      }}
                      onClick={() => {
                        setIsTouring(false);
                        setPinnedHour((prev) => (prev === slot.label ? null : slot.label));
                      }}
                      aria-label={`Jam ${slot.label}`}
                      className={`relative flex h-full items-end justify-center transition-opacity duration-200 cursor-pointer ${
                        isDimmed ? 'opacity-35' : 'opacity-100'
                      }`}
                    >
                      <div
                        style={{ height: `${slot.heightPct}%` }}
                        className={`relative w-full rounded-t-xl transition-all duration-500 ${
                          isPeak
                            ? 'bg-gradient-to-t from-[#0F1D2E] to-[#0F766E]'
                            : isFocused
                            ? 'bg-[#0F1D2E]/85'
                            : 'bg-slate-200/80 hover:bg-slate-300/80'
                        }`}
                      >
                        <span
                          className={`absolute left-1/2 -top-1.5 h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-white transition-transform duration-200 ${
                            isPeak ? 'bg-emerald-500 scale-110' : isFocused ? 'bg-sky-500 scale-125' : 'bg-teal-700'
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2 grid grid-cols-6 gap-2 border-t border-slate-100 pt-2">
              {peakHours.slots.map((slot) => {
                const isPeak = slot.metricValue > 0 && slot.metricValue === peakHours.maxMetric;
                const isFocused = focusedHour === slot.label;
                const SlotIcon = getSlotIcon(slot.min, isPeak);
                return (
                  <button
                    key={slot.label}
                    type="button"
                    onMouseEnter={() => {
                      setIsTouring(false);
                      setHoveredHour(slot.label);
                    }}
                    onClick={() => {
                      setIsTouring(false);
                      setPinnedHour((prev) => (prev === slot.label ? null : slot.label));
                    }}
                    className="flex flex-col items-center gap-0.5 cursor-pointer"
                  >
                    <SlotIcon className={`h-3.5 w-3.5 ${isPeak ? 'text-[#0F766E]' : isFocused ? 'text-[#0F1D2E]' : 'text-slate-400'}`} />
                    <span className={`font-mono text-[10.5px] tabular-nums ${isPeak || isFocused ? 'font-semibold text-[#0F1D2E]' : 'text-slate-500'}`}>
                      {slot.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Slot Dossier */}
            {activeHourSlot && (
              <div
                key={`${activeHourSlot.label}-${hourMetric}`}
                className="kl-dash-swap mt-4 rounded-xl border border-slate-100 bg-slate-50/75 p-3.5 text-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${activeHourSlot.badgeClass}`}>
                      {activeHourSlot.statusLabel}
                    </span>
                    <span className="font-semibold text-[#0F1D2E]">Jam {activeHourSlot.label}</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {activeHourSlot.orders} ord · {activeHourSlot.totalQty} porsi
                  </span>
                </div>

                {/* Hoverable Channel Mix Bar */}
                {activeHourSlot.channelBreakdown.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                      {activeHourSlot.channelBreakdown.map((ch) => {
                        const dimmed = hoveredMixChannel !== null && hoveredMixChannel !== ch.channel;
                        return (
                          <div
                            key={ch.channel}
                            onMouseEnter={() => setHoveredMixChannel(ch.channel)}
                            onMouseLeave={() => setHoveredMixChannel(null)}
                            style={{
                              width: `${activeHourSlot.omzet > 0 ? (ch.omzet / activeHourSlot.omzet) * 100 : 0}%`,
                              backgroundColor: ch.color,
                              opacity: dimmed ? 0.35 : 1,
                            }}
                            className="h-full transition-all duration-300 cursor-pointer"
                          />
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-slate-600">
                      {activeHourSlot.channelBreakdown.map((ch) => (
                        <button
                          key={ch.channel}
                          type="button"
                          onMouseEnter={() => setHoveredMixChannel(ch.channel)}
                          onMouseLeave={() => setHoveredMixChannel(null)}
                          className={`inline-flex items-center gap-1 transition cursor-pointer ${
                            hoveredMixChannel === ch.channel ? 'font-semibold text-[#0F1D2E]' : ''
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ch.color }} />
                          <span>{ch.channel}</span>
                          <span className="font-mono tabular-nums">{ch.pct}%</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 border-t border-slate-200/70 pt-2.5 text-[11px]">
                  <div className="min-w-0">
                    <span className="block text-[10px] text-slate-400">Menu terlaris</span>
                    <span className="block truncate font-semibold text-[#0F1D2E]">
                      {activeHourSlot.topMenu ? activeHourSlot.topMenu.name : '—'}
                    </span>
                  </div>
                  <div className="min-w-0 font-mono tabular-nums">
                    <span className="block font-sans text-[10px] text-slate-400">Avg / order</span>
                    <span className="block truncate font-semibold text-[#0F1D2E]">
                      {activeHourSlot.avgOrder > 0 ? formatIDR(activeHourSlot.avgOrder) : '—'}
                    </span>
                  </div>
                  <div className="min-w-0 font-mono tabular-nums">
                    <span className="block font-sans text-[10px] text-slate-400">Laba kotor</span>
                    <span className={`block truncate font-semibold ${activeHourSlot.grossProfit >= 0 ? 'text-[#0F766E]' : 'text-rose-700'}`}>
                      {activeHourSlot.orders > 0 ? formatIDR(activeHourSlot.grossProfit) : '—'}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-600 leading-relaxed">{activeHourSlot.shiftAdvice}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. Calm Quick-Restock Tray */}
      {hasCriticalStock && (
        <section
          ref={restockSectionRef}
          style={{ animationDelay: '310ms' }}
          className="kl-dash-in overflow-hidden rounded-2xl border border-slate-200/90 bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200/80">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-sm font-bold text-[#0F1D2E]">
                  Restok Cepat ({operationalPulse.criticalStock.length} bahan di bawah batas)
                </h2>
                <p className="text-xs text-slate-500">
                  Klik untuk menambah +10 unit dan langsung memperbarui pencatatan stok.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              Semua inventori →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {operationalPulse.criticalStock.map((item) => {
              const currentStock = item.stock ?? 0;
              const ratio = Math.min(100, Math.max(6, (currentStock / Math.max(1, item.minThreshold)) * 100));
              const done = Boolean(restockedIds[item.id]);

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 text-xs transition hover:border-slate-300"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-[#0F1D2E]">{item.name}</p>
                    <div className="mt-2 flex items-center gap-2.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${ratio <= 35 ? 'bg-rose-500' : 'bg-amber-500'}`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                      <span className="shrink-0 font-mono text-[10.5px] font-medium text-slate-600 tabular-nums">
                        {currentStock}/{item.minThreshold} {item.unit}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickRestock(item)}
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold transition active:scale-95 whitespace-nowrap cursor-pointer ${
                      done
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#0F1D2E] text-white hover:bg-[#19304C]'
                    }`}
                  >
                    {done ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        Selesai
                      </span>
                    ) : (
                      `+10 ${item.unit}`
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Modal: Atur Biaya BEP & Target */}
      <Modal
        open={isTargetOpen}
        onClose={() => setIsTargetOpen(false)}
        title={`Target & Biaya Tetap Harian · ${activeBranch.name}`}
        subtitle="Dipakai untuk menghitung kapan bisnis Anda mencapai titik impas (BEP) setiap hari."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateBranchTargets(
              activeBranch.id,
              Math.max(50000, fixedCostInput),
              Math.max(100000, revTargetInput)
            );
            setIsTargetOpen(false);
          }}
          className="space-y-4 text-xs"
        >
          <div>
            <label className="mb-1 block font-semibold text-[#0F1D2E]">
              Biaya Tetap Operasional per Hari (Sewa + Gaji + Listrik/Gas)
            </label>
            <input
              type="number"
              min={0}
              step={10000}
              value={fixedCostInput}
              onChange={(e) => setFixedCostInput(Number(e.target.value) || 0)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[#0F1D2E] tabular-nums focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#0F1D2E]">
              Target Omzet Harian (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={50000}
              value={revTargetInput}
              onChange={(e) => setRevTargetInput(Number(e.target.value) || 0)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[#0F1D2E] tabular-nums focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsTargetOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0F1D2E] px-4 py-2 font-semibold text-white transition hover:bg-[#19304C] cursor-pointer"
            >
              Simpan Target
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
