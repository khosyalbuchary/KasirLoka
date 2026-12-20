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
  Sparkles,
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

  if (!authReady || !user || cloudLoading || !onboardingCompleted || state.branches.length === 0) {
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
      ? 'bg-rose-600 text-white'
      : 'kl-badge-sync bg-rose-500/30 text-rose-100';

    return (
      <div
        key={item.id}
        onMouseEnter={() => setHoveredNavId(item.id)}
        onMouseLeave={() => setHoveredNavId(null)}
        className="relative group/nav"
      >
        <button
          type="button"
          onPointerMove={(e) => updateCardCursorVars(e, 1.0)}
          onPointerLeave={resetCardCursorVars}
          onClick={(e) => {
            triggerMacRipple(e);
            navigateTo(item.id);
          }}
          style={{ animationDelay: `${idx * 25}ms` }}
          className={`kl-nav-enter kl-macos-press kl-cursor-spot kl-spot-subtle relative flex w-full items-center justify-between gap-2 overflow-hidden rounded-xl px-3 py-2.5 text-xs font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer ${
            active
              ? 'bg-white text-[#14263E] shadow-[0_8px_22px_rgba(0,0,0,0.28)]'
              : 'text-slate-100/90 hover:bg-white/[0.12] hover:text-white hover:translate-x-1'
          } ${collapsed ? 'justify-center px-2' : ''}`}
        >
          {active && !collapsed && (
            <span className="absolute left-1.5 top-2 bottom-2 w-1 rounded-full bg-[#14263E]" />
          )}

          {isClicked && (
            <span className="kl-nav-ring pointer-events-none absolute inset-0 rounded-xl border border-white/55" />
          )}

          <span className="relative z-10 flex items-center gap-2.5 min-w-0">
            <span
              style={{ animationDelay: `${idx * 0.28}s` }}
              className={`kl-beacon flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                active
                  ? 'bg-[#14263E]/10 text-[#14263E]'
                  : 'bg-white/[0.08] text-white group-hover/nav:scale-110 group-hover/nav:bg-white/20'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${item.iconAnimClass}`} />
            </span>
            {!collapsed && (
              <span className="flex flex-col items-start min-w-0">
                <span className="truncate leading-tight transition-transform duration-200 group-hover/nav:translate-x-0.5">
                  {item.label}
                </span>
                {!active && isHovered && (
                  <span className="kl-nav-hint text-[9px] font-medium text-white/80 leading-tight">
                    {item.hint}
                  </span>
                )}
              </span>
            )}
          </span>

          {!collapsed && badge > 0 && (
            <span
              className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums shrink-0 ${badgeClass}`}
            >
              {badge}
            </span>
          )}
        </button>

        {collapsed && (
          <div className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 z-50 -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-xl border border-white/20 bg-[#0F1F35] px-3 py-1.5 text-[11px] font-bold text-white opacity-0 shadow-2xl transition-all duration-150 group-hover/nav:translate-x-0 group-hover/nav:opacity-100">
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
              onPointerMove={(e) => updateCardCursorVars(e, 2.2)}
              onPointerLeave={resetCardCursorVars}
              onClick={(e) => {
                triggerMacRipple(e);
                navigateTo('overview');
              }}
              className="kl-bep-card kl-macos-press kl-cursor-spot kl-spot-subtle kl-tilt-card group/bep relative w-full overflow-hidden rounded-2xl border border-emerald-300/30 bg-[#0F1F35]/90 p-3 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-300/60 cursor-pointer"
            >
              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="kl-badge-sync absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    <span>Live BEP</span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[8px] font-extrabold tracking-wider text-sky-200">
                      {bepStatusLabel}
                    </span>
                    <span className="font-mono text-[9px] text-white/65 tabular-nums">
                      {todaySummary.txCount} tx
                    </span>
                  </div>
                </div>

                <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
                  <svg className="h-8 w-8 -rotate-90" viewBox="0 0 28 28" aria-hidden="true">
                    <defs>
                      <linearGradient id="klBepGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#34D399" />
                        <stop offset="55%" stopColor="#38BDF8" />
                        <stop offset="100%" stopColor="#FBBF24" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="14"
                      cy="14"
                      r={gaugeRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="2.8"
                    />
                    <circle
                      cx="14"
                      cy="14"
                      r={gaugeRadius}
                      fill="none"
                      stroke="url(#klBepGaugeGrad)"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeDasharray={gaugeCircumference}
                      strokeDashoffset={gaugeDashOffset}
                      className="transition-all duration-700"
                    />
                  </svg>
                  <span className="absolute font-mono text-[9px] font-extrabold text-white tabular-nums">
                    {bepClamped}%
                  </span>
                </div>
              </div>

              <p className="relative z-10 mt-2 font-mono text-sm font-extrabold text-white tabular-nums">
                {formatIDR(todaySummary.revenue)}
              </p>

              <div className="relative z-10 mt-2 flex items-center gap-2">
                <div className="kl-shimmer-bar relative h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-emerald-400 via-sky-300 to-amber-300 transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(8, bepClamped))}%` }}
                  />
                </div>
                <span className="kl-badge-sync h-2 w-2 shrink-0 rounded-full bg-amber-300" />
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

      <div className="mt-6 border-t border-white/10 pt-3">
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
          className={`kl-macos-press kl-cursor-spot kl-spot-subtle kl-tilt-card relative flex items-center gap-2 overflow-hidden rounded-2xl border border-white/15 bg-white/[0.06] p-2 transition-all duration-200 hover:border-white/35 hover:bg-white/[0.11] ${
            !collapsed ? 'cursor-pointer justify-between' : 'justify-center'
          }`}
        >
          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            <ProfileAvatar
              name={user.displayName}
              email={user.email}
              photoUrl={localPhotoUrl ?? user.photoURL}
              onPickPhoto={setLocalPhotoUrl}
            />
            {!collapsed && (
              <div className="min-w-0 text-left">
                <p className="truncate text-xs font-bold text-white">
                  {user.displayName || 'Pemilik Usaha'}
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
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="kl-aurora-a absolute -top-20 -left-16 h-64 w-64 rounded-full blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.055) 0%, transparent 72%)',
        }}
      />
      <div
        className="kl-aurora-b absolute bottom-12 -right-20 h-72 w-72 rounded-full blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(186,230,253,0.045) 0%, transparent 72%)',
        }}
      />
      <span
        className="kl-sb-spark absolute top-28 left-7 h-1.5 w-1.5 rounded-full bg-white/35"
        style={{ animationDelay: '0s' }}
      />
      <span
        className="kl-sb-spark absolute top-2/3 left-16 h-1 w-1 rounded-full bg-white/35"
        style={{ animationDelay: '-2.2s' }}
      />
      <span
        className="kl-sb-spark absolute bottom-28 right-12 h-1.5 w-1.5 rounded-full bg-white/30"
        style={{ animationDelay: '-4.4s' }}
      />
    </div>
  );

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule);

  return (
    <div
      className="min-h-screen text-slate-900 flex"
      style={{
        background: 'linear-gradient(135deg, #E7EEF5 0%, #F2EDE4 50%, #E5DFD4 100%)',
      }}
    >
      <CursorFollowerAura disabled={quietSidebarMotion} />

      <style>{`
        @keyframes klAuroraA {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(34px, 58px, 0) scale(1.14); }
        }
        @keyframes klAuroraB {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1.05); }
          50% { transform: translate3d(-38px, -62px, 0) scale(0.94); }
        }
        @keyframes klSidebarSparkFloat {
          0%, 100% { transform: translate3d(0, 0, 0) scale(0.85); opacity: 0.16; }
          50% { transform: translate3d(5px, -16px, 0) scale(1.2); opacity: 0.45; }
        }
        @keyframes klBadgeSync {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(0.96); }
        }
        @keyframes klNavEntrance {
          from { opacity: 0; transform: translateX(-8px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes klHintSlideIn {
          from { opacity: 0; transform: translateY(3px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes klModalSpringIn {
          from { opacity: 0; transform: translateY(14px) scale(0.965); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes klProfileSweep {
          0% { transform: translateX(-120%) skewX(-18deg); opacity: 0; }
          35% { opacity: 0.34; }
          100% { transform: translateX(240%) skewX(-18deg); opacity: 0; }
        }
        @keyframes klViewEnter {
          from { opacity: 0; transform: translateY(8px) scale(0.992); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes klTabSlideFromRight {
          from { opacity: 0; transform: translateX(22px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes klTabSlideFromLeft {
          from { opacity: 0; transform: translateX(-22px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes klShimmerSlide {
          0% { transform: translateX(-140%) skewX(-18deg); }
          100% { transform: translateX(280%) skewX(-18deg); }
        }
        @keyframes klArrowNudge {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(3px); }
        }
        @keyframes klPeakGlow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(5, 150, 105, 0.25); }
          50% { box-shadow: 0 0 14px 2px rgba(16, 185, 129, 0.38); }
        }
        @keyframes klCursorBloom {
          0% { transform: translate(-50%, -50%) scale(0.35); opacity: 0.32; }
          100% { transform: translate(-50%, -50%) scale(1.65); opacity: 0; }
        }
        @keyframes klMacRipple {
          0% { transform: scale(0.2); opacity: 0.35; }
          100% { transform: scale(2.25); opacity: 0; }
        }
        @keyframes klPulseBarRise {
          0% { transform: scaleY(0.2); opacity: 0.6; }
          100% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes klTodayBreath {
          0%, 100% { box-shadow: 0 0 0 0 rgba(20, 38, 62, 0.22); }
          50% { box-shadow: 0 0 12px 2px rgba(20, 38, 62, 0.18); }
        }
        @keyframes klOutletRing {
          0% { transform: scale(0.985); }
          55% { transform: scale(1.01); }
          100% { transform: scale(1); }
        }
        @keyframes klBeaconPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.16); }
          50% { box-shadow: 0 0 0 4px rgba(255, 255, 255, 0); }
        }
        @keyframes klLogoFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-1.5px); }
        }
        @keyframes klBrandAuraSpin {
          0% { transform: rotate(0deg) scale(1); opacity: 0.3; }
          50% { transform: rotate(180deg) scale(1.12); opacity: 0.58; }
          100% { transform: rotate(360deg) scale(1); opacity: 0.3; }
        }
        @keyframes klTextSheen {
          0%, 72% { background-position: -180% 0; }
          100% { background-position: 220% 0; }
        }
        @keyframes klSubTracking {
          0%, 100% { letter-spacing: 0.15em; opacity: 0.72; }
          50% { letter-spacing: 0.21em; opacity: 1; }
        }
        @keyframes klHeaderBeam {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(260%); }
        }
        @keyframes klDotPing {
          0%, 100% { transform: scale(1); opacity: 0.95; }
          50% { transform: scale(1.45); opacity: 0.45; }
        }
        @keyframes klIconCompass { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(16deg); } }
        @keyframes klIconHop { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
        @keyframes klIconTilt { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-8deg); } }
        @keyframes klIconBars { 0%, 100% { transform: scaleY(0.94); } 50% { transform: scaleY(1.1); } }
        @keyframes klIconTick { 0%, 80%, 100% { transform: rotate(0deg); } 88% { transform: rotate(12deg); } }

        .kl-cursor-bloom {
          position: fixed;
          border-radius: 9999px;
          background: radial-gradient(
            circle,
            rgba(255, 255, 255, 0.28) 0%,
            rgba(125, 211, 252, 0.12) 48%,
            transparent 78%
          );
          filter: blur(12px);
          animation: klCursorBloom 620ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .kl-cursor-spot {
          --hx: 50%;
          --hy: 50%;
          --rx: 0deg;
          --ry: 0deg;
        }
        .kl-cursor-spot::before {
          content: "";
          pointer-events: none;
          position: absolute;
          inset: 0;
          border-radius: inherit;
          opacity: 0;
          transition: opacity 280ms ease;
          background: radial-gradient(
            190px circle at var(--hx) var(--hy),
            rgba(255, 255, 255, 0.14),
            rgba(186, 230, 253, 0.06) 52%,
            transparent 80%
          );
          z-index: 1;
        }
        .kl-cursor-spot.kl-spot-subtle::before {
          background: radial-gradient(
            135px circle at var(--hx) var(--hy),
            rgba(255, 255, 255, 0.075),
            transparent 78%
          );
        }
        .kl-cursor-spot:hover::before {
          opacity: 1;
        }
        .kl-tilt-card {
          transform: perspective(700px) rotateX(var(--rx)) rotateY(var(--ry));
          transform-style: preserve-3d;
        }

        .kl-macos-press {
          transition: transform 260ms cubic-bezier(0.22, 1.4, 0.32, 1), box-shadow 200ms ease, border-color 200ms ease, background-color 200ms ease;
        }
        .kl-macos-press:active {
          transform: scale(0.955) !important;
          transition-duration: 75ms;
        }
        .kl-mac-ripple {
          pointer-events: none;
          position: absolute;
          border-radius: 9999px;
          background: radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 70%);
          animation: klMacRipple 520ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .kl-mac-ripple-dark {
          background: radial-gradient(circle, rgba(20,38,62,0.14) 0%, rgba(20,38,62,0) 70%);
        }

        .kl-view-enter {
          animation: klViewEnter 300ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .kl-tab-slide-right {
          animation: klTabSlideFromRight 300ms cubic-bezier(0.22, 1.15, 0.36, 1) both;
        }
        .kl-tab-slide-left {
          animation: klTabSlideFromLeft 300ms cubic-bezier(0.22, 1.15, 0.36, 1) both;
        }
        .kl-shimmer-bar::after {
          content: "";
          position: absolute;
          inset: 0;
          width: 45%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent);
          animation: klShimmerSlide 2.6s ease-in-out infinite;
        }
        .kl-arrow-nudge:hover .kl-nudge-target {
          display: inline-block;
          animation: klArrowNudge 0.8s ease-in-out infinite;
        }
        .kl-peak-glow {
          animation: klPeakGlow 2.4s ease-in-out infinite;
        }
        .kl-profile-sweep {
          animation: klProfileSweep 680ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .kl-pulse-bar {
          transform-origin: bottom;
          animation: klPulseBarRise 580ms cubic-bezier(0.22, 1.2, 0.36, 1) both;
        }
        .kl-today-breath { animation: klTodayBreath 2.6s ease-in-out infinite; }
        .kl-outlet-switch-anim { animation: klOutletRing 620ms cubic-bezier(0.22, 1.25, 0.36, 1); }

        .kl-dock-group:hover .kl-dock-item { opacity: 0.9; }
        .kl-dock-group .kl-dock-item:hover {
          opacity: 1;
          transform: translateY(-2px) scale(1.015);
          box-shadow: 0 10px 20px -10px rgba(20, 38, 62, 0.22);
        }

        .kl-aurora-a { animation: klAuroraA 13s ease-in-out infinite; }
        .kl-aurora-b { animation: klAuroraB 16s ease-in-out infinite; }
        .kl-sb-spark { animation: klSidebarSparkFloat 6s ease-in-out infinite; }
        .kl-badge-sync { animation: klBadgeSync 2.4s ease-in-out infinite; }
        .kl-nav-enter { animation: klNavEntrance 380ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .kl-nav-hint { animation: klHintSlideIn 220ms ease both; }
        .kl-modal-enter { animation: klModalSpringIn 300ms cubic-bezier(0.22, 1.32, 0.36, 1) both; }
        .kl-beacon { animation: klBeaconPulse 3.2s ease-in-out infinite; }
        .kl-brand-logo { animation: klLogoFloat 4.2s ease-in-out infinite; }

        .kl-brand-wrap:hover .kl-brand-aura {
          animation-duration: 3.2s;
          opacity: 0.72;
        }
        .kl-brand-wrap:hover .kl-brand-logo {
          transform: translateY(-2px) rotate(-3deg) scale(1.06);
        }
        .kl-brand-aura {
          animation: klBrandAuraSpin 9s linear infinite;
          background: conic-gradient(
            from 0deg,
            rgba(52, 211, 153, 0.45),
            rgba(56, 189, 248, 0.52),
            rgba(251, 191, 36, 0.32),
            rgba(52, 211, 153, 0.45)
          );
        }
        .kl-brand-title-shine {
          background: linear-gradient(
            110deg,
            #ffffff 0%,
            #ffffff 38%,
            #bae6fd 50%,
            #ffffff 62%,
            #ffffff 100%
          );
          background-size: 240% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: klTextSheen 5.5s ease-in-out infinite;
        }
        .kl-brand-wrap:hover .kl-brand-title-shine {
          animation-duration: 1.4s;
        }
        .kl-brand-sub {
          animation: klSubTracking 4.4s ease-in-out infinite;
        }
        .kl-brand-dot {
          animation: klDotPing 2.2s ease-in-out infinite;
        }
        .kl-header-beam {
          animation: klHeaderBeam 4.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .kl-collapse-btn:hover svg {
          transform: translateX(-2px);
        }
        .kl-collapse-btn svg {
          transition: transform 220ms cubic-bezier(0.22, 1.4, 0.32, 1);
        }

        .kl-ico-compass { animation: klIconCompass 6s ease-in-out infinite; }
        .kl-ico-cart { animation: klIconHop 3.2s ease-in-out infinite; }
        .kl-ico-chef { animation: klIconTilt 4s ease-in-out infinite; }
        .kl-ico-box { animation: klIconHop 4.8s ease-in-out infinite; }
        .kl-ico-users { animation: klIconTilt 5.2s ease-in-out infinite; }
        .kl-ico-doc { animation: klIconHop 5.5s ease-in-out infinite; }
        .kl-ico-bank { animation: klIconBars 4.4s ease-in-out infinite; }
        .kl-ico-bars { animation: klIconBars 3.6s ease-in-out infinite; transform-origin: bottom; }
        .kl-ico-shake { animation: klIconTilt 4.6s ease-in-out infinite; }
        .kl-ico-calc { animation: klIconTilt 6.2s ease-in-out infinite; }
        .kl-ico-percent { animation: klIconCompass 7.5s ease-in-out infinite; }
        .kl-ico-clock { animation: klIconTick 4.2s ease-in-out infinite; transform-origin: center; }

        .kl-sidebar-quiet .kl-aurora-a,
        .kl-sidebar-quiet .kl-aurora-b,
        .kl-sidebar-quiet .kl-sb-spark,
        .kl-sidebar-quiet .kl-badge-sync,
        .kl-sidebar-quiet .kl-beacon,
        .kl-sidebar-quiet .kl-brand-logo,
        .kl-sidebar-quiet .kl-brand-aura,
        .kl-sidebar-quiet .kl-brand-title-shine,
        .kl-sidebar-quiet .kl-brand-sub,
        .kl-sidebar-quiet .kl-brand-dot,
        .kl-sidebar-quiet .kl-header-beam,
        .kl-sidebar-quiet .kl-shimmer-bar::after,
        .kl-sidebar-quiet .kl-peak-glow,
        .kl-sidebar-quiet .kl-cursor-spot::before,
        .kl-sidebar-quiet [class*="kl-ico-"] { animation: none !important; }
      `}</style>

      {/* Desktop Navy Sidebar */}
      <aside
        className={`no-print relative hidden lg:flex flex-col overflow-visible border-r border-[#14263E]/25 bg-[#14263E] text-slate-100 transition-all duration-200 shrink-0 sticky top-0 h-screen ${
          quietSidebarMotion ? 'kl-sidebar-quiet' : ''
        } ${sidebarCollapsed ? 'w-[78px]' : 'w-[266px]'}`}
      >
        {renderSidebarLightBg()}

        <div className="relative z-10 flex h-16 items-center justify-between px-4">
          <button
            type="button"
            onClick={(e) => {
              triggerMacRipple(e);
              navigateTo('overview');
            }}
            className="kl-brand-wrap kl-macos-press relative flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer rounded-xl px-1 py-0.5"
          >
            <span className="relative flex h-8 w-8 items-center justify-center shrink-0">
              <span
                aria-hidden="true"
                className="kl-brand-aura pointer-events-none absolute -inset-[2px] rounded-[11px] blur-[3px]"
              />
              <svg
                width="30"
                height="30"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="kl-brand-logo relative z-10 transition-transform duration-300"
              >
                <rect width="28" height="28" rx="8" fill="#FFFFFF" />
                <path
                  d="M8.5 18.5L13.5 9.5L18.5 18.5M10.5 15.5H16.5"
                  stroke="#14263E"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx="20"
                  cy="9.5"
                  r="2"
                  fill="#14263E"
                  className="kl-brand-dot origin-center"
                />
              </svg>
            </span>

            {!sidebarCollapsed && (
              <div className="text-left">
                <span className="kl-brand-title-shine font-display text-base font-extrabold tracking-tight block leading-none">
                  KasirLoka
                </span>
                <span className="kl-brand-sub mt-0.5 flex items-center gap-1 text-[9px] font-semibold uppercase text-sky-200/90">
                  <span className="kl-brand-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span>Smart F&amp;B Cloud</span>
                </span>
              </div>
            )}
          </button>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={(e) => {
                triggerMacRipple(e);
                setSidebarCollapsed(true);
              }}
              className="kl-collapse-btn kl-macos-press relative overflow-hidden flex h-7 w-7 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
              title="Ciutkan sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px overflow-hidden bg-white/10">
            <div className="kl-header-beam h-full w-1/2 bg-gradient-to-r from-transparent via-emerald-300/60 to-transparent" />
          </div>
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
            className={`relative flex h-full w-72 max-w-[85vw] flex-col overflow-hidden bg-[#14263E] text-slate-100 shadow-2xl ${
              quietSidebarMotion ? 'kl-sidebar-quiet' : ''
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarLightBg()}
            <div className="relative z-10 flex h-16 items-center justify-between border-b border-white/10 px-4">
              <span className="font-display text-lg font-extrabold text-white">KasirLoka</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderSidebarLinks(false)}
          </aside>
        </div>
      )}

      {/* Right Column: Clean Top Bar + Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#14263E]/12 bg-[#FAF8F4]/92 px-4 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#14263E]/15 bg-white text-[#14263E] hover:bg-slate-50 lg:hidden"
              aria-label="Buka navigasi"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
              <span className="hidden sm:inline font-semibold text-slate-400">KasirLoka</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-bold text-[#0F1F35] truncate">
                {currentNav?.label || 'Beranda Bisnis'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onPointerMove={(e) => updateCardCursorVars(e, 1.0)}
            onPointerLeave={resetCardCursorVars}
            onClick={(e) => {
              triggerMacRipple(e, true);
              setCommandOpen(true);
            }}
            className="kl-macos-press kl-cursor-spot relative overflow-hidden hidden md:flex flex-1 max-w-sm items-center justify-between rounded-xl border border-[#14263E]/15 bg-white px-3.5 py-2 text-xs text-slate-400 transition-colors hover:border-[#14263E]/35 cursor-pointer"
          >
            <span className="relative z-10 flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 text-[#14263E]/60 shrink-0" />
              <span>Cari fitur, menu, stok, atau invoice...</span>
            </span>
            <kbd className="relative z-10 rounded border border-[#14263E]/15 bg-[#FAF8F4] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#14263E]">
              ⌘K
            </kbd>
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 rounded-xl border border-[#14263E]/15 bg-white px-3 py-1.5 text-xs">
              <Store className="h-3.5 w-3.5 text-[#14263E] shrink-0" />
              <select
                value={activeBranch.id}
                onChange={(e) => handleSwitchBranch(e.target.value)}
                aria-label="Pilih outlet aktif"
                className="bg-transparent font-semibold text-[#0F1F35] focus:outline-none max-w-[170px] truncate"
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
              onClick={(e) => {
                triggerMacRipple(e, true);
                setWorkspaceModalOpen(true);
              }}
              title="Impor Laporan JSON (Antigravity) & Kelola Data"
              className="kl-macos-press relative overflow-hidden hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#14263E]/15 bg-white px-3 py-2 text-xs font-bold text-[#14263E] transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5 text-[#14263E]" />
              <span>Impor Laporan</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                triggerMacRipple(e);
                navigateTo(activeModule === 'pos' ? 'kitchen' : 'pos');
              }}
              className="kl-macos-press relative overflow-hidden inline-flex items-center gap-1.5 rounded-xl bg-[#14263E] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0F1E32] whitespace-nowrap shrink-0 cursor-pointer"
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
          <div className="relative grid grid-cols-2 rounded-xl border border-[#14263E]/15 bg-[#FAF8F4] p-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-[#14263E] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1.3,0.36,1)]"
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
                    active ? 'text-white' : 'text-slate-600 hover:text-[#14263E]'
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
            className="kl-cursor-spot kl-tilt-card relative overflow-hidden rounded-2xl border border-white/15 bg-[#14263E] p-4 text-white shadow-lg"
          >
            {profileOpeningAnim && (
              <div className="kl-profile-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-300/20 to-transparent" />
            )}
            <div className="relative z-10 flex items-center justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <ProfileAvatar
                  name={user.displayName}
                  email={user.email}
                  photoUrl={localPhotoUrl ?? user.photoURL}
                  onPickPhoto={setLocalPhotoUrl}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-base font-extrabold tracking-tight text-white">
                      {user.displayName || 'Pemilik Usaha'}
                    </p>
                    <span className="rounded-md bg-emerald-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-200 ring-1 ring-emerald-300/30">
                      Owner
                    </span>
                    <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold ring-1 ${outletHealth.cls}`}>
                      {outletHealth.label}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <p className="truncate text-[11px] text-white/80">{user.email}</p>
                    {user.email && (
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
                      className="kl-arrow-nudge kl-macos-press kl-cursor-spot kl-tilt-card relative overflow-hidden rounded-xl border border-[#14263E]/15 bg-[#FAF8F4] p-3 text-left hover:border-[#14263E]/35 cursor-pointer"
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
                      className="kl-macos-press kl-cursor-spot kl-tilt-card relative overflow-hidden rounded-xl border border-[#14263E]/15 bg-[#FAF8F4] p-3 text-left hover:border-[#14263E]/35 cursor-pointer"
                    >
                      <div className="relative z-10 flex items-center justify-between">
                        <p className="text-[10px] font-semibold text-slate-500">Progress BEP</p>
                        <span className="font-mono text-[10px] font-extrabold text-[#14263E] tabular-nums">
                          {todaySummary.bepPct}%
                        </span>
                      </div>
                      <div className="kl-shimmer-bar relative z-10 mt-2 h-2 w-full overflow-hidden rounded-full bg-[#14263E]/12">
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
                      className="kl-arrow-nudge kl-macos-press kl-cursor-spot kl-tilt-card relative overflow-hidden rounded-xl border border-[#14263E]/15 bg-[#FAF8F4] p-3 text-left hover:border-[#14263E]/35 cursor-pointer"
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
                    className="relative rounded-2xl border border-[#14263E]/15 bg-white p-3.5"
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#0F1F35]">
                        <Sparkles className="h-3.5 w-3.5 text-[#14263E]" />
                        <span>Ritme Omzet 7 Hari</span>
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
                              className={`pointer-events-none fixed sm:absolute bottom-full mb-2 z-30 ${tooltipAlignClass} w-max max-w-[165px] rounded-xl border border-white/15 bg-[#0F1F35] px-2.5 py-1.5 text-left text-white shadow-xl transition-all duration-150 ${
                                isHovered
                                  ? 'opacity-100 translate-y-0 scale-100'
                                  : 'opacity-0 translate-y-1.5 scale-95'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[9px] font-bold uppercase tracking-wider text-sky-200">
                                <span>{d.label}</span>
                                {d.isToday ? (
                                  <span className="rounded bg-emerald-400/20 px-1 py-0.5 text-emerald-300">
                                    Hari ini
                                  </span>
                                ) : d.isPeak ? (
                                  <span className="rounded bg-amber-300/20 px-1 py-0.5 text-amber-200">
                                    Peak
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-0.5 font-mono text-[11px] font-extrabold text-white tabular-nums">
                                {formatIDR(d.total)}
                              </p>
                              <p className="text-[9px] text-white/65 tabular-nums">
                                {d.pct}% dari puncak minggu ini
                              </p>
                              <span
                                aria-hidden="true"
                                className={`absolute -bottom-1 ${arrowAlignClass} h-2 w-2 rotate-45 border-b border-r border-white/15 bg-[#0F1F35]`}
                              />
                            </div>

                            <button
                              type="button"
                              onFocus={() => setHoveredDay(d.label)}
                              onBlur={() => setHoveredDay(null)}
                              onClick={(e) => {
                                triggerMacRipple(e, true);
                                navigateTo('sales');
                              }}
                              className="kl-macos-press relative overflow-hidden group/bar flex flex-col items-center gap-1 h-full w-full justify-end rounded-lg cursor-pointer"
                            >
                              <div
                                className={`relative w-full flex-1 flex items-end rounded-lg bg-[#FAF8F4] p-0.5 overflow-hidden transition-all duration-200 ${
                                  isHovered
                                    ? '-translate-y-0.5 ring-2 ring-[#14263E]/30 bg-[#F2EDE4]'
                                    : ''
                                }`}
                              >
                                <div
                                  style={{
                                    height: `${Math.max(10, d.pct)}%`,
                                    animationDelay: `${idx * 65}ms`,
                                  }}
                                  className={`kl-pulse-bar w-full rounded-md transition-all duration-500 group-hover/bar:brightness-110 ${
                                    d.isToday
                                      ? 'bg-[#14263E] kl-today-breath'
                                      : d.isPeak
                                      ? 'bg-emerald-600 kl-peak-glow'
                                      : 'bg-emerald-500/75'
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
                      className="kl-dock-item kl-macos-press relative overflow-hidden flex items-center justify-between rounded-xl border border-[#14263E]/15 bg-white px-3 py-2.5 font-semibold text-slate-800 hover:bg-[#FAF8F4] cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ChefHat className="h-4 w-4 text-[#14263E]" />
                        <span>Layar Dapur</span>
                      </span>
                      <span className="kl-badge-sync rounded-full bg-[#14263E]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#14263E] ring-1 ring-[#14263E]/15">
                        {activeKitchenCount}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerMacRipple(e, true);
                        navigateTo('inventory');
                      }}
                      className="kl-dock-item kl-macos-press relative overflow-hidden flex items-center justify-between rounded-xl border border-[#14263E]/15 bg-white px-3 py-2.5 font-semibold text-slate-800 hover:bg-[#FAF8F4] cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Package className="h-4 w-4 text-[#14263E]" />
                        <span>Stok Kritis</span>
                      </span>
                      <span className="kl-badge-sync rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 ring-1 ring-amber-300/60">
                        {criticalStockCount}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div
                    className={`relative overflow-hidden rounded-2xl border border-[#14263E]/20 bg-gradient-to-br from-white via-[#FAF8F4] to-[#EBF1F6] p-3.5 space-y-2.5 shadow-sm ${
                      outletPulse ? 'kl-outlet-switch-anim' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <label className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#14263E]">
                        <Store className="h-3.5 w-3.5" />
                        <span>Pindah Outlet Aktif</span>
                      </label>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#14263E]/10 px-2 py-0.5 font-mono text-[9px] font-bold text-[#14263E]">
                        <span className="kl-badge-sync h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {state.branches.length} outlet
                      </span>
                    </div>

                    <select
                      value={activeBranch.id}
                      onChange={(e) => handleSwitchBranch(e.target.value)}
                      className="kl-macos-press w-full rounded-xl border border-[#14263E]/20 bg-white px-3 py-2 text-xs font-bold text-[#0F1F35] focus:border-[#14263E] focus:outline-none cursor-pointer"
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
                                  ? 'bg-[#14263E] text-white shadow-sm ring-1 ring-emerald-300/40'
                                  : 'border border-[#14263E]/15 bg-white/85 text-slate-700 hover:bg-white'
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
                          <strong className="font-mono text-[#14263E]">
                            {formatIDR(activeDailyFixedCost)}
                          </strong>
                        </span>
                        <span className="font-mono font-bold text-emerald-700">
                          {bepClamped}% tercapai
                        </span>
                      </div>
                      <div className="kl-shimmer-bar relative h-1.5 w-full overflow-hidden rounded-full bg-[#14263E]/12">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#14263E] via-teal-600 to-emerald-500 transition-all duration-700"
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
                      className="kl-dock-item kl-macos-press relative overflow-hidden flex items-center justify-between rounded-xl border border-[#14263E]/15 bg-white px-3.5 py-2.5 font-semibold text-slate-800 hover:bg-[#FAF8F4] cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Waves className="h-4 w-4 text-[#14263E]" />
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
                      className="kl-arrow-nudge kl-dock-item kl-macos-press relative overflow-hidden flex items-center justify-between rounded-xl border border-[#14263E]/15 bg-white px-3.5 py-2.5 font-semibold text-slate-800 hover:bg-[#FAF8F4] cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Search className="h-4 w-4 text-[#14263E]" />
                        <span>Command Search</span>
                      </span>
                      <kbd className="rounded bg-[#FAF8F4] px-1.5 py-0.5 font-mono text-[10px] ring-1 ring-[#14263E]/10">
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
                      className="kl-arrow-nudge kl-dock-item kl-macos-press relative overflow-hidden flex items-center justify-between rounded-xl border border-[#14263E]/15 bg-white px-3.5 py-2.5 font-semibold text-slate-800 hover:bg-[#FAF8F4] cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Database className="h-4 w-4 text-[#14263E]" />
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-[#14263E] focus:bg-white focus:outline-none"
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
                        className="kl-macos-press relative overflow-hidden flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left font-medium text-slate-700 hover:bg-[#14263E]/10 hover:text-[#14263E]"
                      >
                        <Icon className="h-4 w-4 text-[#14263E]" />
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
                      <span className="font-mono font-semibold text-[#14263E] tabular-nums">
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
        subtitle={`Tersimpan otomatis di akun ${user.email}`}
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4 text-xs max-h-[76vh] overflow-y-auto pr-1">
          <form
            onSubmit={handleImportJsonBundle}
            className="rounded-xl border-2 border-[#14263E] bg-[#FAF8F4] p-4 space-y-3.5"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-[#14263E]">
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
                className="kl-macos-press relative overflow-hidden inline-flex items-center gap-1.5 rounded-lg bg-[#14263E] px-3.5 py-2 font-semibold text-white hover:bg-[#0F1E32]"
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

            <details className="rounded-lg border border-[#14263E]/15 bg-white p-2.5">
              <summary className="cursor-pointer font-semibold text-slate-700">
                Lihat contoh format JSON standar KasirLoka
              </summary>
              <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-[#14263E] p-3 font-mono text-[10px] leading-relaxed text-slate-200">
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
                  className="block w-full text-[11px] text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-[#14263E]/10 file:px-2.5 file:py-1.5 file:font-semibold file:text-[#14263E] hover:file:bg-[#14263E]/20"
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
                        ? 'border-[#14263E] bg-[#14263E] text-white'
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
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#14263E] px-3.5 py-2.5 font-semibold text-white hover:bg-[#0F1E32] disabled:opacity-50"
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
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#14263E] focus:outline-none"
              />
              <input
                type="number"
                min={0}
                value={freshCapital}
                onChange={(e) => setFreshCapital(e.target.value)}
                placeholder="Modal Awal Kas (Rp)"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#14263E] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={cloudBusy}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#14263E] px-3.5 py-2 font-semibold text-white hover:bg-[#0F1E32] disabled:opacity-60"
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
