import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calculator,
  Camera,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Compass,
  Copy,
  Database,
  FileJson,
  FileSpreadsheet,
  FileText,
  FileUp,
  Handshake,
  Landmark,
  Loader2,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Percent,
  RotateCcw,
  Search,
  Share2,
  ShoppingCart,
  Store,
  Users,
  Waves,
  X,
} from 'lucide-react';
import { BusinessProvider, useBusiness } from './store/BusinessContext';
import { parseMentaiGooCsvFiles } from './utils/mentaiGooCsvParser';
import {
  ANTIGRAVITY_PROMPT_TEMPLATE,
  parseKasirLokaJsonBundle,
} from './utils/antigravityReportFormat';
import { ModuleId } from './types';
import { OverviewModule } from './modules/OverviewModule';
import { PosModule } from './modules/PosModule';
import { KitchenModule } from './modules/KitchenModule';
import { SalesRecapModule } from './modules/SalesRecapModule';
import { CustomersModule } from './modules/CustomersModule';
import { InventoryModule } from './modules/InventoryModule';
import { CashflowModule } from './modules/CashflowModule';
import { AmbientMotionLayer } from './components/AmbientMotionLayer';
import { FinancialReportModule } from './modules/FinancialReportModule';
import { StaffManagementModule } from './modules/StaffManagementModule';
import {
  HppCalculatorModule,
  InvoiceGeneratorModule,
  PromoCalculatorModule,
  ShiftReportModule,
} from './modules/FnbToolsModules';
import { Modal } from './components/Modal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthOnboardingGate } from './components/AuthOnboardingGate';
import { StaffShell } from './components/StaffShell';
import { formatIDR } from './utils/format';

type NavSection = 'ops' | 'finance' | 'tools';

interface NavItem {
  id: ModuleId;
  label: string;
  section: NavSection;
  icon: React.ComponentType<{ className?: string }>;
  iconAnimClass: string;
  keywords: string;
  hint: string;
}

interface NavGroup {
  section: NavSection;
  title: string;
  items: NavItem[];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Beranda Bisnis',
    section: 'ops',
    icon: Compass,
    iconAnimClass: 'kl-ico-compass',
    keywords: 'beranda home bep harian menu engineering jam ramai food cost waste',
    hint: 'Cek BEP & matrix',
  },
  {
    id: 'pos',
    label: 'Aplikasi Kasir (POS)',
    section: 'ops',
    icon: ShoppingCart,
    iconAnimClass: 'kl-ico-cart',
    keywords: 'kasir pos transaksi jual order struk meja',
    hint: 'Input struk cepat',
  },
  {
    id: 'kitchen',
    label: 'Layar Dapur & Meja',
    section: 'ops',
    icon: ChefHat,
    iconAnimClass: 'kl-ico-chef',
    keywords: 'dapur kds antrean masak meja dine-in floor plan',
    hint: 'Antrean KDS live',
  },
  {
    id: 'inventory',
    label: 'Stok & Food Waste',
    section: 'ops',
    icon: Package,
    iconAnimClass: 'kl-ico-box',
    keywords: 'stok inventaris produk bahan baku setengah jadi restok produksi waste basi resep menu',
    hint: 'Stok & waste',
  },
  {
    id: 'team',
    label: 'Tim & Akun Karyawan',
    section: 'ops',
    icon: Users,
    iconAnimClass: 'kl-ico-users',
    keywords: 'tim karyawan staff kasir dapur produksi akun akses role preview',
    hint: 'Shift & akses',
  },
  {
    id: 'sales',
    label: 'Rekap Penjualan',
    section: 'finance',
    icon: FileSpreadsheet,
    iconAnimClass: 'kl-ico-doc',
    keywords: 'rekap penjualan omzet riwayat invoice channel',
    hint: 'Riwayat transaksi',
  },
  {
    id: 'cashflow',
    label: 'Cashflow Bisnis',
    section: 'finance',
    icon: Landmark,
    iconAnimClass: 'kl-ico-bank',
    keywords: 'cashflow kas bank qris saldo modal hutang aset pengeluaran pemasukan',
    hint: 'Kas & QRIS',
  },
  {
    id: 'reports',
    label: 'Laporan Keuangan',
    section: 'finance',
    icon: BarChart3,
    iconAnimClass: 'kl-ico-bars',
    keywords: 'laporan keuangan laba rugi neraca arus kas buku besar piutang pajak',
    hint: 'Laba rugi & neraca',
  },
  {
    id: 'customers',
    label: 'Mitra & Pelanggan',
    section: 'finance',
    icon: Handshake,
    iconAnimClass: 'kl-ico-shake',
    keywords: 'pelanggan member loyalty tier supplier vendor',
    hint: 'Member & vendor',
  },
  {
    id: 'hpp',
    label: 'Kalkulator HPP Resep',
    section: 'tools',
    icon: Calculator,
    iconAnimClass: 'kl-ico-calc',
    keywords: 'hpp modal resep harga jual gofood grabfood margin',
    hint: 'Hitung margin',
  },
  {
    id: 'promo',
    label: 'Simulasi Promo',
    section: 'tools',
    icon: Percent,
    iconAnimClass: 'kl-ico-percent',
    keywords: 'promo diskon bundling bogo break even',
    hint: 'Simulasi diskon',
  },
  {
    id: 'invoice',
    label: 'Invoice Catering',
    section: 'tools',
    icon: FileText,
    iconAnimClass: 'kl-ico-doc',
    keywords: 'invoice tagihan catering b2b cetak pdf',
    hint: 'Tagihan B2B',
  },
  {
    id: 'shift',
    label: 'Laporan Shift Kasir',
    section: 'tools',
    icon: Clock,
    iconAnimClass: 'kl-ico-clock',
    keywords: 'shift kasir uang laci buka tutup selisih kas',
    hint: 'Rekonsiliasi laci',
  },
];

function getInitials(name?: string | null, email?: string | null): string {
  const src = (name || email || 'KL').trim();
  const parts = src.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

function triggerMacRipple(e: React.MouseEvent<HTMLElement>, dark = false) {
  const target = e.currentTarget;
  const rect = target.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 1.1;
  const ripple = document.createElement('span');
  ripple.className = dark ? 'kl-mac-ripple kl-mac-ripple-dark' : 'kl-mac-ripple';
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
  ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
  target.appendChild(ripple);
  window.setTimeout(() => ripple.remove(), 540);
}

function updateCardCursorVars(e: React.PointerEvent<HTMLElement>, tiltDeg = 2.0) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
  const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
  const rx = ((0.5 - py) * tiltDeg * 2).toFixed(2);
  const ry = ((px - 0.5) * tiltDeg * 2).toFixed(2);
  el.style.setProperty('--hx', `${(px * 100).toFixed(1)}%`);
  el.style.setProperty('--hy', `${(py * 100).toFixed(1)}%`);
  el.style.setProperty('--rx', `${rx}deg`);
  el.style.setProperty('--ry', `${ry}deg`);
}

function resetCardCursorVars(e: React.PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  el.style.setProperty('--rx', '0deg');
  el.style.setProperty('--ry', '0deg');
}

function CursorFollowerAura({ disabled }: { disabled: boolean }) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const orbRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (disabled) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let targetX = -320;
    let targetY = -320;
    let orbX = -320;
    let orbY = -320;
    let haloX = -320;
    let haloY = -320;
    let visible = false;
    let pressed = false;
    let interactive = false;
    let rafId = 0;

    const spawnBloom = (x: number, y: number, isInteractive: boolean) => {
      const container = layerRef.current;
      if (!container) return;
      const bloom = document.createElement('div');
      bloom.className = 'kl-cursor-bloom';
      bloom.style.left = `${x}px`;
      bloom.style.top = `${y}px`;
      bloom.style.width = isInteractive ? '110px' : '84px';
      bloom.style.height = isInteractive ? '110px' : '84px';
      container.appendChild(bloom);
      window.setTimeout(() => bloom.remove(), 620);
    };

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      visible = true;

      const el = e.target as HTMLElement | null;
      interactive = Boolean(
        el?.closest('button, a, select, input, [role="button"], [data-cursor="interactive"]')
      );
    };

    const onDown = (e: PointerEvent) => {
      pressed = true;
      const el = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        el?.closest('button, a, select, input, [role="button"], [data-cursor="interactive"]')
      );
      spawnBloom(e.clientX, e.clientY, isInteractive);
    };

    const onUp = () => {
      pressed = false;
    };

    const onLeave = () => {
      visible = false;
      if (orbRef.current) orbRef.current.style.opacity = '0';
      if (haloRef.current) haloRef.current.style.opacity = '0';
    };

    const tick = () => {
      if (visible) {
        orbX += (targetX - orbX) * 0.14;
        orbY += (targetY - orbY) * 0.14;
        haloX += (targetX - haloX) * 0.075;
        haloY += (targetY - haloY) * 0.075;

        const orbScale = pressed ? 0.86 : interactive ? 1.24 : 1;
        const haloScale = pressed ? 0.92 : interactive ? 1.18 : 1;

        if (orbRef.current) {
          orbRef.current.style.opacity = interactive ? '0.42' : '0.28';
          orbRef.current.style.transform = `translate3d(${orbX}px, ${orbY}px, 0) translate(-50%, -50%) scale(${orbScale})`;
        }
        if (haloRef.current) {
          haloRef.current.style.opacity = interactive ? '0.32' : '0.2';
          haloRef.current.style.transform = `translate3d(${haloX}px, ${haloY}px, 0) translate(-50%, -50%) scale(${haloScale})`;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerleave', onLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, [disabled]);

  if (disabled) return null;

  return (
    <div
      ref={layerRef}
      className="no-print pointer-events-none fixed inset-0 z-[90] hidden md:block overflow-hidden"
    >
      <div
        ref={haloRef}
        className="fixed left-0 top-0 h-60 w-60 rounded-full opacity-0 transition-[opacity] duration-300 will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(186,230,253,0.18) 0%, rgba(167,243,208,0.09) 46%, transparent 76%)',
          filter: 'blur(30px)',
        }}
      />

      <div
        ref={orbRef}
        className="fixed left-0 top-0 h-28 w-28 rounded-full opacity-0 transition-[opacity] duration-200 will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(125,211,252,0.13) 42%, transparent 78%)',
          filter: 'blur(16px)',
        }}
      />
    </div>
  );
}

function ProfileAvatar({
  name,
  email,
  photoUrl,
  onPickPhoto,
  size = 'sm',
}: {
  name?: string | null;
  email?: string | null;
  photoUrl?: string | null;
  onPickPhoto: (url: string) => void;
  size?: 'sm' | 'lg';
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const initials = getInitials(name, email);
  const displayName = name || email || 'Pemilik Usaha';
  const showPhoto = Boolean(photoUrl) && !imgFailed;
  const boxClass =
    size === 'lg' ? 'h-16 w-16 rounded-2xl text-base' : 'h-9 w-9 rounded-xl text-xs';

  return (
    <div className="relative group shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          triggerMacRipple(e);
          inputRef.current?.click();
        }}
        title="Ganti foto profil"
        className={`kl-macos-press relative ${boxClass} overflow-hidden border border-white/25 bg-white/10 font-extrabold text-white transition duration-200 hover:border-white/60 cursor-pointer`}
      >
        {showPhoto ? (
          <img
            src={photoUrl!}
            alt={displayName}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center">{initials}</span>
        )}
        {size === 'lg' && (
          <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-[#0F1F35]/85 py-0.5 text-[8px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
            <Camera className="h-2.5 w-2.5" />
            <span>Foto</span>
          </span>
        )}
      </button>
      <span
        title="Online"
        className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#102036] bg-emerald-400"
      />
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setImgFailed(false);
          onPickPhoto(URL.createObjectURL(file));
        }}
      />
    </div>
  );
}

function DashboardShell() {
  const {
    user,
    localPreview,
    authReady,
    cloudLoading,
    cloudBusy,
    onboardingCompleted,
    accountMode,
    staffPreviewMode,
    signOut,
    initializeEmptyBusiness,
    loadDemoData,
    importMentaiGooReports,
    importJsonReportBundle,
    state,
    activeBranch,
    setActiveBranch,
  } = useBusiness();

  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [sidebarFilter, setSidebarFilter] = useState('');
  const [hoveredNavId, setHoveredNavId] = useState<ModuleId | null>(null);
  const [clickedNavId, setClickedNavId] = useState<ModuleId | null>(null);
  const [quietSidebarMotion, setQuietSidebarMotion] = useState(false);
  const [profileDashboardOpen, setProfileDashboardOpen] = useState(false);
  const [profileOpeningAnim, setProfileOpeningAnim] = useState(false);
  const [profileTab, setProfileTab] = useState<'overview' | 'outlet'>('overview');
  const [profileTabDir, setProfileTabDir] = useState<'left' | 'right'>('right');
  const [emailCopied, setEmailCopied] = useState(false);
  const [summaryCopied, setSummaryCopied] = useState(false);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [outletPulse, setOutletPulse] = useState(false);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [freshOutletName, setFreshOutletName] = useState('');
  const [freshCapital, setFreshCapital] = useState('1000000');
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [localPhotoUrl, setLocalPhotoUrl] = useState<string | null>(null);
  const [jsonFile, setJsonFile] = useState<File | null>(null);
  const [jsonMode, setJsonMode] = useState<'merge' | 'replace'>('merge');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [promptCopied, setPromptCopied] = useState(false);
  const [csvCashflowFile, setCsvCashflowFile] = useState<File | null>(null);
  const [csvStockFile, setCsvStockFile] = useState<File | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [atmosphereTheme, setAtmosphereTheme] = useState<'teal' | 'espresso' | 'aurora'>(() => {
    try {
      const saved = window.localStorage.getItem('kl_theme');
      if (saved === 'teal' || saved === 'espresso' || saved === 'aurora') return saved;
    } catch {
      // ignore storage errors
    }
    return 'teal';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-kl-theme', atmosphereTheme);
    try {
      window.localStorage.setItem('kl_theme', atmosphereTheme);
    } catch {
      // ignore storage errors
    }
  }, [atmosphereTheme]);

  const themeOptions: Array<{
    id: 'teal' | 'espresso' | 'aurora';
    label: string;
    swatch: string;
  }> = [
    {
      id: 'teal',
      label: 'Teal',
      swatch: 'linear-gradient(135deg, #2dd4bf 0%, #0f766e 55%, #0b192c 100%)',
    },
    {
      id: 'espresso',
      label: 'Espresso',
      swatch: 'linear-gradient(135deg, #f5b971 0%, #9a5b28 55%, #1f1612 100%)',
    },
    {
      id: 'aurora',
      label: 'Aurora',
      swatch: 'linear-gradient(135deg, #60a5fa 0%, #1d5ca8 52%, #a78bfa 100%)',
    },
  ];

  const cycleAtmosphereTheme = () => {
    setAtmosphereTheme((curr) =>
      curr === 'teal' ? 'espresso' : curr === 'espresso' ? 'aurora' : 'teal'
    );
  };

  const activeBranchId = activeBranch?.id ?? '';
  const activeDailyFixedCost = activeBranch?.dailyFixedCost ?? 300000;

  const activeKitchenCount = useMemo(
    () =>
      state.kitchenTickets.filter(
        (t) => t.branchId === activeBranchId && t.status !== 'selesai'
      ).length,
    [state.kitchenTickets, activeBranchId]
  );

  const criticalStockCount = useMemo(
    () =>
      state.products.filter((p) => p.stock !== null && p.stock <= p.minThreshold).length,
    [state.products]
  );

  const todaySummary = useMemo(() => {
    const branchSales = state.sales.filter((s) => s.branchId === activeBranchId);
    const todayStr = new Date().toISOString().slice(0, 10);
    const liveToday = branchSales.filter((s) => s.date.startsWith(todayStr));
    const rows =
      liveToday.length > 0
        ? liveToday
        : branchSales.filter((s) => s.date.startsWith('2026-12-17'));
    const revenue = rows.reduce((sum, t) => sum + t.total, 0);
    const contrib = rows.reduce(
      (sum, t) => sum + (t.total - t.totalHpp - t.channelFee),
      0
    );
    const bepPct = Math.min(
      100,
      Math.max(0, Math.round((contrib / Math.max(1, activeDailyFixedCost)) * 100))
    );
    return { revenue, bepPct, txCount: rows.length };
  }, [state.sales, activeBranchId, activeDailyFixedCost]);

  const weeklyPulse = useMemo(() => {
    const branchSales = state.sales.filter((s) => s.branchId === activeBranchId);
    const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    const todayIdx = (new Date().getDay() + 6) % 7;
    const buckets = days.map((label, idx) => ({
      label,
      total: 0,
      isToday: idx === todayIdx,
    }));
    branchSales.forEach((tx, i) => {
      const d = new Date(tx.date);
      const dayIdx = Number.isNaN(d.getTime()) ? i % 7 : (d.getDay() + 6) % 7;
      buckets[dayIdx].total += tx.total;
    });
    const max = Math.max(1, ...buckets.map((b) => b.total));
    const peakTotal = Math.max(...buckets.map((b) => b.total));
    return buckets.map((b) => ({
      ...b,
      pct: Math.round((b.total / max) * 100),
      isPeak: peakTotal > 0 && b.total === peakTotal,
    }));
  }, [state.sales, activeBranchId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    const matchedModules = NAV_ITEMS.filter(
      (n) => !q || n.label.toLowerCase().includes(q) || n.keywords.includes(q)
    );
    const matchedProducts = q
      ? state.products
          .filter(
            (p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
          )
          .slice(0, 5)
      : [];
    const matchedCustomers = q
      ? state.customers
          .filter(
            (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
          )
          .slice(0, 4)
      : [];
    const matchedSales = q
      ? state.sales
          .filter(
            (s) =>
              s.invoiceNo.toLowerCase().includes(q) ||
              s.customerName.toLowerCase().includes(q)
          )
          .slice(0, 4)
      : [];
    return { matchedModules, matchedProducts, matchedCustomers, matchedSales };
  }, [commandQuery, state.products, state.customers, state.sales]);

  const filteredSidebarItems = useMemo(() => {
    const q = sidebarFilter.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter(
      (i) => i.label.toLowerCase().includes(q) || i.keywords.includes(q)
    );
  }, [sidebarFilter]);

  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        section: 'ops',
        title: 'Operasional Outlet',
        items: filteredSidebarItems.filter((i) => i.section === 'ops'),
      },
      {
        section: 'finance',
        title: 'Keuangan & Mitra',
        items: filteredSidebarItems.filter((i) => i.section === 'finance'),
      },
      {
        section: 'tools',
        title: 'Alat Bisnis F&B',
        items: filteredSidebarItems.filter((i) => i.section === 'tools'),
      },
    ],
    [filteredSidebarItems]
  );

  if (!localPreview && (!authReady || !user || cloudLoading || !onboardingCompleted || state.branches.length === 0)) {
    return <AuthOnboardingGate />;
  }

  if (accountMode === 'staff' || staffPreviewMode) {
    return <StaffShell />;
  }

  const openProfileWithAnim = () => {
    setProfileOpeningAnim(true);
    setProfileDashboardOpen(true);
    window.setTimeout(() => setProfileOpeningAnim(false), 680);
  };

  const handleSwitchBranch = (branchId: string) => {
    setActiveBranch(branchId);
    setOutletPulse(true);
    window.setTimeout(() => setOutletPulse(false), 680);
  };

  const navigateTo = (id: ModuleId) => {
    setClickedNavId(id);
    window.setTimeout(() => {
      setClickedNavId((curr) => (curr === id ? null : curr));
    }, 420);
    setActiveModule(id);
    setMobileNavOpen(false);
    setCommandOpen(false);
    setCommandQuery('');
    setProfileDashboardOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopySnapshot = () => {
    const text = [
      `KasirLoka — ${activeBranch.name}`,
      `Omzet Hari Ini: ${formatIDR(todaySummary.revenue)} (${todaySummary.txCount} struk)`,
      `Progress BEP: ${todaySummary.bepPct}%`,
      `Antrean Dapur: ${activeKitchenCount} · Stok Kritis: ${criticalStockCount}`,
    ].join('\n');
    void navigator.clipboard?.writeText(text);
    setSummaryCopied(true);
    setSyncToast('Ringkasan outlet tersalin untuk dibagikan.');
    window.setTimeout(() => {
      setSummaryCopied(false);
      setSyncToast(null);
    }, 2600);
  };

  const handleResetToEmpty = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = freshOutletName.trim() || 'Outlet Utama';
    await initializeEmptyBusiness({
      name,
      address: '',
      initialCapital: Math.max(0, Number(freshCapital) || 0),
      dailyFixedCost: 300000,
      dailyRevenueTarget: 1000000,
      bankAccount: '',
    });
    setFreshOutletName('');
    setWorkspaceModalOpen(false);
  };

  const handleLoadDemo = async () => {
    await loadDemoData();
    setWorkspaceModalOpen(false);
  };

  const handleCopyAntigravityPrompt = async () => {
    try {
      await navigator.clipboard.writeText(ANTIGRAVITY_PROMPT_TEMPLATE);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 3500);
    } catch {
      const el = document.createElement('textarea');
      el.value = ANTIGRAVITY_PROMPT_TEMPLATE;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 3500);
    }
  };

  const handleImportJsonBundle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jsonFile) {
      setJsonError('Pilih file .json hasil konversi Antigravity terlebih dahulu.');
      return;
    }
    setJsonError(null);
    try {
      const rawText = await jsonFile.text();
      const bundle = parseKasirLokaJsonBundle(rawText, activeBranch.id);
      const result = await importJsonReportBundle(bundle, jsonMode);
      if (result) {
        setSyncToast(
          `Impor ${bundle.periodLabel} berhasil (${jsonMode === 'merge' ? 'Mode Gabung Multi-Bulan' : 'Mode Ganti'}): ${result.products} produk, ${result.sales} penjualan, ${result.cashflow} cashflow tersimpan.`
        );
        setJsonFile(null);
        setWorkspaceModalOpen(false);
        setTimeout(() => setSyncToast(null), 7000);
      }
    } catch (err) {
      setJsonError(
        err instanceof Error
          ? `Gagal membaca JSON: ${err.message}`
          : 'Format file JSON tidak sesuai standar KasirLoka.'
      );
    }
  };

  const handleImportCustomCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvCashflowFile || !csvStockFile) {
      setCsvError('Pilih kedua file CSV (Laporan Cashflow/Penjualan dan Manajemen Stok).');
      return;
    }
    setCsvError(null);
    try {
      const [cfText, stText] = await Promise.all([
        csvCashflowFile.text(),
        csvStockFile.text(),
      ]);
      const parsed = parseMentaiGooCsvFiles(cfText, stText);
      const synced = await importMentaiGooReports(parsed);
      if (synced) {
        setSyncToast(
          `Import CSV selesai: ${synced.summary.stockItemCount} item stok & omzet ${synced.summary.periodLabel} tersimpan di cloud.`
        );
        setCsvCashflowFile(null);
        setCsvStockFile(null);
        setWorkspaceModalOpen(false);
        setTimeout(() => setSyncToast(null), 6000);
      }
    } catch {
      setCsvError('Format file CSV tidak dikenali. Pastikan file berasal dari ekspor laporan Mentai Goo.');
    }
  };

  const bepClamped = Math.min(100, Math.max(0, todaySummary.bepPct));
  const gaugeRadius = 11;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset = gaugeCircumference * (1 - bepClamped / 100);
  const bepStatusLabel =
    bepClamped >= 100 ? 'TARGET TERCAPAI' : bepClamped >= 70 ? 'HAMPIR BEP' : 'ON TRACK';

  const outletHealth =
    criticalStockCount === 0 && activeKitchenCount <= 4
      ? { label: 'Optimal', cls: 'bg-emerald-400/15 text-emerald-200 ring-emerald-300/30' }
      : { label: 'Perlu Cek', cls: 'bg-amber-300/15 text-amber-200 ring-amber-300/35' };

  const activePulseDay = weeklyPulse.find((x) => x.label === hoveredDay);

  const renderNavButton = (item: NavItem, idx: number, collapsed: boolean) => {
    const Icon = item.icon;
    const active = activeModule === item.id;
    const isHovered = hoveredNavId === item.id;
    const isClicked = clickedNavId === item.id;
    const badge =
      item.id === 'kitchen'
        ? activeKitchenCount
        : item.id === 'inventory'
        ? criticalStockCount
        : 0;

    const badgeClass = active
      ? 'bg-slate-900 text-white shadow-sm'
      : 'bg-rose-500/20 text-rose-200 border border-rose-400/30';

    return (
      <div
        key={item.id}
        onMouseEnter={() => setHoveredNavId(item.id)}
        onMouseLeave={() => setHoveredNavId(null)}
        className="relative group/nav"
      >
        <button
          type="button"
          onClick={() => navigateTo(item.id)}
          className={`kl-nav-row relative flex w-full items-center justify-between gap-2 overflow-hidden rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap cursor-pointer ${
            active
              ? 'kl-nav-active bg-white text-[#0d1b2d] font-semibold'
              : 'text-slate-200/85 hover:bg-white/[0.11] hover:text-white hover:translate-x-1.5'
          } ${collapsed ? 'justify-center px-2 hover:translate-x-0' : ''} ${
            isClicked ? 'scale-[0.96]' : ''
          }`}
          style={{
            boxShadow: !active && isHovered ? 'inset 0 1px 0 rgba(255,255,255,0.22)' : undefined,
          }}
        >
          {active && !collapsed && (
            <span
              className="kl-nav-active-bar absolute left-1 top-2 bottom-2 w-[3.5px] rounded-full"
              style={{
                backgroundColor: 'var(--accent)',
                boxShadow: '0 0 10px var(--accent-glow)',
              }}
            />
          )}

          {!active && !collapsed && isHovered && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-2 bottom-2 w-[2.5px] rounded-full opacity-90"
              style={{
                backgroundColor: 'var(--accent-bright)',
                boxShadow: '0 0 12px var(--accent-bright)',
              }}
            />
          )}

          <span className="relative z-10 flex items-center gap-2.5 min-w-0">
            <span
              className={`kl-nav-icon flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                active
                  ? 'shadow-sm'
                  : 'bg-white/[0.08] text-slate-200/90 group-hover/nav:bg-white/[0.16] group-hover/nav:text-white'
              }`}
              style={
                active
                  ? {
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }
                  : undefined
              }
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
            {!collapsed && (
              <span className="flex flex-col items-start min-w-0">
                <span className="truncate leading-tight">{item.label}</span>
                {!active && isHovered && (
                  <span className="kl-nav-hint text-[9px] font-normal text-slate-300/80 leading-tight">
                    {item.hint}
                  </span>
                )}
              </span>
            )}
          </span>

          {!collapsed && badge > 0 && (
            <span
              className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums shrink-0 ${badgeClass}`}
            >
              {badge}
            </span>
          )}
        </button>

        {collapsed && (
          <div className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-50 -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-xl border border-white/25 bg-[#0b192c]/95 px-3 py-1.5 text-[11px] font-bold text-white opacity-0 shadow-2xl backdrop-blur-md transition-all duration-150 group-hover/nav:translate-x-0 group-hover/nav:opacity-100">
            {item.label}
          </div>
        )}
      </div>
    );
  };

  const renderSidebarLinks = (collapsed: boolean) => (
    <div className="relative z-10 flex flex-1 flex-col justify-between overflow-y-auto px-3 py-3.5">
      <div className="space-y-4">
        {!collapsed && (
          <>
            <button
              type="button"
              onClick={() => navigateTo('overview')}
              className="kl-btn-shine relative w-full overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-white/[0.13] via-white/[0.06] to-white/[0.02] p-3 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_28px_-14px_rgba(0,0,0,0.65)] backdrop-blur-md hover:border-white/30 hover:from-white/[0.17] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-white/90">
                    <span
                      className="h-1.5 w-1.5 rounded-full animate-pulse"
                      style={{
                        backgroundColor: 'var(--accent-bright)',
                        boxShadow: '0 0 8px var(--accent-bright)',
                      }}
                    />
                    <span>BEP Hari Ini</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-300/80">
                    <span>{bepStatusLabel === 'TARGET TERCAPAI' ? 'Tercapai' : bepStatusLabel === 'HAMPIR BEP' ? 'Mendekati' : 'Berjalan'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{todaySummary.txCount} struk</span>
                  </div>
                </div>

                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
                  <svg className="h-9 w-9 -rotate-90" viewBox="0 0 28 28" aria-hidden="true">
                    <circle
                      cx="14"
                      cy="14"
                      r={gaugeRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="2.6"
                    />
                    <circle
                      cx="14"
                      cy="14"
                      r={gaugeRadius}
                      fill="none"
                      stroke={bepClamped >= 100 ? '#34d399' : 'var(--accent-bright)'}
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeDasharray={gaugeCircumference}
                      strokeDashoffset={gaugeDashOffset}
                      className="transition-all duration-700"
                      style={{
                        filter: 'drop-shadow(0 0 5px var(--accent-glow))',
                      }}
                    />
                  </svg>
                  <span className="absolute font-mono text-[9px] font-bold text-white tabular-nums">
                    {bepClamped}%
                  </span>
                </div>
              </div>

              <p className="mt-2 font-mono text-sm font-bold text-white tabular-nums">
                {formatIDR(todaySummary.revenue)}
              </p>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/12">
                <div
                  className="kl-bep-progress-flow h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(6, bepClamped))}%` }}
                />
              </div>
            </button>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/60" />
              <input
                type="text"
                value={sidebarFilter}
                onChange={(e) => setSidebarFilter(e.target.value)}
                placeholder="Cari menu cepat..."
                className="w-full rounded-xl border border-white/15 bg-[#0F1F35]/75 py-2 pl-8 pr-7 text-[11px] text-white placeholder:text-white/50 focus:border-white/65 focus:outline-none"
              />
              {sidebarFilter && (
                <button
                  type="button"
                  onClick={() => setSidebarFilter('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </>
        )}

        {navGroups.map((group) => {
          if (group.items.length === 0) return null;
          return (
            <div key={group.section} className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/65">
                  {group.title}
                </p>
              )}
              {group.items.map((item, idx) => renderNavButton(item, idx, collapsed))}
            </div>
          );
        })}
      </div>

      <div className="mt-5 space-y-2.5 border-t border-white/10 pt-3">
        {!collapsed ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2 backdrop-blur-sm">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/60">
              Suasana
            </span>
            <div className="flex items-center gap-1.5" role="group" aria-label="Pilih suasana warna">
              {themeOptions.map((opt) => {
                const selected = atmosphereTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAtmosphereTheme(opt.id)}
                    title={`Tema ${opt.label}`}
                    aria-pressed={selected}
                    className={`flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                      selected
                        ? 'bg-white/20 text-white ring-1 ring-white/55 shadow-[0_0_12px_-2px_var(--accent-glow)]'
                        : 'text-white/65 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full shrink-0 ring-1 ring-white/45"
                      style={{ background: opt.swatch }}
                    />
                    <span className={selected ? 'inline whitespace-nowrap' : 'sr-only'}>
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={cycleAtmosphereTheme}
              title={`Ganti suasana (saat ini: ${themeOptions.find((t) => t.id === atmosphereTheme)?.label})`}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.14] cursor-pointer"
            >
              <span
                className="h-4 w-4 rounded-full ring-1 ring-white/55 shadow-[0_0_10px_var(--accent-glow)]"
                style={{
                  background: themeOptions.find((t) => t.id === atmosphereTheme)?.swatch,
                }}
              />
            </button>
          </div>
        )}
        <div
          onPointerMove={(e) => !collapsed && updateCardCursorVars(e, 2.0)}
          onPointerLeave={resetCardCursorVars}
          onClick={(e) => {
            if (!collapsed) {
              triggerMacRipple(e);
              openProfileWithAnim();
            }
          }}
          role={!collapsed ? 'button' : undefined}
          tabIndex={!collapsed ? 0 : undefined}
          onKeyDown={(e) => {
            if (!collapsed && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              openProfileWithAnim();
            }
          }}
          className={`kl-macos-press relative flex items-center gap-2 overflow-hidden rounded-2xl border border-white/15 bg-white/[0.06] p-2 transition-all duration-200 hover:border-white/35 hover:bg-white/[0.11] ${
            !collapsed ? 'cursor-pointer justify-between' : 'justify-center'
          }`}
        >
          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            <ProfileAvatar
              name={user?.displayName || 'Mode Preview'}
              email={user?.email || 'preview@kasirloka.local'}
              photoUrl={localPhotoUrl ?? user?.photoURL ?? null}
              onPickPhoto={setLocalPhotoUrl}
            />
            {!collapsed && (
              <div className="min-w-0 text-left">
                <p className="truncate text-xs font-bold text-white">
                  {user?.displayName || (localPreview ? 'Mode Preview' : 'Pemilik Usaha')}
                </p>
                <p className="truncate text-[10px] text-slate-300/75">{activeBranch.name}</p>
              </div>
            )}
          </div>

          {!collapsed && (
            <div
              className="relative z-10 flex items-center gap-0.5 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={(e) => {
                  triggerMacRipple(e);
                  setWorkspaceModalOpen(true);
                }}
                title="Kelola Data Workspace"
                className="kl-macos-press relative overflow-hidden flex h-7 w-7 items-center justify-center rounded-lg text-slate-300/80 transition hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Database className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  triggerMacRipple(e);
                  void signOut();
                }}
                title="Keluar akun Google"
                className="kl-macos-press relative overflow-hidden flex h-7 w-7 items-center justify-center rounded-lg text-slate-300/80 transition hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderSidebarLightBg = () => (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Subtle architectural grid texture */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,1) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      {/* Flowing volumetric aurora curtains */}
      <div className="kl-sb-aurora-1 absolute -top-24 -left-16 h-80 w-80 rounded-full" />
      <div className="kl-sb-aurora-2 absolute bottom-4 -right-24 h-80 w-80 rounded-full" />
      <div className="kl-sb-aurora-3 absolute top-[38%] -left-20 h-64 w-64 rounded-full" />
      {/* Sweeping diagonal volumetric light shaft */}
      <div className="kl-sb-shaft absolute -top-[10%] left-0 h-[130%] w-24" />
      {/* Live cursor-tracked spotlight inside sidebar */}
      <div className="kl-sb-spotlight absolute inset-0" />
      {/* Soft top glass sheen */}
      <div
        className="absolute inset-x-0 top-0 h-36 opacity-50"
        style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, transparent 100%)',
        }}
      />
      {/* Animated vertical glowing edge ribbon */}
      <div className="kl-sb-edge-light absolute top-0 bottom-0 right-0 w-[1.5px]" />
    </div>
  );

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule);

  return (
    <div
      data-kl-theme={atmosphereTheme}
      className="kl-app-canvas relative min-h-screen text-slate-900 flex"
    >
      {/* Global Volumetric Sunlight Rays, Bokeh, Cursor Light Halo, Scroll Progress & Dual-Ring Ripples */}
      <AmbientMotionLayer />
      {/* Subtle architectural dot matrix */}
      <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="kl-canvas-dots absolute inset-0" />
      </div>

      <style>{`
        @keyframes klHintSlideIn {
          from { opacity: 0; transform: translateY(2px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes klModalSpringIn {
          from { opacity: 0; transform: translateY(8px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes klViewEnter {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes klTabSlideFromRight {
          from { opacity: 0; transform: translateX(14px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes klTabSlideFromLeft {
          from { opacity: 0; transform: translateX(-14px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes klPulseBarRise {
          from { transform: scaleY(0.2); opacity: 0.55; }
          to { transform: scaleY(1); opacity: 1; }
        }
        .kl-macos-press {
          transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease, border-color 180ms ease, background-color 180ms ease;
        }
        .kl-macos-press:active {
          transform: scale(0.98);
        }
        .kl-view-enter {
          animation: klViewEnter 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .kl-tab-slide-right {
          animation: klTabSlideFromRight 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .kl-tab-slide-left {
          animation: klTabSlideFromLeft 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .kl-nav-hint {
          animation: klHintSlideIn 180ms ease-out both;
        }
        .kl-modal-enter {
          animation: klModalSpringIn 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .kl-pulse-bar {
          transform-origin: bottom;
          animation: klPulseBarRise 440ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .kl-dock-item {
          transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), border-color 180ms ease, background-color 180ms ease;
        }
        .kl-dock-item:hover {
          transform: translateY(-1px);
          border-color: #cbd5e1;
        }
        @media (prefers-reduced-motion: reduce) {
          .kl-view-enter, .kl-tab-slide-right, .kl-tab-slide-left, .kl-modal-enter, .kl-pulse-bar, .kl-nav-hint {
            animation: none !important;
          }
        }
      `}</style>

      {/* Desktop Living Light Sidebar */}
      <aside
        className={`no-print kl-sidebar-live relative hidden lg:flex flex-col overflow-visible border-r border-white/[0.1] text-slate-100 shrink-0 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[268px]'
        }`}
      >
        {renderSidebarLightBg()}

        <div className="relative z-10 flex h-16 items-center justify-between border-b border-white/[0.08] px-4">
          <button
            type="button"
            onClick={() => navigateTo('overview')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer rounded-xl px-1 py-0.5"
          >
            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
              <span aria-hidden="true" className="kl-brand-halo absolute -inset-1 rounded-xl" />
              <svg
                width="30"
                height="30"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="relative z-10 shrink-0 rounded-lg shadow-md"
              >
                <rect width="28" height="28" rx="8" fill="#FFFFFF" />
                <path
                  d="M8.5 18.5L13.5 9.5L18.5 18.5M10.5 15.5H16.5"
                  stroke="#0F1E32"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="20" cy="9.5" r="2" fill="var(--accent)" />
              </svg>
            </div>

            {!sidebarCollapsed && (
              <div className="text-left">
                <span className="font-display text-base font-bold tracking-tight text-white block leading-none">
                  KasirLoka
                </span>
                <span className="mt-1 block text-[10px] font-medium text-white/60">
                  Operasional F&amp;B
                </span>
              </div>
            )}
          </button>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="fnb-press flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              title="Ciutkan sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="relative z-10 flex justify-center pt-3">
            <button
              type="button"
              onClick={(e) => {
                triggerMacRipple(e);
                setSidebarCollapsed(false);
              }}
              className="kl-macos-press relative overflow-hidden flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
              title="Perluas sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}
        {renderSidebarLinks(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex lg:hidden bg-slate-950/60 backdrop-blur-[1px]"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className={`kl-sidebar-live relative flex h-full w-72 max-w-[85vw] flex-col overflow-hidden text-slate-100 shadow-2xl ${
              quietSidebarMotion ? 'kl-sidebar-quiet' : ''
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarLightBg()}
            <div className="relative z-10 flex h-16 items-center justify-between border-b border-white/10 px-4">
              <div className="flex items-center gap-2.5">
                <div className="relative flex h-7 w-7 shrink-0 items-center justify-center">
                  <span aria-hidden="true" className="kl-brand-halo absolute -inset-1 rounded-lg" />
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 28 28"
                    fill="none"
                    aria-hidden="true"
                    className="relative z-10 shrink-0 rounded-lg shadow-md"
                  >
                    <rect width="28" height="28" rx="8" fill="#FFFFFF" />
                    <path
                      d="M8.5 18.5L13.5 9.5L18.5 18.5M10.5 15.5H16.5"
                      stroke="#0F1E32"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="20" cy="9.5" r="2" fill="var(--accent)" />
                  </svg>
                </div>
                <span className="font-display text-lg font-extrabold text-white">KasirLoka</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderSidebarLinks(false)}
          </aside>
        </div>
      )}

      {/* Right Column: Clean Top Bar + Viewport */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/75 bg-white/80 px-4 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="fnb-press flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0F1E32] hover:bg-slate-50 lg:hidden"
              aria-label="Buka navigasi"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
              <span className="hidden sm:inline font-medium text-slate-400">KasirLoka</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-semibold text-[#0F1E32] truncate">
                {currentNav?.label || 'Beranda Bisnis'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="fnb-press hidden md:flex flex-1 max-w-sm items-center justify-between rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 py-2 text-xs text-slate-400 hover:border-slate-300 hover:bg-white cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span>Cari fitur, menu, stok, atau invoice...</span>
            </span>
            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
              ⌘K
            </kbd>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-1.5 text-xs hover:border-slate-300 transition-colors shadow-2xs">
              <Store className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
              <select
                value={activeBranch.id}
                onChange={(e) => handleSwitchBranch(e.target.value)}
                aria-label="Pilih outlet aktif"
                className="bg-transparent font-semibold text-[#0F1E32] focus:outline-none max-w-[170px] truncate cursor-pointer"
              >
                {state.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setWorkspaceModalOpen(true)}
              title="Impor Laporan JSON & Kelola Data"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-white whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
            >
              <FileJson className="h-3.5 w-3.5 text-slate-500" />
              <span>Impor Data</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo(activeModule === 'pos' ? 'kitchen' : 'pos')}
              className="kl-btn-shine inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                boxShadow: '0 8px 20px -8px var(--accent-glow)',
              }}
            >
              {activeModule === 'pos' ? (
                <>
                  <ChefHat className="h-3.5 w-3.5" />
                  <span>Dapur ({activeKitchenCount})</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="h-3.5 w-3.5" />
                  <span>Buka Kasir</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div
            key={`${activeBranch.id}-${activeModule}`}
            className="kl-view-enter mx-auto max-w-[1360px] space-y-5"
          >
            {syncToast && (
              <div className="no-print flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{syncToast}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSyncToast(null)}
                  className="text-emerald-600 hover:text-emerald-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {activeModule === 'overview' && <OverviewModule onNavigate={navigateTo} />}
            {activeModule === 'pos' && <PosModule />}
            {activeModule === 'kitchen' && <KitchenModule onNavigate={navigateTo} />}
            {activeModule === 'sales' && <SalesRecapModule onNavigate={navigateTo} />}
            {activeModule === 'customers' && <CustomersModule />}
            {activeModule === 'inventory' && <InventoryModule />}
            {activeModule === 'team' && <StaffManagementModule />}
            {activeModule === 'cashflow' && <CashflowModule />}
            {activeModule === 'reports' && <FinancialReportModule />}
            {activeModule === 'invoice' && <InvoiceGeneratorModule />}
            {activeModule === 'hpp' && <HppCalculatorModule />}
            {activeModule === 'promo' && <PromoCalculatorModule />}
            {activeModule === 'shift' && <ShiftReportModule />}
          </div>
        </main>
      </div>

      {/* Profile Dashboard Modal */}
      <Modal
        open={profileDashboardOpen}
        onClose={() => setProfileDashboardOpen(false)}
        title="Dashboard Profil & Workspace"
        subtitle="Ringkasan akun, ritme outlet, dan kontrol cepat operasional."
        maxWidthClass="max-w-xl"
      >
        <div className="kl-modal-enter space-y-4 text-xs">
          {/* macOS Segmented Control with Sliding Indicator */}
          <div className="relative grid grid-cols-2 rounded-xl border border-[#0F1E32]/15 bg-slate-50 p-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-[#0F1E32] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1.3,0.36,1)]"
              style={{
                transform: profileTab === 'outlet' ? 'translateX(100%)' : 'translateX(0%)',
              }}
            />
            {(
              [
                ['overview', 'Ringkasan & Pulse', 'left'],
                ['outlet', 'Outlet & Akses', 'right'],
              ] as const
            ).map(([key, label, dir]) => {
              const active = profileTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={(e) => {
                    triggerMacRipple(e, !active);
                    setProfileTabDir(dir);
                    setProfileTab(key);
                  }}
                  className={`kl-macos-press relative z-10 overflow-hidden rounded-lg py-1.5 text-[11px] font-bold transition-colors duration-200 cursor-pointer ${
                    active ? 'text-white' : 'text-slate-600 hover:text-[#0F1E32]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div
            onPointerMove={(e) => updateCardCursorVars(e, 1.8)}
            onPointerLeave={resetCardCursorVars}
            className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#0F1E32] p-4 text-white shadow-lg"
          >
            {profileOpeningAnim && (
              <div className="kl-profile-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-300/20 to-transparent" />
            )}
            <div className="relative z-10 flex items-center justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <ProfileAvatar
                  name={user?.displayName || 'Mode Preview'}
                  email={user?.email || 'preview@kasirloka.local'}
                  photoUrl={localPhotoUrl ?? user?.photoURL ?? null}
                  onPickPhoto={setLocalPhotoUrl}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-base font-extrabold tracking-tight text-white">
                      {user?.displayName || (localPreview ? 'Mode Preview' : 'Pemilik Usaha')}
                    </p>
                    <span className="rounded-md bg-emerald-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-200 ring-1 ring-emerald-300/30">
                      {localPreview ? 'Preview' : 'Owner'}
                    </span>
                    <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold ring-1 ${outletHealth.cls}`}>
                      {outletHealth.label}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <p className="truncate text-[11px] text-white/80">
                      {user?.email || 'Data demo lokal (tidak tersimpan ke cloud)'}
                    </p>
                    {user?.email && (
                      <button
                        type="button"
                        onClick={(e) => {
                          triggerMacRipple(e);
                          void navigator.clipboard?.writeText(user.email!);
                          setEmailCopied(true);
                          window.setTimeout(() => setEmailCopied(false), 1800);
                        }}
                        className="kl-macos-press relative overflow-hidden inline-flex items-center gap-1 rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-white/85 hover:bg-white/20 cursor-pointer"
                      >
                        {emailCopied ? (
                          <Check className="h-3 w-3 text-emerald-300" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{emailCopied ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerMacRipple(e);
                        setProfileTabDir('right');
                        setProfileTab('outlet');
                      }}
                      className="kl-macos-press relative overflow-hidden inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] font-semibold text-white hover:bg-white/20 cursor-pointer"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {activeBranch.name}
                    </button>
                    <span className="rounded-full bg-white/12 px-2 py-0.5 text-[9px] font-semibold text-white/90">
                      {activeKitchenCount} antrean dapur · {criticalStockCount} stok kritis
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    triggerMacRipple(e);
                    handleCopySnapshot();
                  }}
                  title="Salin ringkasan outlet"
                  className="kl-macos-press relative overflow-hidden inline-flex items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-white/20 cursor-pointer"
                >
                  {summaryCopied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">{summaryCopied ? 'Tersalin' : 'Ringkasan'}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    triggerMacRipple(e);
                    setProfileDashboardOpen(false);
                    setCommandOpen(true);
                  }}
                  className="kl-macos-press relative overflow-hidden inline-flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[10px] font-semibold text-white/85 hover:bg-white/15 cursor-pointer"
                >
                  <Search className="h-3 w-3" />
                  <span>⌘K</span>
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-hidden">
            <div
              key={profileTab}
              className={
                profileTabDir === 'right' ? 'kl-tab-slide-right' : 'kl-tab-slide-left'
              }
            >
              {profileTab === 'overview' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onPointerMove={(e) => updateCardCursorVars(e, 2.0)}
                      onPointerLeave={resetCardCursorVars}
                      onClick={(e) => {
                        triggerMacRipple(e, true);
                        navigateTo('sales');
                      }}
                      className="kl-arrow-nudge kl-macos-press relative overflow-hidden rounded-xl border border-[#0F1E32]/15 bg-slate-50 p-3 text-left hover:border-[#0F1E32]/35 cursor-pointer"
                    >
                      <p className="relative z-10 text-[10px] font-semibold text-slate-500">Omzet Hari Ini</p>
                      <p className="relative z-10 mt-1 font-mono text-sm font-extrabold text-[#0F1F35] tabular-nums">
                        {formatIDR(todaySummary.revenue)}
                      </p>
                      <p className="relative z-10 mt-1 text-[9px] font-medium text-emerald-700">
                        Lihat rekap <span className="kl-nudge-target">→</span>
                      </p>
                    </button>

                    <button
                      type="button"
                      onPointerMove={(e) => updateCardCursorVars(e, 2.0)}
                      onPointerLeave={resetCardCursorVars}
                      onClick={(e) => {
                        triggerMacRipple(e, true);
                        navigateTo('overview');
                      }}
                      className="kl-macos-press relative overflow-hidden rounded-xl border border-[#0F1E32]/15 bg-slate-50 p-3 text-left hover:border-[#0F1E32]/35 cursor-pointer"
                    >
                      <div className="relative z-10 flex items-center justify-between">
                        <p className="text-[10px] font-semibold text-slate-500">Progress BEP</p>
                        <span className="font-mono text-[10px] font-extrabold text-[#0F1E32] tabular-nums">
                          {todaySummary.bepPct}%
                        </span>
                      </div>
                      <div className="relative z-10 mt-2 h-2 w-full overflow-hidden rounded-full bg-[#0F1E32]/12">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500 transition-all duration-700"
                          style={{ width: `${Math.min(100, Math.max(6, todaySummary.bepPct))}%` }}
                        />
                      </div>
                      <p className="relative z-10 mt-1.5 text-[9px] font-medium text-slate-500">
                        {todaySummary.bepPct >= 100 ? 'Target tercapai' : 'Menuju titik impas'}
                      </p>
                    </button>

                    <button
                      type="button"
                      onPointerMove={(e) => updateCardCursorVars(e, 2.0)}
                      onPointerLeave={resetCardCursorVars}
                      onClick={(e) => {
                        triggerMacRipple(e, true);
                        navigateTo('pos');
                      }}
                      className="kl-arrow-nudge kl-macos-press relative overflow-hidden rounded-xl border border-[#0F1E32]/15 bg-slate-50 p-3 text-left hover:border-[#0F1E32]/35 cursor-pointer"
                    >
                      <p className="relative z-10 text-[10px] font-semibold text-slate-500">Transaksi</p>
                      <p className="relative z-10 mt-1 font-mono text-sm font-extrabold text-[#0F1F35] tabular-nums">
                        {todaySummary.txCount} struk
                      </p>
                      <p className="relative z-10 mt-1 text-[9px] font-medium text-slate-500">
                        Buka POS <span className="kl-nudge-target">→</span>
                      </p>
                    </button>
                  </div>

                  {/* Ritme Omzet 7 Hari + Floating Tooltip */}
                  <div
                    onMouseLeave={() => setHoveredDay(null)}
                    className="relative rounded-2xl border border-slate-200 bg-white p-3.5"
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="font-semibold text-[#0F1E32]">
                        Ritme Omzet 7 Hari
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                        {activePulseDay
                          ? `${activePulseDay.label}: ${formatIDR(activePulseDay.total)}`
                          : 'Hover bar untuk detail'}
                      </span>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 items-end h-16">
                      {weeklyPulse.map((d, idx) => {
                        const isHovered = hoveredDay === d.label;
                        const tooltipAlignClass =
                          idx === 0
                            ? 'left-0 translate-x-0'
                            : idx === weeklyPulse.length - 1
                            ? 'right-0 translate-x-0'
                            : 'left-1/2 -translate-x-1/2';
                        const arrowAlignClass =
                          idx === 0
                            ? 'left-4'
                            : idx === weeklyPulse.length - 1
                            ? 'right-4'
                            : 'left-1/2 -translate-x-1/2';

                        return (
                          <div
                            key={d.label}
                            onMouseEnter={() => setHoveredDay(d.label)}
                            className="relative flex flex-col items-center gap-1 h-full justify-end"
                          >
                            <div
                              className={`pointer-events-none fixed sm:absolute bottom-full mb-2 z-30 ${tooltipAlignClass} w-max max-w-[165px] rounded-xl border border-white/10 bg-[#0F1E32] px-2.5 py-1.5 text-left text-white shadow-xl transition-all duration-150 ${
                                isHovered
                                  ? 'opacity-100 translate-y-0 scale-100'
                                  : 'opacity-0 translate-y-1.5 scale-95'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[9px] font-semibold text-teal-200">
                                <span>{d.label}</span>
                                {d.isToday ? (
                                  <span className="text-emerald-300">Hari ini</span>
                                ) : d.isPeak ? (
                                  <span className="text-amber-300">Puncak</span>
                                ) : null}
                              </div>
                              <p className="mt-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                                {formatIDR(d.total)}
                              </p>
                              <p className="text-[9px] text-white/65 tabular-nums">
                                {d.pct}% dari puncak minggu ini
                              </p>
                              <span
                                aria-hidden="true"
                                className={`absolute -bottom-1 ${arrowAlignClass} h-2 w-2 rotate-45 border-b border-r border-white/10 bg-[#0F1E32]`}
                              />
                            </div>

                            <button
                              type="button"
                              onFocus={() => setHoveredDay(d.label)}
                              onBlur={() => setHoveredDay(null)}
                              onClick={() => navigateTo('sales')}
                              className="fnb-press relative overflow-hidden group/bar flex flex-col items-center gap-1 h-full w-full justify-end rounded-lg cursor-pointer"
                            >
                              <div
                                className={`relative w-full flex-1 flex items-end rounded-lg bg-slate-100 p-0.5 overflow-hidden transition-all duration-200 ${
                                  isHovered ? '-translate-y-0.5 ring-1 ring-[#0F766E]/40 bg-teal-50/60' : ''
                                }`}
                              >
                                <div
                                  style={{
                                    height: `${Math.max(10, d.pct)}%`,
                                    animationDelay: `${idx * 50}ms`,
                                  }}
                                  className={`kl-pulse-bar w-full rounded-md transition-all duration-500 ${
                                    d.isToday
                                      ? 'bg-[#0F1E32]'
                                      : d.isPeak
                                      ? 'bg-[#0F766E]'
                                      : 'bg-teal-600/55'
                                  }`}
                                />
                              </div>
                              <span
                                className={`text-[9px] font-semibold transition-colors ${
                                  isHovered ? 'text-[#0F1F35] font-bold' : 'text-slate-500'
                                }`}
                              >
                                {d.label}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="kl-dock-group grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerMacRipple(e, true);
                        navigateTo('kitchen');
                      }}
                      className="kl-dock-item kl-macos-press relative overflow-hidden flex items-center justify-between rounded-xl border border-[#0F1E32]/15 bg-white px-3 py-2.5 font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ChefHat className="h-4 w-4 text-[#0F1E32]" />
                        <span>Layar Dapur</span>
                      </span>
                      <span className="rounded-full bg-[#0F1E32]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#0F1E32] ring-1 ring-[#0F1E32]/15">
                        {activeKitchenCount}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerMacRipple(e, true);
                        navigateTo('inventory');
                      }}
                      className="kl-dock-item kl-macos-press relative overflow-hidden flex items-center justify-between rounded-xl border border-[#0F1E32]/15 bg-white px-3 py-2.5 font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Package className="h-4 w-4 text-[#0F1E32]" />
                        <span>Stok Kritis</span>
                      </span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 ring-1 ring-amber-300/60">
                        {criticalStockCount}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div
                    className={`relative overflow-hidden rounded-2xl border border-[#0F1E32]/20 bg-gradient-to-br from-white via-slate-50 to-[#EBF1F6] p-3.5 space-y-2.5 shadow-sm ${
                      outletPulse ? 'kl-outlet-switch-anim' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <label className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#0F1E32]">
                        <Store className="h-3.5 w-3.5" />
                        <span>Pindah Outlet Aktif</span>
                      </label>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0F1E32]/10 px-2 py-0.5 font-mono text-[9px] font-bold text-[#0F1E32]">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {state.branches.length} outlet
                      </span>
                    </div>

                    <select
                      value={activeBranch.id}
                      onChange={(e) => handleSwitchBranch(e.target.value)}
                      className="kl-macos-press w-full rounded-xl border border-[#0F1E32]/20 bg-white px-3 py-2 text-xs font-bold text-[#0F1F35] focus:border-[#0F1E32] focus:outline-none cursor-pointer"
                    >
                      {state.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>

                    {state.branches.length > 1 && (
                      <div className="flex flex-wrap gap-1.5">
                        {state.branches.map((b) => {
                          const isCurr = b.id === activeBranch.id;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={(e) => {
                                triggerMacRipple(e, !isCurr);
                                handleSwitchBranch(b.id);
                              }}
                              className={`kl-macos-press relative overflow-hidden rounded-lg px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                                isCurr
                                  ? 'bg-[#0F1E32] text-white shadow-sm ring-1 ring-emerald-300/40'
                                  : 'border border-[#0F1E32]/15 bg-white/85 text-slate-700 hover:bg-white'
                              }`}
                            >
                              {b.name}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="space-y-1 pt-0.5">
                      <div className="flex items-center justify-between text-[10px] text-slate-600">
                        <span>
                          Target BEP harian:{' '}
                          <strong className="font-mono text-[#0F1E32]">
                            {formatIDR(activeDailyFixedCost)}
                          </strong>
                        </span>
                        <span className="font-mono font-bold text-emerald-700">
                          {bepClamped}% tercapai
                        </span>
                      </div>
                      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#0F1E32]/12">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0F1E32] via-teal-600 to-emerald-500 transition-all duration-700"
                          style={{ width: `${Math.max(8, bepClamped)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="kl-dock-group grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerMacRipple(e, true);
                        setQuietSidebarMotion((q) => !q);
                      }}
                      className="kl-dock-item kl-macos-press relative overflow-hidden flex items-center justify-between rounded-xl border border-[#0F1E32]/15 bg-white px-3.5 py-2.5 font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Waves className="h-4 w-4 text-[#0F1E32]" />
                        <span>Animasi &amp; Kursor</span>
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[9px] font-extrabold transition-colors ${
                          quietSidebarMotion
                            ? 'bg-slate-200 text-slate-600'
                            : 'bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/30'
                        }`}
                      >
                        {quietSidebarMotion ? 'OFF' : 'ON'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerMacRipple(e, true);
                        setProfileDashboardOpen(false);
                        setCommandOpen(true);
                      }}
                      className="kl-arrow-nudge kl-dock-item kl-macos-press relative overflow-hidden flex items-center justify-between rounded-xl border border-[#0F1E32]/15 bg-white px-3.5 py-2.5 font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Search className="h-4 w-4 text-[#0F1E32]" />
                        <span>Command Search</span>
                      </span>
                      <kbd className="rounded bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] ring-1 ring-[#0F1E32]/10">
                        ⌘K
                      </kbd>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerMacRipple(e, true);
                        setProfileDashboardOpen(false);
                        setWorkspaceModalOpen(true);
                      }}
                      className="kl-arrow-nudge kl-dock-item kl-macos-press relative overflow-hidden flex items-center justify-between rounded-xl border border-[#0F1E32]/15 bg-white px-3.5 py-2.5 font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Database className="h-4 w-4 text-[#0F1E32]" />
                        <span>Impor &amp; Data</span>
                      </span>
                      <span className="kl-nudge-target">→</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerMacRipple(e, true);
                        setProfileDashboardOpen(false);
                        void signOut();
                      }}
                      className="kl-dock-item kl-macos-press relative overflow-hidden flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 font-semibold text-rose-700 hover:bg-rose-100 hover:border-rose-300 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <LogOut className="h-4 w-4" />
                        <span>Keluar Akun</span>
                      </span>
                      <span className="rounded-full bg-rose-600/10 px-2 py-0.5 text-[10px] font-bold">
                        Sign out
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </Modal>

      {/* Global Command Search Modal */}
      <Modal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        title="Pencarian Cepat KasirLoka"
        subtitle="Lompat ke modul, layar dapur, produk stok, pelanggan, atau nomor invoice."
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={commandQuery}
              onChange={(e) => setCommandQuery(e.target.value)}
              placeholder="Ketik fitur (cth: dapur, BEP, HPP), menu, pelanggan, atau invoice..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-[#0F1E32] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="max-h-80 overflow-y-auto space-y-4 text-xs">
            {searchResults.matchedModules.length > 0 && (
              <div>
                <p className="px-2 pb-1.5 text-[11px] font-semibold text-slate-400">Modul &amp; Fitur</p>
                <div className="space-y-1">
                  {searchResults.matchedModules.map((mod) => {
                    const Icon = mod.icon;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={(e) => {
                          triggerMacRipple(e, true);
                          navigateTo(mod.id);
                        }}
                        className="kl-macos-press relative overflow-hidden flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left font-medium text-slate-700 hover:bg-[#0F1E32]/10 hover:text-[#0F1E32]"
                      >
                        <Icon className="h-4 w-4 text-[#0F1E32]" />
                        <span>{mod.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {searchResults.matchedProducts.length > 0 && (
              <div>
                <p className="px-2 pb-1.5 text-[11px] font-semibold text-slate-400">
                  Produk &amp; Bahan Baku
                </p>
                <div className="space-y-1">
                  {searchResults.matchedProducts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigateTo('inventory')}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-slate-50"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {p.sku} · {p.category}
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-[#0F1E32] tabular-nums">
                        {p.price > 0 ? formatIDR(p.price) : formatIDR(p.hpp)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.matchedCustomers.length > 0 && (
              <div>
                <p className="px-2 pb-1.5 text-[11px] font-semibold text-slate-400">Pelanggan</p>
                <div className="space-y-1">
                  {searchResults.matchedCustomers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => navigateTo('customers')}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-slate-50"
                    >
                      <span className="font-semibold text-slate-900">{c.name}</span>
                      <span className="font-mono text-slate-500">{c.phone}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.matchedSales.length > 0 && (
              <div>
                <p className="px-2 pb-1.5 text-[11px] font-semibold text-slate-400">
                  Transaksi Penjualan
                </p>
                <div className="space-y-1">
                  {searchResults.matchedSales.map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => navigateTo('sales')}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-slate-50"
                    >
                      <div>
                        <p className="font-mono font-semibold text-slate-900">{tx.invoiceNo}</p>
                        <p className="text-[11px] text-slate-500">{tx.customerName}</p>
                      </div>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatIDR(tx.total)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Workspace Cloud Data & Multi-Month Report Importer Modal */}
      <Modal
        open={workspaceModalOpen}
        onClose={() => !cloudBusy && setWorkspaceModalOpen(false)}
        title="Kelola Data & Impor Laporan Multi-Bulan"
        subtitle={
          localPreview
            ? 'Mode Preview Lokal — perubahan hanya tersimpan sementara di browser'
            : `Tersimpan otomatis di akun ${user?.email || ''}`
        }
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4 text-xs max-h-[76vh] overflow-y-auto pr-1">
          <form
            onSubmit={handleImportJsonBundle}
            className="rounded-xl border-2 border-[#0F1E32] bg-slate-50 p-4 space-y-3.5"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-[#0F1E32]">
                <FileJson className="h-4 w-4" />
                <span>Impor Laporan JSON Multi-Bulan (Untuk Antigravity)</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                Salin prompt &amp; format JSON standar di bawah, berikan ke <strong>Antigravity</strong>{' '}
                bersama file laporan bulan lalu &amp; bulan ini Anda, lalu unggah file <code>.json</code>{' '}
                hasilnya di sini.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  triggerMacRipple(e);
                  void handleCopyAntigravityPrompt();
                }}
                className="kl-macos-press relative overflow-hidden inline-flex items-center gap-1.5 rounded-lg bg-[#0F1E32] px-3.5 py-2 font-semibold text-white hover:bg-[#0F1E32]"
              >
                {promptCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Prompt &amp; Format Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Salin Prompt &amp; Format JSON untuk Antigravity</span>
                  </>
                )}
              </button>
            </div>

            <details className="rounded-lg border border-[#0F1E32]/15 bg-white p-2.5">
              <summary className="cursor-pointer font-semibold text-slate-700">
                Lihat contoh format JSON standar KasirLoka
              </summary>
              <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-[#0F1E32] p-3 font-mono text-[10px] leading-relaxed text-slate-200">
                {ANTIGRAVITY_PROMPT_TEMPLATE}
              </pre>
            </details>

            {jsonError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
                {jsonError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Pilih File Laporan (.json)</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => setJsonFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-[11px] text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-[#0F1E32]/10 file:px-2.5 file:py-1.5 file:font-semibold file:text-[#0F1E32] hover:file:bg-[#0F1E32]/20"
                />
              </label>

              <div className="space-y-1">
                <span className="font-semibold text-slate-700">Mode Impor</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setJsonMode('merge')}
                    className={`rounded-lg border px-2.5 py-1.5 font-semibold ${
                      jsonMode === 'merge'
                        ? 'border-[#0F1E32] bg-[#0F1E32] text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    Gabungkan
                  </button>
                  <button
                    type="button"
                    onClick={() => setJsonMode('replace')}
                    className={`rounded-lg border px-2.5 py-1.5 font-semibold ${
                      jsonMode === 'replace'
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    Ganti Semua
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={cloudBusy || !jsonFile}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F1E32] px-3.5 py-2.5 font-semibold text-white hover:bg-[#0F1E32] disabled:opacity-50"
            >
              {cloudBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileUp className="h-3.5 w-3.5" />
              )}
              <span>
                {jsonMode === 'merge'
                  ? 'Gabungkan Laporan JSON ke Cloud (Multi-Bulan)'
                  : 'Ganti Data & Impor Laporan JSON'}
              </span>
            </button>
          </form>

          <form
            onSubmit={handleResetToEmpty}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
          >
            <div>
              <p className="font-semibold text-slate-900">Mulai Usaha Baru dari Nol (Data Kosong)</p>
              <p className="mt-0.5 text-slate-500">
                Hapus data saat ini dan buat 1 outlet kosong bersih untuk memulai pencatatan dari awal.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={freshOutletName}
                onChange={(e) => setFreshOutletName(e.target.value)}
                placeholder="Nama Outlet Baru"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0F1E32] focus:outline-none"
              />
              <input
                type="number"
                min={0}
                value={freshCapital}
                onChange={(e) => setFreshCapital(e.target.value)}
                placeholder="Modal Awal Kas (Rp)"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#0F1E32] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={cloudBusy}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F1E32] px-3.5 py-2 font-semibold text-white hover:bg-[#0F1E32] disabled:opacity-60"
            >
              {cloudBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Reset &amp; Buat Outlet Kosong</span>
            </button>
          </form>

          <details className="rounded-xl border border-slate-200 p-4">
            <summary className="cursor-pointer font-semibold text-slate-700">
              Opsi Lainnya: Unggah CSV Manual atau Muat Data Contoh
            </summary>
            <div className="mt-3 space-y-3">
              <form onSubmit={handleImportCustomCsv} className="space-y-2.5">
                {csvError && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-rose-700">{csvError}</p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="font-medium text-slate-700">1. CSV Cashflow &amp; Penjualan</span>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={(e) => setCsvCashflowFile(e.target.files?.[0] ?? null)}
                      className="block w-full text-[11px] text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-2.5 file:py-1.5 file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-medium text-slate-700">2. CSV Manajemen Stok</span>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={(e) => setCsvStockFile(e.target.files?.[0] ?? null)}
                      className="block w-full text-[11px] text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-2.5 file:py-1.5 file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={cloudBusy || !csvCashflowFile || !csvStockFile}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                >
                  <FileUp className="h-3.5 w-3.5" />
                  <span>Impor Pasangan CSV</span>
                </button>
              </form>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-slate-600">Ingin lihat data contoh bawaan?</span>
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={() => void handleLoadDemo()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Muat Data Contoh</span>
                </button>
              </div>
            </div>
          </details>
        </div>
      </Modal>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BusinessProvider>
        <DashboardShell />
      </BusinessProvider>
    </ErrorBoundary>
  );
}
