import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  ChefHat,
  Clock,
  Flame,
  LayoutGrid,
  List,
  Moon,
  Percent,
  Plus,
  RotateCcw,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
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
import { ModuleId } from '../types';
import { formatIDR, formatNumber } from '../utils/format';
import { Modal } from '../components/Modal';

interface OverviewModuleProps {
  onNavigate: (mod: ModuleId) => void;
}

type MenuQuadrant = 'Semua' | 'Bintang' | 'Laris Tipis' | 'Potensial' | 'Evaluasi';
type SortKey = 'profit' | 'marginPct' | 'qty';
type MatrixView = 'map' | 'table';

interface ChannelRow {
  channel: string;
  kotor: number;
  bersih: number;
  komisi: number;
  netPct: number;
  color: string;
}

interface ChannelTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: ChannelRow }>;
}

// Semua warna kuadran ditarik langsung dari palet sidebar KasirLoka
const QUADRANT_META: Record<
  Exclude<MenuQuadrant, 'Semua'>,
  { dot: string; pill: string; wash: string }
> = {
  Bintang: {
    dot: 'bg-[#10B981]',
    pill: 'bg-[#059669] text-white',
    wash: 'rgba(16, 185, 129, 0.10)',
  },
  Potensial: {
    dot: 'bg-[#0EA5E9]',
    pill: 'bg-[#0284C7] text-white',
    wash: 'rgba(14, 165, 233, 0.10)',
  },
  'Laris Tipis': {
    dot: 'bg-[#EAB308]',
    pill: 'bg-[#CA8A04] text-white',
    wash: 'rgba(234, 179, 8, 0.11)',
  },
  Evaluasi: {
    dot: 'bg-[#E11D48]',
    pill: 'bg-[#E11D48] text-white',
    wash: 'rgba(225, 29, 72, 0.08)',
  },
};

function getChannelColor(channel: string): string {
  const key = channel.toLowerCase();
  if (key.includes('shopee')) return '#CA8A04'; // warm gold senada ujung bar BEP sidebar
  if (key.includes('gofood') || key.includes('go food')) return '#059669'; // emerald
  if (key.includes('grab')) return '#0891B2'; // cyan-teal
  if (key.includes('tiktok') || key.includes('tokopedia')) return '#0284C7'; // sky
  return '#14263E'; // navy sidebar
}

function getSlotIcon(minHour: number, isPeak: boolean) {
  if (isPeak) return Flame;
  if (minHour < 11) return Sunrise;
  if (minHour < 17) return Sun;
  if (minHour < 20) return Sunset;
  return Moon;
}

function SmoothNumber({
  value,
  duration = 560,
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
    <div className="rounded-xl border border-[#34D399]/30 bg-[#102135]/95 px-3.5 py-2.5 text-[11px] text-white shadow-2xl backdrop-blur-sm">
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-white/15 pb-1">
        <span className="inline-flex items-center gap-1.5 font-bold">
          <span
            className="h-2.5 w-2.5 rounded-full ring-1 ring-white/40"
            style={{ backgroundColor: row.color }}
          />
          {row.channel}
        </span>
        <span className="font-mono text-[10.5px] font-bold text-[#34D399] tabular-nums">
          {row.netPct}% bersih
        </span>
      </div>
      <div className="space-y-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-5 text-slate-200">
          <span>Omzet Kotor</span>
          <span>{formatIDR(row.kotor)}</span>
        </div>
        <div className="flex items-center justify-between gap-5 text-[#FDA4AF]">
          <span>Komisi / MDR</span>
          <span>-{formatIDR(row.komisi)}</span>
        </div>
        <div className="flex items-center justify-between gap-5 border-t border-white/15 pt-1 font-bold text-white">
          <span>Terima Bersih</span>
          <span>{formatIDR(row.bersih)}</span>
        </div>
      </div>
    </div>
  );
}

export function OverviewModule({ onNavigate }: OverviewModuleProps) {
  const { state, activeBranch, updateBranchTargets, adjustStock } = useBusiness();
  const [quadrantFilter, setQuadrantFilter] = useState<MenuQuadrant>('Semua');
  const [matrixView, setMatrixView] = useState<MatrixView>('map');
  const [sortBy, setSortBy] = useState<SortKey>('profit');
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null);
  const [hoveredHour, setHoveredHour] = useState<string | null>(null);
  const [pinnedHour, setPinnedHour] = useState<string | null>(null);
  const [simOrders, setSimOrders] = useState(0);
  const [simWasteCut, setSimWasteCut] = useState(false);
  const [priceBumpMap, setPriceBumpMap] = useState<Record<string, number>>({});
  const [restockedIds, setRestockedIds] = useState<Record<string, boolean>>({});
  const [isTargetOpen, setIsTargetOpen] = useState(false);
  const [fixedCostInput, setFixedCostInput] = useState(activeBranch.dailyFixedCost);
  const [revTargetInput, setRevTargetInput] = useState(activeBranch.dailyRevenueTarget);

  const branchSales = useMemo(
    () => state.sales.filter((s) => s.branchId === activeBranch.id),
    [state.sales, activeBranch.id]
  );

  // Penjualan hari ini (fallback ke 2026-12-17 untuk kontinuitas data demo)
  const todaySales = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const liveToday = branchSales.filter((s) => s.date.startsWith(todayStr));
    if (liveToday.length > 0) return liveToday;
    return branchSales.filter((s) => s.date.startsWith('2026-12-17'));
  }, [branchSales]);

  // Food Cost, KDS, Waste, Critical Stock
  const operationalPulse = useMemo(() => {
    const totalRev = branchSales.reduce((s, t) => s + t.total, 0);
    const totalHpp = branchSales.reduce((s, t) => s + t.totalHpp, 0);
    const foodCostRatio = totalRev > 0 ? (totalHpp / totalRev) * 100 : 0;

    const activeKitchen = state.kitchenTickets.filter(
      (k) => k.branchId === activeBranch.id && k.status !== 'selesai'
    );
    const urgentKitchen = activeKitchen.filter((k) => k.priority === 'rush').length;

    const branchWaste = state.wasteLogs.filter((w) => w.branchId === activeBranch.id);
    const totalWasteLoss = branchWaste.reduce((s, w) => s + w.lossValue, 0);
    const wasteRatioPct = totalRev > 0 ? (totalWasteLoss / totalRev) * 100 : 0;

    const occupiedTables = state.tables.filter((t) => t.status !== 'kosong').length;

    const criticalStock = state.products.filter(
      (p) => p.stock !== null && p.stock <= p.minThreshold
    );

    return {
      foodCostRatio,
      activeKitchenCount: activeKitchen.length,
      urgentKitchen,
      totalWasteLoss,
      wasteCount: branchWaste.length,
      wasteRatioPct,
      occupiedTables,
      totalTables: state.tables.length,
      criticalStock,
    };
  }, [
    branchSales,
    state.kitchenTickets,
    state.wasteLogs,
    state.tables,
    state.products,
    activeBranch.id,
  ]);

  // BEP Harian & Simulasi
  const bepStats = useMemo(() => {
    const baseRevenue = todaySales.reduce((s, t) => s + t.total, 0);
    const baseHpp = todaySales.reduce((s, t) => s + t.totalHpp, 0);
    const baseFees = todaySales.reduce((s, t) => s + t.channelFee, 0);
    const baseNetContribution = baseRevenue - baseHpp - baseFees;

    const avgRevenuePerOrder =
      todaySales.length > 0 ? Math.round(baseRevenue / todaySales.length) : 85000;
    const avgContributionPerOrder =
      todaySales.length > 0
        ? Math.max(15000, Math.round(baseNetContribution / todaySales.length))
        : 45000;

    const wasteBonus = simWasteCut ? Math.round(operationalPulse.totalWasteLoss * 0.5) : 0;
    const simRevenue = baseRevenue + simOrders * avgRevenuePerOrder;
    const simContribution =
      baseNetContribution + simOrders * avgContributionPerOrder + wasteBonus;

    const fixedCost = Math.max(1, activeBranch.dailyFixedCost);
    const rawBepPercent = Math.round((simContribution / fixedCost) * 100);
    const bepPercent = Math.min(100, Math.max(0, rawBepPercent));
    const remainingToBep = Math.max(0, fixedCost - simContribution);
    const surplusAfterBep = Math.max(0, simContribution - fixedCost);
    const ordersNeededForBep =
      remainingToBep > 0 ? Math.ceil(remainingToBep / avgContributionPerOrder) : 0;

    const revPercent = Math.min(
      100,
      Math.round((simRevenue / Math.max(1, activeBranch.dailyRevenueTarget)) * 100)
    );

    return {
      todayRevenue: simRevenue,
      todayNetContribution: simContribution,
      bepPercent,
      rawBepPercent,
      remainingToBep,
      surplusAfterBep,
      ordersNeededForBep,
      revPercent,
      txCount: todaySales.length + simOrders,
      wasteBonus,
      isSimulating: simOrders > 0 || simWasteCut,
    };
  }, [todaySales, activeBranch, simOrders, simWasteCut, operationalPulse.totalWasteLoss]);

  // Menu Engineering Matrix (+ simulasi kenaikan harga Rp 2rb)
  const menuAnalysis = useMemo(() => {
    const statsMap: Record<
      string,
      {
        id: string;
        name: string;
        category: string;
        qty: number;
        revenue: number;
        profit: number;
        marginPct: number;
        bump: number;
        bumpGain: number;
      }
    > = {};

    state.products
      .filter((p) => p.type === 'menu')
      .forEach((p) => {
        const bump = priceBumpMap[p.id] ?? 0;
        const adjPrice = p.price + bump;
        statsMap[p.id] = {
          id: p.id,
          name: p.name,
          category: p.category,
          qty: 0,
          revenue: 0,
          profit: 0,
          marginPct: adjPrice > 0 ? ((adjPrice - p.hpp) / adjPrice) * 100 : 0,
          bump,
          bumpGain: 0,
        };
      });

    branchSales.forEach((tx) => {
      tx.items.forEach((item) => {
        const bump = priceBumpMap[item.productId] ?? 0;
        const adjPrice = item.unitPrice + bump;
        if (!statsMap[item.productId]) {
          statsMap[item.productId] = {
            id: item.productId,
            name: item.productName,
            category: 'Menu',
            qty: 0,
            revenue: 0,
            profit: 0,
            marginPct: adjPrice > 0 ? ((adjPrice - item.unitHpp) / adjPrice) * 100 : 0,
            bump,
            bumpGain: 0,
          };
        }
        statsMap[item.productId].qty += item.qty;
        statsMap[item.productId].revenue += item.qty * adjPrice;
        statsMap[item.productId].profit += item.qty * (adjPrice - item.unitHpp);
        statsMap[item.productId].bumpGain += item.qty * bump;
      });
    });

    const list = Object.values(statsMap);
    const avgQty = list.reduce((s, i) => s + i.qty, 0) / Math.max(1, list.length);
    const avgMargin = list.reduce((s, i) => s + i.marginPct, 0) / Math.max(1, list.length);
    const totalBumpGain = list.reduce((s, i) => s + i.bumpGain, 0);
    const bumpedCount = list.filter((i) => i.bump > 0).length;

    const items = list.map((item) => {
      const highPop = item.qty >= avgQty;
      const highMargin = item.marginPct >= avgMargin;
      let quadrant: Exclude<MenuQuadrant, 'Semua'>;
      let advice: string;
      if (highPop && highMargin) {
        quadrant = 'Bintang';
        advice = 'Pertahankan rasa & jadikan foto sampul utama.';
      } else if (highPop && !highMargin) {
        quadrant = 'Laris Tipis';
        advice = 'Coba naikkan harga tipis atau bundling minuman.';
      } else if (!highPop && highMargin) {
        quadrant = 'Potensial';
        advice = 'Dorong lewat rekomendasi kasir & promo paket.';
      } else {
        quadrant = 'Evaluasi';
        advice = 'Tinjau porsi bahan atau rotasi menu baru.';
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
    const maxQty = Math.max(10, ...items.map((i) => i.qty));
    const minMargin = items.length ? Math.min(...items.map((i) => i.marginPct)) : 20;
    const maxMargin = items.length ? Math.max(...items.map((i) => i.marginPct)) : 70;
    const yMin = Math.max(0, Math.floor((minMargin - 8) / 5) * 5);
    const yMax = Math.max(yMin + 20, Math.min(100, Math.ceil((maxMargin + 10) / 5) * 5));

    return {
      items,
      counts,
      topProfitItem,
      avgQty,
      avgMargin,
      maxQty,
      yMin,
      yMax,
      totalBumpGain,
      bumpedCount,
    };
  }, [state.products, branchSales, priceBumpMap]);

  const filteredMenuMatrix = useMemo(() => {
    const base =
      quadrantFilter === 'Semua'
        ? menuAnalysis.items
        : menuAnalysis.items.filter((m) => m.quadrant === quadrantFilter);
    return [...base].sort((a, b) => b[sortBy] - a[sortBy]);
  }, [menuAnalysis.items, quadrantFilter, sortBy]);

  const maxMenuProfit = useMemo(
    () => Math.max(1, ...menuAnalysis.items.map((m) => m.profit)),
    [menuAnalysis.items]
  );

  const activePlotItem = useMemo(() => {
    if (selectedMenuId) {
      const found = filteredMenuMatrix.find((i) => i.id === selectedMenuId);
      if (found) return found;
    }
    return filteredMenuMatrix[0] ?? menuAnalysis.topProfitItem ?? null;
  }, [selectedMenuId, filteredMenuMatrix, menuAnalysis.topProfitItem]);

  // Channel Gross vs Net
  const channelSummary = useMemo(() => {
    const map: Record<string, { channel: string; kotor: number; bersih: number; komisi: number }> =
      {};
    let totalKotor = 0;
    let totalBersih = 0;
    let totalKomisi = 0;

    branchSales.forEach((tx) => {
      if (!map[tx.channel]) {
        map[tx.channel] = { channel: tx.channel, kotor: 0, bersih: 0, komisi: 0 };
      }
      const bersih = Math.max(0, tx.total - tx.channelFee);
      map[tx.channel].kotor += tx.total;
      map[tx.channel].komisi += tx.channelFee;
      map[tx.channel].bersih += bersih;
      totalKotor += tx.total;
      totalBersih += bersih;
      totalKomisi += tx.channelFee;
    });

    const rows: ChannelRow[] = Object.values(map)
      .map((r) => ({
        ...r,
        netPct: r.kotor > 0 ? Math.round((r.bersih / r.kotor) * 100) : 100,
        color: getChannelColor(r.channel),
      }))
      .sort((a, b) => b.kotor - a.kotor);

    const bestChannel = [...rows].sort((a, b) => b.netPct - a.netPct)[0] ?? null;
    const netRate = totalKotor > 0 ? Math.round((totalBersih / totalKotor) * 100) : 100;
    return { rows, totalKotor, totalBersih, totalKomisi, netRate, bestChannel };
  }, [branchSales]);

  // Peak Hours Distribution + Financial Reality + Menu & Channel Breakdown
  const peakHours = useMemo(() => {
    const slots = [
      {
        label: '09–11',
        min: 9,
        max: 11,
        orders: 0,
        omzet: 0,
        komisi: 0,
        hpp: 0,
        totalQty: 0,
        channels: {} as Record<string, { orders: number; omzet: number }>,
        menus: {} as Record<string, { name: string; qty: number }>,
      },
      {
        label: '11–13',
        min: 11,
        max: 13,
        orders: 0,
        omzet: 0,
        komisi: 0,
        hpp: 0,
        totalQty: 0,
        channels: {} as Record<string, { orders: number; omzet: number }>,
        menus: {} as Record<string, { name: string; qty: number }>,
      },
      {
        label: '13–15',
        min: 13,
        max: 15,
        orders: 0,
        omzet: 0,
        komisi: 0,
        hpp: 0,
        totalQty: 0,
        channels: {} as Record<string, { orders: number; omzet: number }>,
        menus: {} as Record<string, { name: string; qty: number }>,
      },
      {
        label: '15–17',
        min: 15,
        max: 17,
        orders: 0,
        omzet: 0,
        komisi: 0,
        hpp: 0,
        totalQty: 0,
        channels: {} as Record<string, { orders: number; omzet: number }>,
        menus: {} as Record<string, { name: string; qty: number }>,
      },
      {
        label: '17–20',
        min: 17,
        max: 20,
        orders: 0,
        omzet: 0,
        komisi: 0,
        hpp: 0,
        totalQty: 0,
        channels: {} as Record<string, { orders: number; omzet: number }>,
        menus: {} as Record<string, { name: string; qty: number }>,
      },
      {
        label: '20–22',
        min: 20,
        max: 23,
        orders: 0,
        omzet: 0,
        komisi: 0,
        hpp: 0,
        totalQty: 0,
        channels: {} as Record<string, { orders: number; omzet: number }>,
        menus: {} as Record<string, { name: string; qty: number }>,
      },
    ];

    branchSales.forEach((tx) => {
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

    const totalOrdersSum = slots.reduce((s, x) => s + x.orders, 0);
    const totalOrders = Math.max(1, totalOrdersSum);
    const avgOrdersPerSlot = totalOrdersSum / slots.length;
    const maxOrders = Math.max(1, ...slots.map((s) => s.orders));

    const enriched = slots.map((slot) => {
      const bersih = Math.max(0, slot.omzet - slot.komisi);
      const netPct = slot.omzet > 0 ? Math.round((bersih / slot.omzet) * 100) : null;
      const grossProfit = bersih - slot.hpp;
      const avgOrder = slot.orders > 0 ? Math.round(slot.omzet / slot.orders) : 0;
      const sharePct = Math.round((slot.orders / totalOrders) * 100);
      const vsAvgPct =
        avgOrdersPerSlot > 0
          ? Math.round(((slot.orders - avgOrdersPerSlot) / avgOrdersPerSlot) * 100)
          : 0;
      const ratio = slot.orders / maxOrders;
      const heightPct = Math.max(14, Math.round(ratio * 70));

      const channelBreakdown = Object.entries(slot.channels)
        .map(([channel, data]) => ({
          channel,
          orders: data.orders,
          omzet: data.omzet,
          pct: slot.omzet > 0 ? Math.round((data.omzet / slot.omzet) * 100) : 0,
          color: getChannelColor(channel),
        }))
        .sort((a, b) => b.omzet - a.omzet);

      const topChannel = channelBreakdown[0]?.channel ?? '—';
      const topMenu = Object.values(slot.menus).sort((a, b) => b.qty - a.qty)[0] ?? null;

      let statusLabel: 'Puncak' | 'Ramai' | 'Sedang' | 'Santai';
      let statusColor: string;
      let statusBadgeClass: string;
      let shiftAdvice: string;

      if (slot.orders === 0) {
        statusLabel = 'Santai';
        statusColor = '#CBD5E1';
        statusBadgeClass = 'bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]';
        shiftAdvice =
          'Belum ada transaksi — cocok untuk promo Happy Hour atau cicil prep dapur.';
      } else if (slot.orders === maxOrders) {
        statusLabel = 'Puncak';
        statusColor = '#34D399';
        statusBadgeClass = 'bg-[#059669] text-white';
        shiftAdvice = topMenu
          ? `Siapkan ekstra stok ${topMenu.name} & buka jalur kasir penuh.`
          : 'Maksimalkan kru dapur & buka jalur kasir penuh.';
      } else if (ratio >= 0.6) {
        statusLabel = 'Ramai';
        statusColor = '#38BDF8';
        statusBadgeClass = 'bg-[#0284C7] text-white';
        shiftAdvice = `Dominasi order ${topChannel} — jaga kecepatan saji & kemasan.`;
      } else if (ratio >= 0.35) {
        statusLabel = 'Sedang';
        statusColor = '#FDE047';
        statusBadgeClass = 'bg-[#FEF9C3] text-[#854D0E] border border-[#EAB308]/45';
        shiftAdvice =
          netPct !== null && netPct < 88
            ? `Mayoritas lewat ${topChannel} (potongan ${100 - netPct}%) — dorong order langsung.`
            : 'Ritme stabil — pas untuk bundling minuman & upsell kasir.';
      } else {
        statusLabel = 'Santai';
        statusColor = '#CBD5E1';
        statusBadgeClass = 'bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1]';
        shiftAdvice =
          'Ideal untuk restok bahan, cek HPP, & aktifkan promo pengisi jam sepi.';
      }

      return {
        ...slot,
        bersih,
        netPct,
        grossProfit,
        heightPct,
        channelBreakdown,
        topChannel,
        topMenu,
        avgOrder,
        sharePct,
        vsAvgPct,
        statusLabel,
        statusColor,
        statusBadgeClass,
        shiftAdvice,
      };
    });

    const busiest = [...enriched].sort((a, b) => b.orders - a.orders)[0];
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

    return { slots: enriched, maxOrders, totalOrders, busiest, quietest, curvePath, areaPath };
  }, [branchSales]);

  const focusedHour = hoveredHour ?? pinnedHour;
  const focusedSlot = focusedHour
    ? peakHours.slots.find((s) => s.label === focusedHour) ?? null
    : null;
  const focusedIdx = focusedSlot
    ? peakHours.slots.findIndex((s) => s.label === focusedSlot.label)
    : -1;
  const activeHourSlot = focusedSlot ?? peakHours.busiest;

  const sortCycle: { key: SortKey; label: string }[] = [
    { key: 'profit', label: 'Profit' },
    { key: 'marginPct', label: 'Margin' },
    { key: 'qty', label: 'Terjual' },
  ];
  const currentSortLabel = sortCycle.find((s) => s.key === sortBy)?.label ?? 'Profit';

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--hx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--hy', `${e.clientY - rect.top}px`);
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

  const togglePriceBump = (id: string) => {
    setPriceBumpMap((prev) => ({
      ...prev,
      [id]: (prev[id] ?? 0) >= 2000 ? 0 : 2000,
    }));
  };

  // Koordinat scatter plot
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

  // Compass Dial BEP
  const dialR = 50;
  const dialC = 2 * Math.PI * dialR;
  const dialOffset = dialC * (1 - bepStats.bepPercent / 100);
  const dialTicks = Array.from({ length: 24 }, (_, i) => i * 15);

  // Half-Circle Food Cost Arc
  const fcMax = 65;
  const fcClamped = Math.min(fcMax, Math.max(0, operationalPulse.foodCostRatio));
  const fcArcLen = Math.PI * 44;
  const fcOffset = fcArcLen * (1 - fcClamped / fcMax);
  const targetRatio = 38 / fcMax;
  const targetTheta = Math.PI * (1 - targetRatio);
  const targetX1 = 60 + 37 * Math.cos(targetTheta);
  const targetY1 = 58 - 37 * Math.sin(targetTheta);
  const targetX2 = 60 + 51 * Math.cos(targetTheta);
  const targetY2 = 58 - 51 * Math.sin(targetTheta);
  const fcStatus =
    operationalPulse.foodCostRatio <= 38
      ? {
          color: '#10B981',
          badge: 'bg-[#ECFDF5] text-[#047857] border border-[#10B981]/35',
          label: 'Ideal ≤38%',
        }
      : operationalPulse.foodCostRatio <= 46
      ? {
          color: '#D97706',
          badge: 'bg-[#FEF9C3] text-[#854D0E] border border-[#EAB308]/45',
          label: 'Cek porsi & harga',
        }
      : {
          color: '#E11D48',
          badge: 'bg-[#FFE4E6] text-[#9F1239] border border-[#FB7185]/45',
          label: 'Waspada >46%',
        };

  // Floorplan meja
  const displayTables = state.tables.slice(0, 12);
  const hiddenTablesCount = Math.max(0, state.tables.length - displayTables.length);

  const formattedDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return '';
    }
  }, []);

  const isBepReached = bepStats.remainingToBep === 0;
  const hasCriticalStock = operationalPulse.criticalStock.length > 0;

  return (
    <div className="space-y-5">
      <style>{`
        @keyframes ov5FadeLift {
          from { opacity: 0; transform: translateY(10px) scale(0.994); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes ov5Swap {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes ov5ColRise {
          from { transform: scaleY(0); opacity: 0.4; }
          to { transform: scaleY(1); opacity: 1; }
        }
        @keyframes ov5PulseSoft {
          0%, 100% { transform: scale(1); opacity: 0.7; }
          50% { transform: scale(1.75); opacity: 0; }
        }
        @keyframes ov5DrawCurve {
          from { stroke-dashoffset: 760; opacity: 0.25; }
          to { stroke-dashoffset: 0; opacity: 1; }
        }
        .ov5-enter {
          animation: ov5FadeLift 460ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .ov5-swap {
          animation: ov5Swap 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .ov5-col-rise {
          transform-origin: bottom;
          animation: ov5ColRise 620ms cubic-bezier(0.22, 1.08, 0.36, 1) both;
        }
        .ov5-pulse-ring {
          animation: ov5PulseSoft 2.1s ease-out infinite;
        }
        .ov5-curve-draw {
          stroke-dasharray: 760;
          animation: ov5DrawCurve 980ms cubic-bezier(0.22, 1, 0.36, 1) 140ms both;
        }
        .ov5-hero-shell {
          --hx: 78%;
          --hy: 22%;
          background: linear-gradient(128deg, #0D1B2C 0%, #11243B 58%, #122C42 100%);
        }
        .ov5-hero-shell::after {
          content: "";
          pointer-events: none;
          position: absolute;
          inset: 0;
          background: radial-gradient(
            420px circle at var(--hx) var(--hy),
            rgba(45, 212, 191, 0.14),
            transparent 66%
          );
          transition: opacity 300ms ease;
        }
        .ov5-card-lift {
          transition: transform 220ms cubic-bezier(0.22, 1.15, 0.36, 1),
                      box-shadow 220ms ease,
                      border-color 200ms ease;
        }
        .ov5-card-lift:hover {
          transform: translateY(-2px);
          box-shadow: 0 14px 28px -14px rgba(16, 33, 53, 0.18);
        }
        .ov5-card-lift:active {
          transform: translateY(0) scale(0.985);
          transition-duration: 90ms;
        }
        .ov5-dot-glide {
          transition: left 460ms cubic-bezier(0.22, 1.1, 0.36, 1),
                      bottom 460ms cubic-bezier(0.22, 1.1, 0.36, 1),
                      transform 200ms cubic-bezier(0.22, 1.2, 0.36, 1),
                      opacity 220ms ease;
        }
        @media (prefers-reduced-motion: reduce) {
          .ov5-enter, .ov5-swap, .ov5-col-rise, .ov5-pulse-ring, .ov5-curve-draw {
            animation: none !important;
          }
          .ov5-card-lift, .ov5-dot-glide {
            transition: none !important;
          }
        }
      `}</style>

      {/* Masthead Editorial — Senada Sidebar */}
      <div className="ov5-enter flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/35 bg-[#102135] px-2.5 py-0.5 font-bold text-white shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
              {activeBranch.name}
            </span>
            {formattedDate && (
              <span className="font-semibold text-[#475569]">{formattedDate}</span>
            )}
          </div>
          <h1 className="mt-1.5 text-2xl sm:text-[28px] font-extrabold tracking-[-0.025em] text-[#102135]">
            Kontrol Profit, Dapur &amp; Menu
          </h1>
          <p className="mt-0.5 text-xs font-medium text-[#475569]">
            <strong className="text-[#102135]">{operationalPulse.activeKitchenCount} order</strong> sedang diolah
            {peakHours.busiest ? (
              <>
                {' · '}Paling ramai pukul{' '}
                <strong className="font-mono text-[#102135]">{peakHours.busiest.label}</strong>
              </>
            ) : null}
            {' · '}Balik modal{' '}
            <strong className="font-mono text-[#059669]">{bepStats.rawBepPercent}%</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('kitchen')}
            className="ov5-card-lift inline-flex items-center gap-2 rounded-xl border border-[#14263E]/15 bg-white px-4 py-2.5 text-xs font-bold text-[#102135] shadow-sm hover:border-[#0EA5E9]/45 cursor-pointer"
          >
            <span className="relative flex h-2 w-2">
              {operationalPulse.urgentKitchen > 0 && (
                <span className="ov5-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#E11D48]" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  operationalPulse.urgentKitchen > 0 ? 'bg-[#E11D48]' : 'bg-[#10B981]'
                }`}
              />
            </span>
            <ChefHat className="h-4 w-4 text-[#14263E]" />
            <span>Dapur ({operationalPulse.activeKitchenCount})</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pos')}
            className="ov5-card-lift group inline-flex items-center gap-2 rounded-xl bg-[#102135] px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#193252] cursor-pointer"
          >
            <ShoppingCart className="h-4 w-4 text-[#34D399]" />
            <span>Buka Kasir</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* HERO SIGNATURE: Sinkron 100% dengan Widget LIVE BEP Sidebar */}
      <div
        onPointerMove={handleHeroPointerMove}
        style={{ animationDelay: '50ms' }}
        className="ov5-enter ov5-hero-shell relative overflow-hidden rounded-3xl border border-[#34D399]/35 text-white shadow-[0_20px_42px_-20px_rgba(13,27,44,0.52)]"
      >
        {/* Motif Seigaiha bernuansa teal-putih tipis */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <pattern
              id="ov5-seigaiha"
              width="60"
              height="30"
              patternUnits="userSpaceOnUse"
            >
              <g fill="none" stroke="rgba(56,189,248,0.10)" strokeWidth="1.05">
                <circle cx="30" cy="30" r="27" />
                <circle cx="30" cy="30" r="19" />
                <circle cx="30" cy="30" r="11" />
                <circle cx="0" cy="15" r="27" />
                <circle cx="0" cy="15" r="19" />
                <circle cx="0" cy="15" r="11" />
                <circle cx="60" cy="15" r="27" />
                <circle cx="60" cy="15" r="19" />
                <circle cx="60" cy="15" r="11" />
              </g>
            </pattern>
            <pattern
              id="ov5-track-stripe"
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="3"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#ov5-seigaiha)" />
        </svg>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0D1B2C]/88 via-[#0D1B2C]/45 to-transparent"
        />

        {/* Main Hero Row */}
        <div className="relative z-10 flex flex-col gap-6 p-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-4 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/40 bg-[#10B981]/15 px-3 py-1 text-[11px] font-bold text-[#6EE7B7]">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="ov5-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#34D399]" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                </span>
                {isBepReached ? 'Titik impas tercapai' : 'Monitor balik modal harian'}
              </span>
              {bepStats.isSimulating && (
                <span className="rounded-full border border-[#38BDF8]/40 bg-[#0EA5E9]/15 px-2.5 py-0.5 font-mono text-[10.5px] font-bold tracking-wide text-[#7DD3FC]">
                  MODE SIMULASI
                </span>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono text-3xl sm:text-[42px] font-extrabold tracking-[-0.03em] text-white tabular-nums leading-none">
                  {isBepReached ? '+' : ''}
                  <SmoothNumber
                    value={isBepReached ? bepStats.surplusAfterBep : bepStats.remainingToBep}
                    format={(n) => formatIDR(Math.round(n))}
                  />
                </span>
                <span className="text-xs sm:text-sm font-medium text-slate-300">
                  {isBepReached
                    ? 'profit bersih di atas BEP hari ini'
                    : `margin lagi (~${bepStats.ordersNeededForBep} transaksi) menuju BEP`}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                Kontribusi margin bersih{' '}
                <span className="font-mono font-bold text-[#34D399] tabular-nums">
                  <SmoothNumber
                    value={bepStats.todayNetContribution}
                    format={(n) => formatIDR(Math.round(n))}
                  />
                </span>{' '}
                dari beban tetap harian{' '}
                <span className="font-mono font-bold text-white tabular-nums">
                  {formatIDR(activeBranch.dailyFixedCost)}
                </span>{' '}
                ({bepStats.txCount} transaksi
                {bepStats.wasteBonus > 0
                  ? ` · hemat waste ${formatIDR(bepStats.wasteBonus)}`
                  : ''}
                ).
              </p>
            </div>

            {/* Target Omzet Bar — Gradasi identik progress bar LIVE BEP sidebar */}
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-end sm:gap-5">
              <div className="flex-1 min-w-[210px] max-w-sm">
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-200">
                    Omzet{' '}
                    <span className="font-mono font-bold text-white tabular-nums">
                      {formatIDR(bepStats.todayRevenue)}
                    </span>{' '}
                    <span className="text-slate-400">
                      / {formatIDR(activeBranch.dailyRevenueTarget)}
                    </span>
                  </span>
                  <span className="font-mono font-extrabold text-[#FDE047] tabular-nums">
                    {bepStats.revPercent}%
                  </span>
                </div>
                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/10 ring-1 ring-white/15">
                  <svg
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    <rect width="100%" height="100%" fill="url(#ov5-track-stripe)" />
                  </svg>
                  <div
                    className="relative h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${Math.max(4, bepStats.revPercent)}%`,
                      background:
                        bepStats.revPercent >= 100
                          ? 'linear-gradient(90deg, #10B981 0%, #34D399 60%, #6EE7B7 100%)'
                          : 'linear-gradient(90deg, #10B981 0%, #2DD4BF 55%, #FDE047 100%)',
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSimOrders((o) => o + 5)}
                  className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-mono text-[11px] font-extrabold text-[#102135] shadow-sm transition hover:bg-[#34D399] hover:text-[#052E16] active:scale-95 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>5 Order</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSimWasteCut((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-mono text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                    simWasteCut
                      ? 'border-[#34D399] bg-[#34D399] text-[#052E16]'
                      : 'border-white/25 bg-white/10 text-white hover:bg-white/18'
                  }`}
                >
                  {simWasteCut && <Check className="h-3.5 w-3.5" />}
                  <span>Waste -50%</span>
                </button>
                {bepStats.isSimulating && (
                  <button
                    type="button"
                    onClick={() => {
                      setSimOrders(0);
                      setSimWasteCut(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/20 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-white/12 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Ring Compass BEP — Gradasi Mint → Cyan persis ring 52% sidebar */}
          <div className="flex items-center justify-between gap-4 lg:flex-col lg:items-end shrink-0">
            <div className="relative flex h-32 w-32 sm:h-36 sm:w-36 items-center justify-center rounded-full border border-[#34D399]/25 bg-[#0A1727]/90 p-2 shadow-inner">
              <svg className="h-full w-full" viewBox="0 0 128 128" aria-hidden="true">
                <defs>
                  <linearGradient id="ov5-bep-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="55%" stopColor="#2DD4BF" />
                    <stop offset="100%" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
                {dialTicks.map((deg) => (
                  <line
                    key={deg}
                    x1="64"
                    y1="4"
                    x2="64"
                    y2={deg % 90 === 0 ? '11' : '8'}
                    transform={`rotate(${deg} 64 64)`}
                    stroke={
                      deg % 90 === 0
                        ? 'rgba(56,189,248,0.65)'
                        : 'rgba(255,255,255,0.2)'
                    }
                    strokeWidth={deg % 90 === 0 ? '1.6' : '1'}
                    strokeLinecap="round"
                  />
                ))}
                <circle
                  cx="64"
                  cy="64"
                  r={dialR}
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="8"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={dialR}
                  fill="none"
                  stroke="url(#ov5-bep-ring)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={dialC}
                  strokeDashoffset={dialOffset}
                  transform="rotate(-90 64 64)"
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center text-center">
                <span className="font-mono text-2xl font-extrabold text-white tabular-nums leading-none">
                  <SmoothNumber
                    value={bepStats.rawBepPercent}
                    format={(n) => `${Math.max(0, Math.round(n))}%`}
                  />
                </span>
                <span className="mt-1.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#7DD3FC]">
                  {isBepReached ? 'Surplus' : 'BEP Hari Ini'}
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:border-[#34D399]/60 hover:bg-white/18 whitespace-nowrap cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5 text-[#34D399]" />
              <span>Atur Biaya &amp; Target</span>
            </button>
          </div>
        </div>

        {/* Bottom Highlight Ribbon */}
        <div className="relative z-10 grid grid-cols-1 divide-y divide-white/10 border-t border-white/12 bg-[#091525]/90 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-3 px-6 py-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#34D399]/30 bg-[#10B981]/15 text-[#34D399]">
              <Award className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Penyumbang Profit #1
              </p>
              <p className="truncate text-xs font-bold text-white">
                {menuAnalysis.topProfitItem
                  ? `${menuAnalysis.topProfitItem.name} · ${formatIDR(
                      menuAnalysis.topProfitItem.profit
                    )}`
                  : 'Belum ada data menu'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-6 py-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#38BDF8]/30 bg-[#0EA5E9]/15 text-[#38BDF8]">
              <Percent className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Channel Paling Bersih
              </p>
              <p className="truncate text-xs font-bold text-white">
                {channelSummary.bestChannel
                  ? `${channelSummary.bestChannel.channel} · ${channelSummary.bestChannel.netPct}% diterima`
                  : '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-6 py-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#FDE047]/30 bg-[#EAB308]/15 text-[#FDE047]">
              <Clock className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Puncak Keramaian
              </p>
              <p className="truncate text-xs font-bold text-white">
                {peakHours.busiest
                  ? `Pukul ${peakHours.busiest.label} · ${peakHours.busiest.orders} order`
                  : '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPI CARDS — Bersih, Kontras, Bermotif Halus (Tanpa Garis Tebal Warna-warni) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Food Cost */}
        <div
          style={{ animationDelay: '90ms' }}
          className="ov5-enter ov5-card-lift relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#14263E]/15 bg-white p-5 shadow-[0_6px_20px_-10px_rgba(16,33,53,0.14)]"
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -top-2 h-24 w-24"
          >
            <defs>
              <pattern
                id="ov5-crosshatch"
                width="9"
                height="9"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(35)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="9"
                  stroke="#0D9488"
                  strokeOpacity="0.14"
                  strokeWidth="1.4"
                />
              </pattern>
            </defs>
            <circle cx="66" cy="24" r="46" fill="url(#ov5-crosshatch)" />
          </svg>

          <div className="relative z-10 flex items-center justify-between">
            <span className="text-xs font-bold text-[#334155]">Rasio Food Cost</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#14263E]/10 bg-[#F1F5F9] text-[#14263E]">
              <TrendingUp className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="relative z-10 mt-2.5 flex items-end justify-between gap-2">
            <div>
              <p className="font-mono text-[28px] font-extrabold tracking-[-0.03em] text-[#102135] tabular-nums leading-none">
                {operationalPulse.foodCostRatio.toFixed(1)}%
              </p>
              <span
                className={`mt-2.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${fcStatus.badge}`}
              >
                {fcStatus.label}
              </span>
            </div>

            <svg className="h-16 w-28 shrink-0" viewBox="0 0 120 70" aria-hidden="true">
              <path
                d="M 16 58 A 44 44 0 0 1 104 58"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <path
                d="M 16 58 A 44 44 0 0 1 104 58"
                fill="none"
                stroke={fcStatus.color}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={fcArcLen}
                strokeDashoffset={fcOffset}
                className="transition-all duration-700 ease-out"
              />
              <line
                x1={targetX1}
                y1={targetY1}
                x2={targetX2}
                y2={targetY2}
                stroke="#102135"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <text
                x="60"
                y="67"
                textAnchor="middle"
                className="fill-[#475569] font-mono text-[9px] font-bold"
              >
                target 38%
              </text>
            </svg>
          </div>
        </div>

        {/* Card 2: Dapur & Meja */}
        <button
          type="button"
          style={{ animationDelay: '135ms' }}
          onClick={() => onNavigate('kitchen')}
          className="ov5-enter ov5-card-lift group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#14263E]/15 bg-white p-5 text-left shadow-[0_6px_20px_-10px_rgba(16,33,53,0.14)] cursor-pointer"
        >
          <div className="relative z-10 flex items-center justify-between">
            <span className="text-xs font-bold text-[#334155]">Dapur &amp; Meja</span>
            <ArrowUpRight className="h-4 w-4 text-[#64748B] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#102135]" />
          </div>

          <div className="relative z-10 mt-2 flex items-baseline gap-2">
            <span className="font-mono text-[28px] font-extrabold tracking-[-0.03em] text-[#102135] tabular-nums leading-none">
              <SmoothNumber value={operationalPulse.activeKitchenCount} />
            </span>
            <span className="text-xs font-semibold text-[#64748B]">order aktif</span>
            {operationalPulse.urgentKitchen > 0 && (
              <span className="ml-auto rounded-full bg-[#4C1D35] px-2 py-0.5 text-[10px] font-bold text-[#FDA4AF]">
                {operationalPulse.urgentKitchen} rush
              </span>
            )}
          </div>

          <div className="relative z-10 mt-3 rounded-xl border border-[#CBD5E1]/90 bg-[#F1F5F9] p-2">
            <div className="grid grid-cols-4 gap-1.5">
              {displayTables.map((t, idx) => {
                const occupied = t.status !== 'kosong';
                return (
                  <div
                    key={idx}
                    className={`flex items-center justify-between rounded-md px-1.5 py-1 font-mono text-[9.5px] font-bold transition-colors ${
                      occupied
                        ? 'bg-[#102135] text-white shadow-sm'
                        : 'border border-dashed border-[#94A3B8] bg-white text-[#475569]'
                    }`}
                  >
                    <span>M{idx + 1}</span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        occupied ? 'bg-[#34D399]' : 'bg-[#CBD5E1]'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
            <p className="mt-1.5 flex items-center justify-between px-0.5 text-[10.5px] font-semibold text-[#475569] tabular-nums">
              <span>
                {operationalPulse.occupiedTables}/{operationalPulse.totalTables} meja terisi
                {hiddenTablesCount > 0 ? ` (+${hiddenTablesCount})` : ''}
              </span>
              <span className="font-bold text-[#102135]">Buka KDS →</span>
            </p>
          </div>
        </button>

        {/* Card 3: Food Waste */}
        <button
          type="button"
          style={{ animationDelay: '180ms' }}
          onClick={() => onNavigate('inventory')}
          className="ov5-enter ov5-card-lift relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#14263E]/15 bg-white p-5 text-left shadow-[0_6px_20px_-10px_rgba(16,33,53,0.14)] cursor-pointer"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 240 120"
            className="pointer-events-none absolute -bottom-2 -right-3 h-28 w-48"
          >
            <g fill="none" stroke="#E11D48" strokeOpacity="0.12" strokeWidth="1.4">
              <path d="M20 110 Q75 45 140 75 T240 40" />
              <path d="M35 120 Q95 60 155 88 T245 58" />
              <path d="M55 128 Q115 76 172 100 T250 76" />
              <path d="M0 95 Q60 28 125 60 T235 20" />
            </g>
          </svg>

          <div className="relative z-10 flex items-center justify-between">
            <span className="text-xs font-bold text-[#334155]">Kerugian Food Waste</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#FDA4AF]/45 bg-[#FFF1F2] text-[#BE123C]">
              <Trash2 className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="relative z-10 mt-2">
            <p className="font-mono text-2xl sm:text-[26px] font-extrabold tracking-[-0.025em] text-[#BE123C] tabular-nums leading-none">
              <SmoothNumber
                value={operationalPulse.totalWasteLoss}
                format={(n) => formatIDR(Math.round(n))}
              />
            </p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full rounded-full bg-[#E11D48] transition-all duration-700"
                style={{
                  width: `${Math.min(100, Math.max(8, operationalPulse.wasteRatioPct * 16))}%`,
                }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-[#475569] tabular-nums">
              <span className="rounded bg-[#FFF1F2] px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#9F1239]">
                {operationalPulse.wasteRatioPct.toFixed(1)}% omzet
              </span>
              <span>{operationalPulse.wasteCount} kejadian</span>
            </div>
          </div>
        </button>

        {/* Card 4: Stok Kritis */}
        <button
          type="button"
          style={{ animationDelay: '225ms' }}
          onClick={() => onNavigate('inventory')}
          className="ov5-enter ov5-card-lift relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#14263E]/15 bg-white p-5 text-left shadow-[0_6px_20px_-10px_rgba(16,33,53,0.14)] cursor-pointer"
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-3 -right-3 h-28 w-28"
          >
            <defs>
              <pattern
                id="ov5-sage-grid"
                width="13"
                height="13"
                patternUnits="userSpaceOnUse"
              >
                <circle
                  cx="6.5"
                  cy="6.5"
                  r="1.5"
                  fill={hasCriticalStock ? '#CA8A04' : '#10B981'}
                  fillOpacity="0.22"
                />
              </pattern>
            </defs>
            <circle cx="72" cy="72" r="52" fill="url(#ov5-sage-grid)" />
          </svg>

          <div className="relative z-10 flex items-center justify-between">
            <span className="text-xs font-bold text-[#334155]">Stok Kritis &amp; Habis</span>
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                hasCriticalStock
                  ? 'border-[#EAB308]/45 bg-[#FEF9C3] text-[#854D0E]'
                  : 'border-[#10B981]/35 bg-[#ECFDF5] text-[#047857]'
              }`}
            >
              {hasCriticalStock ? (
                <AlertTriangle className="h-3.5 w-3.5" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
            </span>
          </div>

          <div className="relative z-10 mt-2">
            <div className="flex items-baseline gap-2">
              <span
                className={`font-mono text-[28px] font-extrabold tracking-[-0.03em] tabular-nums leading-none ${
                  hasCriticalStock ? 'text-[#A16207]' : 'text-[#102135]'
                }`}
              >
                <SmoothNumber value={operationalPulse.criticalStock.length} />
              </span>
              <span className="text-xs font-semibold text-[#64748B]">item</span>
            </div>

            {hasCriticalStock ? (
              <p className="mt-2.5 truncate text-[11px] font-bold text-[#854D0E]">
                Segera cek:{' '}
                {operationalPulse.criticalStock
                  .slice(0, 2)
                  .map((i) => i.name)
                  .join(', ')}
              </p>
            ) : (
              <div className="mt-2.5 inline-flex items-center gap-1 rounded-full border border-[#10B981]/35 bg-[#ECFDF5] px-2.5 py-0.5 text-[10.5px] font-bold text-[#047857]">
                <Check className="h-3 w-3" />
                <span>Pantry siap jam ramai</span>
              </div>
            )}

            <p className="mt-2.5 text-[11px] font-bold text-[#102135]">
              {hasCriticalStock ? 'Restok cepat di bawah ↓' : 'Kelola inventori →'}
            </p>
          </div>
        </button>
      </div>

      {/* ANALYTICS STAGE */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Menu Engineering Matrix */}
        <div
          style={{ animationDelay: '260ms' }}
          className="ov5-enter lg:col-span-7 flex flex-col overflow-hidden rounded-2xl border border-[#14263E]/15 bg-white shadow-[0_8px_24px_-14px_rgba(16,33,53,0.16)]"
        >
          <div className="border-b border-[#14263E]/12 bg-[#F8FAFC] px-5 py-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-[-0.015em] text-[#102135]">
                  Menu Engineering Matrix
                </h2>
                <p className="mt-0.5 text-[11px] font-medium text-[#475569]">
                  Klik titik menu atau uji kenaikan harga{' '}
                  <strong className="font-mono text-[#102135]">+Rp 2rb</strong> untuk melihat lonjakan margin.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative grid grid-cols-2 rounded-xl border border-[#14263E]/15 bg-[#E2E8F0] p-0.5">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-[9px] bg-[#102135] shadow-sm transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      transform: matrixView === 'table' ? 'translateX(100%)' : 'translateX(0%)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setMatrixView('map')}
                    className={`relative z-10 inline-flex items-center gap-1.5 rounded-[9px] px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      matrixView === 'map' ? 'text-white' : 'text-[#334155]'
                    }`}
                  >
                    <LayoutGrid className="h-3 w-3" />
                    <span>Peta</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMatrixView('table')}
                    className={`relative z-10 inline-flex items-center gap-1.5 rounded-[9px] px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      matrixView === 'table' ? 'text-white' : 'text-[#334155]'
                    }`}
                  >
                    <List className="h-3 w-3" />
                    <span>Tabel</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('hpp')}
                  className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-[#14263E]/20 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#102135] hover:bg-[#102135] hover:text-white transition whitespace-nowrap cursor-pointer"
                >
                  HPP <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Filter Chips — Senada Palet Sidebar */}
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
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                          active
                            ? 'bg-[#102135] text-white shadow-sm'
                            : 'border border-[#CBD5E1] bg-white text-[#1E293B] hover:border-[#102135]'
                        }`}
                      >
                        {q !== 'Semua' && (
                          <span
                            className={`h-2 w-2 rounded-full ${
                              active ? 'bg-[#34D399]' : QUADRANT_META[q].dot
                            }`}
                          />
                        )}
                        <span>{q}</span>
                        <span
                          className={`font-mono text-[10.5px] ${
                            active ? 'text-slate-300' : 'text-[#64748B]'
                          }`}
                        >
                          {menuAnalysis.counts[q]}
                        </span>
                      </button>
                    );
                  }
                )}
              </div>

              {matrixView === 'table' && (
                <button
                  type="button"
                  onClick={() => {
                    const idx = sortCycle.findIndex((s) => s.key === sortBy);
                    setSortBy(sortCycle[(idx + 1) % sortCycle.length].key);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-bold text-[#102135] hover:border-[#102135] cursor-pointer"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  <span>{currentSortLabel}</span>
                </button>
              )}
            </div>
          </div>

          {matrixView === 'map' ? (
            <div key="map" className="ov5-swap flex-1 flex flex-col gap-4 p-5">
              {/* Quadrant Map */}
              <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white">
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <defs>
                    <pattern
                      id="ov5-plot-grid"
                      width="24"
                      height="24"
                      patternUnits="userSpaceOnUse"
                    >
                      <circle cx="12" cy="12" r="1" fill="#14263E" fillOpacity="0.14" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#ov5-plot-grid)" />
                </svg>

                {/* Quadrant Wash Regions */}
                <div
                  className="pointer-events-none absolute top-0 left-0"
                  style={{
                    width: `${splitX}%`,
                    height: `${100 - splitY}%`,
                    backgroundColor: QUADRANT_META.Potensial.wash,
                  }}
                />
                <div
                  className="pointer-events-none absolute top-0 right-0"
                  style={{
                    width: `${100 - splitX}%`,
                    height: `${100 - splitY}%`,
                    backgroundColor: QUADRANT_META.Bintang.wash,
                  }}
                />
                <div
                  className="pointer-events-none absolute bottom-0 left-0"
                  style={{
                    width: `${splitX}%`,
                    height: `${splitY}%`,
                    backgroundColor: QUADRANT_META.Evaluasi.wash,
                  }}
                />
                <div
                  className="pointer-events-none absolute bottom-0 right-0"
                  style={{
                    width: `${100 - splitX}%`,
                    height: `${splitY}%`,
                    backgroundColor: QUADRANT_META['Laris Tipis'].wash,
                  }}
                />

                {/* Crosshair Lines */}
                <div
                  className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-[#14263E]/25"
                  style={{ left: `${splitX}%` }}
                />
                <div
                  className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-[#14263E]/25"
                  style={{ bottom: `${splitY}%` }}
                />

                {/* Solid Quadrant Badges */}
                <span className="pointer-events-none absolute left-3 top-2.5 rounded-full bg-[#0284C7] px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white shadow-sm">
                  Potensial
                </span>
                <span className="pointer-events-none absolute right-3 top-2.5 rounded-full bg-[#059669] px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white shadow-sm">
                  Bintang
                </span>
                <span className="pointer-events-none absolute left-3 bottom-2.5 rounded-full bg-[#E11D48] px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white shadow-sm">
                  Evaluasi
                </span>
                <span className="pointer-events-none absolute right-3 bottom-2.5 rounded-full bg-[#CA8A04] px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white shadow-sm">
                  Laris Tipis
                </span>

                {/* Axis Guides */}
                <span className="pointer-events-none absolute left-1/2 bottom-1.5 -translate-x-1/2 rounded bg-white/90 px-1.5 font-mono text-[9.5px] font-bold text-[#334155]">
                  rata-rata {Math.round(menuAnalysis.avgQty)} porsi →
                </span>
                <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 -rotate-90 rounded bg-white/90 px-1.5 font-mono text-[9.5px] font-bold text-[#334155]">
                  margin % →
                </span>

                {menuAnalysis.items.map((item) => {
                  const left = plotX(item.qty);
                  const bottom = plotY(item.marginPct);
                  const isMatched =
                    quadrantFilter === 'Semua' || item.quadrant === quadrantFilter;
                  const isActive = activePlotItem?.id === item.id;
                  const meta = QUADRANT_META[item.quadrant];
                  const size = Math.min(24, Math.max(13, 12 + (item.profit / maxMenuProfit) * 12));
                  const showInlineLabel =
                    isActive ||
                    (quadrantFilter !== 'Semua' &&
                      isMatched &&
                      filteredMenuMatrix.length <= 4);

                  return (
                    <div
                      key={item.id}
                      style={{ left: `${left}%`, bottom: `${bottom}%` }}
                      className={`ov5-dot-glide absolute -translate-x-1/2 translate-y-1/2 ${
                        isActive ? 'z-30' : isMatched ? 'z-20' : 'z-10'
                      }`}
                    >
                      <button
                        type="button"
                        onMouseEnter={() => isMatched && setSelectedMenuId(item.id)}
                        onClick={() => {
                          if (!isMatched) setQuadrantFilter('Semua');
                          setSelectedMenuId(item.id);
                        }}
                        aria-label={item.name}
                        style={{ width: `${size}px`, height: `${size}px` }}
                        className={`relative flex items-center justify-center rounded-full border-2 border-white shadow-md cursor-pointer ${
                          meta.dot
                        } ${
                          isActive
                            ? 'scale-125 ring-4 ring-[#102135]/20'
                            : isMatched
                            ? 'opacity-100 hover:scale-[1.15]'
                            : 'opacity-25 hover:opacity-70'
                        }`}
                      >
                        {isActive && (
                          <span
                            className={`ov5-pulse-ring absolute inset-0 rounded-full ${meta.dot}`}
                          />
                        )}
                      </button>

                      {showInlineLabel && (
                        <span
                          className={`pointer-events-none absolute whitespace-nowrap rounded-md bg-[#102135] px-2 py-0.5 text-[10px] font-bold text-white shadow-md ${
                            left > 58
                              ? 'right-full mr-2.5 top-1/2 -translate-y-1/2'
                              : 'left-full ml-2.5 top-1/2 -translate-y-1/2'
                          }`}
                        >
                          {item.name.length > 22
                            ? `${item.name.slice(0, 22)}…`
                            : item.name}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Pinned Spotlight Inspector */}
              {activePlotItem ? (
                <div className="flex flex-col gap-3 rounded-2xl border border-[#CBD5E1] bg-[#F1F5F9] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          QUADRANT_META[activePlotItem.quadrant].pill
                        }`}
                      >
                        {activePlotItem.quadrant}
                      </span>
                      <p className="truncate text-sm font-extrabold text-[#102135]">
                        {activePlotItem.name}
                      </p>
                    </div>
                    <p className="mt-1 text-[11px] font-medium text-[#475569]">
                      {activePlotItem.advice}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="grid grid-cols-3 gap-3 border-r border-[#CBD5E1] pr-3 font-mono text-[11px] tabular-nums">
                      <div>
                        <p className="text-[9.5px] font-semibold text-[#64748B]">Terjual</p>
                        <p className="font-extrabold text-[#102135]">{activePlotItem.qty}</p>
                      </div>
                      <div>
                        <p className="text-[9.5px] font-semibold text-[#64748B]">Margin</p>
                        <p className="font-extrabold text-[#102135]">
                          {activePlotItem.marginPct.toFixed(0)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[9.5px] font-semibold text-[#64748B]">Profit</p>
                        <p className="font-extrabold text-[#102135]">
                          {formatIDR(activePlotItem.profit)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => togglePriceBump(activePlotItem.id)}
                      className={`rounded-xl px-3 py-2 font-mono text-[10.5px] font-bold whitespace-nowrap shadow-sm transition active:scale-95 cursor-pointer ${
                        activePlotItem.bump > 0
                          ? 'bg-[#059669] text-white'
                          : 'bg-[#102135] text-white hover:bg-[#0D9488]'
                      }`}
                    >
                      {activePlotItem.bump > 0 ? '+Rp 2rb ✓' : 'Uji +Rp 2rb'}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="py-4 text-center text-xs font-medium text-[#64748B]">
                  Belum ada menu untuk ditampilkan.
                </p>
              )}
            </div>
          ) : (
            <div key="table" className="ov5-swap flex-1 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10.5px] font-bold uppercase tracking-wider text-[#475569]">
                    <th className="px-5 py-3">Menu &amp; Rekomendasi</th>
                    <th className="px-3 py-3 text-right">Qty</th>
                    <th className="px-3 py-3 text-right">Margin</th>
                    <th className="px-3 py-3 text-right">Profit</th>
                    <th className="px-5 py-3 text-right">Uji Harga</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filteredMenuMatrix.slice(0, 7).map((item, idx) => {
                    const barPct = Math.round((item.profit / maxMenuProfit) * 100);
                    const meta = QUADRANT_META[item.quadrant];
                    return (
                      <tr key={item.id} className="transition-colors hover:bg-[#F1F5F9]">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-[10.5px] font-bold text-[#64748B] tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-[#102135]">{item.name}</span>
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-bold ${meta.pill}`}
                                >
                                  {item.quadrant}
                                </span>
                              </div>
                              <p className="text-[11px] font-medium text-[#64748B]">{item.advice}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-[#334155] tabular-nums whitespace-nowrap">
                          {formatNumber(item.qty)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                          <span
                            className={
                              item.marginPct >= 55
                                ? 'font-bold text-[#059669]'
                                : item.marginPct >= 42
                                ? 'font-semibold text-[#102135]'
                                : 'font-bold text-[#A16207]'
                            }
                          >
                            {item.marginPct.toFixed(0)}%
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className="font-mono font-extrabold text-[#102135] tabular-nums">
                            {formatIDR(item.profit)}
                          </div>
                          <div className="ml-auto mt-1 h-1.5 w-16 overflow-hidden rounded-full bg-[#E2E8F0]">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${Math.max(8, barPct)}%`,
                                background: 'linear-gradient(90deg, #102135 0%, #0D9488 100%)',
                              }}
                            />
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => togglePriceBump(item.id)}
                            className={`rounded-lg px-2.5 py-1 font-mono text-[10.5px] font-bold transition active:scale-95 cursor-pointer ${
                              item.bump > 0
                                ? 'bg-[#059669] text-white'
                                : 'border border-[#14263E]/20 bg-white text-[#102135] hover:bg-[#102135] hover:text-white'
                            }`}
                          >
                            {item.bump > 0 ? '+2rb ✓' : '+Rp 2rb'}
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
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#10B981]/30 bg-[#ECFDF5] px-5 py-2.5 text-[11px]">
              <span className="font-semibold text-[#065F46]">
                Simulasi <strong className="font-mono">{menuAnalysis.bumpedCount}</strong> menu (+Rp
                2.000): potensi tambahan profit{' '}
                <strong className="font-mono text-[#047857] tabular-nums">
                  +{formatIDR(menuAnalysis.totalBumpGain)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setPriceBumpMap({})}
                className="inline-flex items-center gap-1 font-bold text-[#065F46] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          )}
        </div>

        {/* Right Stack: Realita Channel + Ritme Jam Ramai */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Channel Breakdown */}
          <div
            style={{ animationDelay: '300ms' }}
            className="ov5-enter rounded-2xl border border-[#14263E]/15 bg-white p-5 shadow-[0_8px_24px_-14px_rgba(16,33,53,0.16)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-[-0.015em] text-[#102135]">
                  Realita Channel
                </h2>
                <p className="mt-0.5 text-[11px] font-medium text-[#475569]">
                  Garis arsir = omzet kotor · solid = uang bersih masuk.
                </p>
              </div>
              <div className="shrink-0 rounded-xl border border-[#34D399]/35 bg-[#102135] px-2.5 py-1 text-right font-mono tabular-nums shadow-sm">
                <p className="text-[9px] font-bold uppercase text-slate-300">Diterima</p>
                <p className="text-sm font-extrabold text-[#34D399] leading-tight">
                  {channelSummary.netRate}%
                </p>
              </div>
            </div>

            <div className="my-3 flex items-center justify-between rounded-xl border border-[#FDA4AF]/45 bg-[#FFF1F2] px-3.5 py-2 text-[11px]">
              <span className="font-bold text-[#9F1239]">Total potongan komisi &amp; QRIS</span>
              <span className="font-mono font-extrabold text-[#BE123C] tabular-nums">
                -{formatIDR(channelSummary.totalKomisi)}
              </span>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelSummary.rows} barGap={4}>
                  <defs>
                    <pattern
                      id="ov5-bar-hatch"
                      width="7"
                      height="7"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <rect width="7" height="7" fill="#E2E8F0" />
                      <line
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="7"
                        stroke="#94A3B8"
                        strokeWidth="2.4"
                      />
                    </pattern>
                  </defs>
                  <CartesianGrid strokeDasharray="3 4" stroke="#CBD5E1" vertical={false} />
                  <XAxis
                    dataKey="channel"
                    tick={{ fontSize: 11, fill: '#102135', fontWeight: 700 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10.5, fill: '#475569', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                    width={40}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    content={<ChannelTooltip />}
                    cursor={{ fill: 'rgba(16, 33, 53, 0.05)' }}
                  />
                  <Bar
                    dataKey="kotor"
                    fill="url(#ov5-bar-hatch)"
                    stroke="#64748B"
                    strokeWidth={1}
                    radius={[5, 5, 0, 0]}
                    maxBarSize={26}
                  />
                  <Bar dataKey="bersih" radius={[5, 5, 0, 0]} maxBarSize={26}>
                    {channelSummary.rows.map((entry) => (
                      <Cell key={entry.channel} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#E2E8F0] pt-3">
              {channelSummary.rows.map((r) => (
                <span
                  key={r.channel}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-[10.5px] font-bold text-[#102135]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: r.color }}
                  />
                  <span>{r.channel}</span>
                  <span className="font-mono text-[#475569] tabular-nums">{r.netPct}%</span>
                </span>
              ))}
            </div>
          </div>

          {/* Ritme Jam Ramai — Seragam dengan Realita Channel + Panel Sorotan Jam */}
          <div
            style={{ animationDelay: '340ms' }}
            onMouseLeave={() => setHoveredHour(null)}
            className="ov5-enter flex-1 flex flex-col justify-between rounded-2xl border border-[#14263E]/15 bg-white p-5 shadow-[0_8px_24px_-14px_rgba(16,33,53,0.16)]"
          >
            {/* Header — seirama dengan Realita Channel */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-[-0.015em] text-[#102135]">
                  Ritme Jam Ramai
                </h2>
                <p className="mt-0.5 text-[11px] font-medium text-[#475569]">
                  Hover atau klik slot untuk lihat omzet bersih, channel &amp; menu top.
                </p>
              </div>
              {activeHourSlot && (
                <div className="shrink-0 rounded-xl border border-[#34D399]/35 bg-[#102135] px-2.5 py-1 text-right font-mono tabular-nums shadow-sm">
                  <p className="text-[9px] font-bold uppercase text-slate-300">
                    Jam {activeHourSlot.label}
                  </p>
                  <p className="text-sm font-extrabold text-[#34D399] leading-tight">
                    {activeHourSlot.sharePct}%
                    <span className="ml-1 text-[10px] font-bold text-slate-300">
                      · {activeHourSlot.orders} ord
                    </span>
                  </p>
                </div>
              )}
            </div>

            {/* Summary Strip — identik struktur strip di bawah header Realita Channel */}
            {activeHourSlot && (
              <div className="my-3 flex items-center justify-between gap-2 rounded-xl border border-[#10B981]/30 bg-[#ECFDF5] px-3.5 py-2 text-[11px]">
                <span className="truncate font-bold text-[#065F46]">
                  Uang bersih jam {activeHourSlot.label}
                  {activeHourSlot.totalQty > 0 ? ` · ${activeHourSlot.totalQty} porsi` : ''}
                </span>
                <span className="shrink-0 font-mono font-extrabold text-[#047857] tabular-nums">
                  {formatIDR(activeHourSlot.bersih)}
                  {activeHourSlot.komisi > 0 && (
                    <span className="ml-1.5 text-[10px] font-bold text-[#BE123C]">
                      (-{formatIDR(activeHourSlot.komisi)})
                    </span>
                  )}
                </span>
              </div>
            )}

            <div className="relative mt-2">
              {/* Area Grafik h-40 — Tooltip dikunci di dalam kotak sehingga label jam aman */}
              <div className="relative h-40 overflow-visible">
                {focusedSlot && (
                  <div
                    role="tooltip"
                    className={`ov5-swap pointer-events-none absolute bottom-1.5 z-30 w-[236px] max-w-[calc(100%-4px)] rounded-xl border border-[#34D399]/30 bg-[#102135]/95 px-3.5 py-2.5 text-[11px] text-white shadow-2xl backdrop-blur-sm ${
                      focusedIdx <= 2 ? 'right-0' : 'left-0'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-3 border-b border-white/15 pb-1">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <span
                          className="h-2.5 w-2.5 rounded-full ring-1 ring-white/40"
                          style={{ backgroundColor: focusedSlot.statusColor }}
                        />
                        Jam {focusedSlot.label}
                      </span>
                      <span className="font-mono text-[10.5px] font-bold text-[#34D399] tabular-nums">
                        {focusedSlot.netPct !== null
                          ? `${focusedSlot.netPct}% bersih`
                          : '0 order'}
                      </span>
                    </div>

                    <div className="space-y-1 font-mono tabular-nums">
                      <div className="flex items-center justify-between gap-4 text-slate-200">
                        <span>Omzet Kotor</span>
                        <span>{formatIDR(focusedSlot.omzet)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-4 text-[#FDA4AF]">
                        <span>Komisi / MDR</span>
                        <span>
                          {focusedSlot.komisi > 0
                            ? `-${formatIDR(focusedSlot.komisi)}`
                            : formatIDR(0)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4 border-t border-white/15 pt-1 font-bold text-white">
                        <span>Terima Bersih</span>
                        <span>{formatIDR(focusedSlot.bersih)}</span>
                      </div>
                    </div>

                    <p className="mt-1.5 border-t border-white/10 pt-1 text-[9.5px] font-mono text-slate-300 tabular-nums whitespace-nowrap">
                      {focusedSlot.orders} ord ({focusedSlot.sharePct}%) · {focusedSlot.totalQty} porsi
                      {focusedSlot.avgOrder > 0 ? ` · Avg ${formatIDR(focusedSlot.avgOrder)}` : ''}
                    </p>
                  </div>
                )}

                <svg
                  viewBox="0 0 600 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                >
                  <defs>
                    <linearGradient id="ov5-wave-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  <path d={peakHours.areaPath} fill="url(#ov5-wave-fill)" />
                  <path
                    d={peakHours.curvePath}
                    fill="none"
                    stroke="#0D9488"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    className="ov5-curve-draw"
                  />
                </svg>

                <div className="relative z-10 grid h-full grid-cols-6 gap-2.5 items-end">
                  {peakHours.slots.map((slot, idx) => {
                    const isPeak = slot.orders > 0 && slot.orders === peakHours.maxOrders;
                    const isFocused = focusedHour === slot.label;
                    const isDimmed = focusedSlot !== null && !isFocused;

                    return (
                      <button
                        key={slot.label}
                        type="button"
                        onMouseEnter={() => setHoveredHour(slot.label)}
                        onFocus={() => setHoveredHour(slot.label)}
                        onClick={() =>
                          setPinnedHour((prev) => (prev === slot.label ? null : slot.label))
                        }
                        aria-label={`Jam ${slot.label}: ${slot.orders} order`}
                        className={`relative flex h-full flex-col items-center justify-end transition-opacity duration-200 cursor-pointer ${
                          isDimmed ? 'opacity-40' : 'opacity-100'
                        }`}
                      >
                        <div
                          style={{
                            height: `${slot.heightPct}%`,
                            animationDelay: `${idx * 55}ms`,
                          }}
                          className={`ov5-col-rise relative w-full rounded-t-xl transition-all duration-200 ${
                            isPeak
                              ? 'bg-gradient-to-t from-[#102135] via-[#0F4C5C] to-[#10B981] shadow-md'
                              : isFocused
                              ? 'bg-[#102135] shadow-sm'
                              : 'bg-gradient-to-t from-[#CBD5E1] to-[#E2E8F0] border border-[#94A3B8]/65'
                          }`}
                        >
                          {isPeak && (
                            <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#059669] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                              Puncak
                            </span>
                          )}
                          <span
                            className={`absolute left-1/2 -top-1.5 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-white shadow-sm transition-transform ${
                              isPeak
                                ? 'bg-[#34D399] scale-110'
                                : isFocused
                                ? 'bg-[#38BDF8] scale-125'
                                : 'bg-[#0D9488]'
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Label Jam + Ikon Waktu (selalu bersih & tidak tertutup tooltip) */}
              <div className="mt-2.5 grid grid-cols-6 gap-2.5 border-t border-[#CBD5E1] pt-2">
                {peakHours.slots.map((slot) => {
                  const isPeak = slot.orders > 0 && slot.orders === peakHours.maxOrders;
                  const isFocused = focusedHour === slot.label;
                  const SlotIcon = getSlotIcon(slot.min, isPeak);
                  return (
                    <button
                      key={slot.label}
                      type="button"
                      onMouseEnter={() => setHoveredHour(slot.label)}
                      onClick={() =>
                        setPinnedHour((prev) => (prev === slot.label ? null : slot.label))
                      }
                      className="flex flex-col items-center gap-0.5 cursor-pointer"
                    >
                      <SlotIcon
                        className={`h-3.5 w-3.5 ${
                          isPeak
                            ? 'text-[#059669]'
                            : isFocused
                            ? 'text-[#0284C7]'
                            : 'text-[#64748B]'
                        }`}
                      />
                      <span
                        className={`font-mono text-[10.5px] tabular-nums ${
                          isPeak || isFocused
                            ? 'font-extrabold text-[#102135]'
                            : 'font-semibold text-[#475569]'
                        }`}
                      >
                        {slot.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Panel Sorotan Jam (seirama dengan Spotlight di Menu Engineering Matrix) */}
              {activeHourSlot && (
                <div className="mt-3 rounded-xl border border-[#CBD5E1] bg-[#F1F5F9] p-3 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9.5px] font-bold ${activeHourSlot.statusBadgeClass}`}
                      >
                        {activeHourSlot.statusLabel}
                      </span>
                      <span className="font-bold text-[#102135]">
                        Jam {activeHourSlot.label}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold tabular-nums ${
                        activeHourSlot.vsAvgPct > 0
                          ? 'bg-[#ECFDF5] text-[#047857]'
                          : activeHourSlot.vsAvgPct < 0
                          ? 'bg-[#FFF1F2] text-[#9F1239]'
                          : 'bg-white text-[#475569]'
                      }`}
                    >
                      <TrendingUp className="h-3 w-3" />
                      {activeHourSlot.orders === 0
                        ? 'Kosong'
                        : `${activeHourSlot.vsAvgPct > 0 ? '+' : ''}${activeHourSlot.vsAvgPct}% vs rata-rata/slot`}
                    </span>
                  </div>

                  {/* Bar Komposisi Channel (warna identik Realita Channel) */}
                  <div className="mt-2.5">
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#CBD5E1]/70">
                      {activeHourSlot.channelBreakdown.length > 0 ? (
                        activeHourSlot.channelBreakdown.map((ch) => (
                          <div
                            key={ch.channel}
                            style={{
                              width: `${
                                activeHourSlot.omzet > 0
                                  ? (ch.omzet / activeHourSlot.omzet) * 100
                                  : 0
                              }%`,
                              backgroundColor: ch.color,
                            }}
                            title={`${ch.channel}: ${ch.pct}% (${formatIDR(ch.omzet)})`}
                            className="h-full transition-all duration-500"
                          />
                        ))
                      ) : (
                        <div className="h-full w-full bg-[#E2E8F0]" />
                      )}
                    </div>
                    {activeHourSlot.channelBreakdown.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-semibold text-[#334155]">
                        {activeHourSlot.channelBreakdown.map((ch) => (
                          <span key={ch.channel} className="inline-flex items-center gap-1">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: ch.color }}
                            />
                            <span>{ch.channel}</span>
                            <span className="font-mono font-bold text-[#102135] tabular-nums">
                              {ch.pct}%
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 3 Metrik Cepat */}
                  <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-[#CBD5E1] pt-2">
                    <div className="min-w-0">
                      <p className="text-[9.5px] font-semibold text-[#64748B]">Menu Terlaris</p>
                      <p className="truncate font-bold text-[#102135]">
                        {activeHourSlot.topMenu
                          ? `${activeHourSlot.topMenu.name} (${activeHourSlot.topMenu.qty})`
                          : '—'}
                      </p>
                    </div>
                    <div className="min-w-0 font-mono tabular-nums">
                      <p className="font-sans text-[9.5px] font-semibold text-[#64748B]">
                        Rata-rata / Ord
                      </p>
                      <p className="truncate font-bold text-[#102135]">
                        {activeHourSlot.avgOrder > 0
                          ? formatIDR(activeHourSlot.avgOrder)
                          : '—'}
                      </p>
                    </div>
                    <div className="min-w-0 font-mono tabular-nums">
                      <p className="font-sans text-[9.5px] font-semibold text-[#64748B]">
                        Laba Kotor Bersih
                      </p>
                      <p
                        className={`truncate font-bold ${
                          activeHourSlot.grossProfit >= 0 ? 'text-[#047857]' : 'text-[#BE123C]'
                        }`}
                      >
                        {activeHourSlot.orders > 0
                          ? formatIDR(activeHourSlot.grossProfit)
                          : '—'}
                      </p>
                    </div>
                  </div>

                  {/* Saran Aksi */}
                  <div className="mt-2 flex items-start gap-1.5 border-t border-[#CBD5E1]/80 pt-2 text-[10.5px] font-medium text-[#334155]">
                    <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]" />
                    <span className="leading-snug">{activeHourSlot.shiftAdvice}</span>
                  </div>
                </div>
              )}

              {/* Pill Navigasi Cepat */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#E2E8F0] pt-3">
                {peakHours.busiest && (
                  <button
                    type="button"
                    onClick={() =>
                      setPinnedHour((prev) =>
                        prev === peakHours.busiest.label ? null : peakHours.busiest.label
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition cursor-pointer ${
                      pinnedHour === peakHours.busiest.label
                        ? 'border-[#102135] bg-[#102135] text-white'
                        : 'border-[#10B981]/40 bg-[#ECFDF5] text-[#065F46] hover:border-[#059669]'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                    <span>Puncak</span>
                    <span className="font-mono tabular-nums opacity-90">
                      {peakHours.busiest.label} ({peakHours.busiest.sharePct}%)
                    </span>
                  </button>
                )}
                {peakHours.quietest && (
                  <button
                    type="button"
                    onClick={() =>
                      setPinnedHour((prev) =>
                        prev === peakHours.quietest.label ? null : peakHours.quietest.label
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition cursor-pointer ${
                      pinnedHour === peakHours.quietest.label
                        ? 'border-[#102135] bg-[#102135] text-white'
                        : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#334155] hover:border-[#64748B]'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-[#64748B]" />
                    <span>Santai</span>
                    <span className="font-mono tabular-nums opacity-90">
                      {peakHours.quietest.label}
                    </span>
                  </button>
                )}
                {pinnedHour && (
                  <button
                    type="button"
                    onClick={() => setPinnedHour(null)}
                    className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#102135] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#0D9488] cursor-pointer"
                  >
                    Lepas pin ×
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick-Restock Dock */}
      {hasCriticalStock && (
        <div
          style={{ animationDelay: '380ms' }}
          className="ov5-enter overflow-hidden rounded-2xl border border-[#14263E]/15 bg-white shadow-[0_6px_20px_-10px_rgba(16,33,53,0.14)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#FEFCE8] px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#CA8A04] text-white shadow-sm">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#102135]">
                  Restok Cepat ({operationalPulse.criticalStock.length} bahan kritis)
                </h2>
                <p className="text-[11px] font-medium text-[#854D0E]">
                  Sekali klik menambah +10 unit &amp; langsung mencatat pengeluaran bahan.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="rounded-lg border border-[#14263E]/20 bg-white px-3 py-1.5 text-xs font-bold text-[#102135] hover:bg-[#102135] hover:text-white transition cursor-pointer"
            >
              Semua stok →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {operationalPulse.criticalStock.map((item) => {
              const currentStock = item.stock ?? 0;
              const ratio = Math.min(
                100,
                Math.max(6, (currentStock / Math.max(1, item.minThreshold)) * 100)
              );
              const done = Boolean(restockedIds[item.id]);

              return (
                <div
                  key={item.id}
                  className="ov5-card-lift flex items-center justify-between gap-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-[#102135]">{item.name}</p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#CBD5E1]">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            ratio <= 35 ? 'bg-[#E11D48]' : 'bg-[#CA8A04]'
                          }`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10.5px] font-bold text-[#334155] tabular-nums shrink-0">
                        {currentStock}/{item.minThreshold} {item.unit}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickRestock(item)}
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 font-mono text-[10.5px] font-bold shadow-sm transition active:scale-95 whitespace-nowrap cursor-pointer ${
                      done
                        ? 'bg-[#059669] text-white'
                        : 'bg-[#102135] text-white hover:bg-[#0D9488]'
                    }`}
                  >
                    {done ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        Tercatat
                      </span>
                    ) : (
                      `+10 ${item.unit}`
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal: Atur Biaya BEP & Target */}
      <Modal
        open={isTargetOpen}
        onClose={() => setIsTargetOpen(false)}
        title={`Target & Biaya Tetap Harian · ${activeBranch.name}`}
        subtitle="Dipakai untuk menghitung kapan bisnis Anda tembus balik modal (BEP) setiap hari."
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
            <label className="block font-bold text-[#102135] mb-1">
              Biaya Tetap Operasional per Hari (Sewa + Gaji + Listrik/Gas)
            </label>
            <input
              type="number"
              min={0}
              step={10000}
              value={fixedCostInput}
              onChange={(e) => setFixedCostInput(Number(e.target.value) || 0)}
              className="w-full rounded-lg border border-[#14263E]/20 px-3 py-2 font-mono text-[#102135] tabular-nums focus:border-[#0D9488] focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-[#102135] mb-1">
              Target Omzet Harian (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={50000}
              value={revTargetInput}
              onChange={(e) => setRevTargetInput(Number(e.target.value) || 0)}
              className="w-full rounded-lg border border-[#14263E]/20 px-3 py-2 font-mono text-[#102135] tabular-nums focus:border-[#0D9488] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsTargetOpen(false)}
              className="rounded-lg border border-[#CBD5E1] px-4 py-2 font-bold text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#102135] px-4 py-2 font-bold text-white hover:bg-[#0D9488] transition-colors cursor-pointer"
            >
              Simpan Target
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
