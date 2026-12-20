import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Briefcase,
  CheckCircle2,
  ChefHat,
  Clock,
  Database,
  Flame,
  Layers,
  Loader2,
  LogOut,
  ShieldCheck,
  ShoppingBag,
  Store,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { useBusiness } from '../store/BusinessContext';

function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3"
    >
      <rect width="28" height="28" rx="8" fill="#14263E" />
      <path
        d="M8.5 18.5L13.5 9.5L18.5 18.5M10.5 15.5H16.5"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="9" r="2" fill="#60A5FA" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0 7.31 0 3.25 2.69 1.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}

type PreviewTab = 'insight' | 'pos' | 'recipe' | 'kds';
type LoginRoleMode = 'owner' | 'staff';
type PosChannel = 'all' | 'qris' | 'ojol';

const LIVE_TICKER = [
  'Meja 04 · 2× Dimsum Mentai · QRIS · Rp 78.000',
  'GrabFood #GF-218 · Siap Pickup Driver',
  'Stok Daging Ayam Giling menipis (1,2 kg)',
  'Margin bersih hari ini mencapai 61,2%',
  'GoFood #GO-094 · Sedang dimasak dapur',
  'Rekonsiliasi kas & QRIS dijadwalkan 22:00',
];

const WEEKLY_DATA = [
  { day: 'Sen', omzet: 1.42, margin: 58.4, delta: '+6,2%', h: 42 },
  { day: 'Sel', omzet: 1.98, margin: 59.1, delta: '+11,0%', h: 58 },
  { day: 'Rab', omzet: 1.71, margin: 57.8, delta: '+8,4%', h: 49 },
  { day: 'Kam', omzet: 2.34, margin: 60.5, delta: '+14,2%', h: 72 },
  { day: 'Jum', omzet: 2.18, margin: 59.9, delta: '+12,8%', h: 66 },
  { day: 'Sab', omzet: 2.61, margin: 60.8, delta: '+16,1%', h: 86 },
  { day: 'Min', omzet: 2.84, margin: 61.2, delta: '+18,4%', h: 100 },
];

const POS_CHANNELS: Record<PosChannel, { label: string; omzet: string; trx: string; margin: string }> = {
  all: { label: 'Semua', omzet: 'Rp 2,84jt', trx: '64 Struk', margin: '61,2%' },
  qris: { label: 'QRIS & Tunai', omzet: 'Rp 1,72jt', trx: '41 Struk', margin: '64,0%' },
  ojol: { label: 'Grab & GoFood', omzet: 'Rp 1,12jt', trx: '23 Struk', margin: '56,8%' },
};

const RECIPE_STEPS = [
  { step: '01', label: 'Bahan Baku', detail: 'Ayam giling, udang, kulit pangsit & saus mentai' },
  { step: '02', label: 'Setengah Jadi', detail: 'Adonan siap cetak · 1 batch = 40 pcs dimsum' },
  { step: '03', label: 'Produk Jadi', detail: 'Dimsum kukus & mentai torch siap saji' },
  { step: '04', label: 'Menu POS', detail: 'Terpotong otomatis setiap transaksi selesai' },
];

const AUTO_INSIGHTS = [
  {
    tag: 'Jam Ramai',
    highlight: '18:00 – 20:30',
    title: 'Menyumbang 48% omzet harian.',
    desc: 'Siapkan adonan tambahan sebelum pukul 17:00 agar dapur tetap lancar.',
  },
  {
    tag: 'Menu Juara',
    highlight: 'Dimsum Mentai',
    title: 'Terlaris minggu ini (142 porsi).',
    desc: 'Margin kontribusi stabil di 64% untuk pesanan dine-in & QRIS.',
  },
  {
    tag: 'Stok Aman',
    highlight: '3 Hari Ke Depan',
    title: 'Saus mentai & kulit pangsit cukup.',
    desc: 'Cukup restok ulang Daging Ayam Giling hari ini sebelum jam ramai.',
  },
];

function handleSpotlightMove(e: React.MouseEvent<HTMLDivElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  e.currentTarget.style.setProperty('--mx', `${x}px`);
  e.currentTarget.style.setProperty('--my', `${y}px`);
}

export function AuthOnboardingGate() {
  const {
    user,
    authReady,
    cloudLoading,
    cloudBusy,
    availableStaffInvites,
    enterStaffWorkspace,
    enterLocalPreview,
    signIn,
    signOut,
    initializeEmptyBusiness,
    loadDemoData,
  } = useBusiness();

  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('insight');
  const [roleMode, setRoleMode] = useState<LoginRoleMode>('owner');
  const [checkedReminders, setCheckedReminders] = useState<Record<string, boolean>>({});
  const [insightIdx, setInsightIdx] = useState(0);
  const [insightPaused, setInsightPaused] = useState(false);

  // Interactive states for the 3 matching bento cards
  const [selectedDayIdx, setSelectedDayIdx] = useState(6); // default Min (Rp 2,84jt)
  const [posChannel, setPosChannel] = useState<PosChannel>('all');
  const [recipeStepIdx, setRecipeStepIdx] = useState(0);
  const [kdsDone, setKdsDone] = useState<Record<string, boolean>>({ gf218: true });

  // 3D Tilt state for Login Card
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  // Empty business onboarding form
  const [outletName, setOutletName] = useState('');
  const [address, setAddress] = useState('');
  const [initialCapital, setInitialCapital] = useState('1000000');
  const [dailyFixedCost, setDailyFixedCost] = useState('300000');
  const [dailyRevenueTarget, setDailyRevenueTarget] = useState('1000000');
  const [bankAccount, setBankAccount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (insightPaused) return;
    const id = setInterval(() => {
      setInsightIdx((prev) => (prev + 1) % AUTO_INSIGHTS.length);
    }, 4500);
    return () => clearInterval(id);
  }, [insightPaused]);

  const toggleReminder = (id: string) => {
    setCheckedReminders((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLoginCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const ry = ((x - centerX) / centerX) * 4;
    const rx = ((centerY - y) / centerY) * 4;
    setTilt({ rx, ry });
    e.currentTarget.style.setProperty('--mx', `${x}px`);
    e.currentTarget.style.setProperty('--my', `${y}px`);
  };

  const handleLoginCardLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const isStaff = roleMode === 'staff';
  const currentInsight = AUTO_INSIGHTS[insightIdx];
  const activeDay = WEEKLY_DATA[selectedDayIdx];
  const activePos = POS_CHANNELS[posChannel];
  const doneCount = Object.values(checkedReminders).filter(Boolean).length;

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signIn();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      const msg = err instanceof Error ? err.message : '';
      const combined = `${code} ${msg}`;
      console.error('Google Sign-In error:', code || msg, err);

      if (combined.includes('popup-closed-by-user')) {
        setAuthError('Jendela login Google ditutup sebelum selesai. Silakan coba lagi.');
      } else if (combined.includes('cancelled-popup-request')) {
        setAuthError('Permintaan login sebelumnya dibatalkan. Klik tombol masuk lagi sekali.');
      } else if (combined.includes('popup-blocked')) {
        setAuthError('Browser memblokir jendela login. Izinkan popup lalu klik tombol masuk lagi.');
      } else if (combined.includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
        setAuthError(
          `Domain belum diizinkan di Firebase Auth (${host}). Tambahkan domain ini di Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (combined.includes('operation-not-allowed')) {
        setAuthError(
          'Metode login Google belum aktif. Aktifkan Google Sign-In di Firebase Console → Authentication → Sign-in method.'
        );
      } else if (combined.includes('network-request-failed')) {
        setAuthError('Koneksi ke server Google gagal. Periksa koneksi internet Anda lalu coba lagi.');
      } else {
        setAuthError(
          `Gagal masuk dengan Google${code ? ` (${code})` : ''}. Buka tautan aplikasi di tab baru atau coba lagi.`
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStartEmpty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outletName.trim()) {
      setFormError('Masukkan nama usaha atau outlet Anda terlebih dahulu.');
      return;
    }
    setFormError(null);
    await initializeEmptyBusiness({
      name: outletName.trim(),
      address: address.trim(),
      initialCapital: Math.max(0, Number(initialCapital) || 0),
      dailyFixedCost: Math.max(0, Number(dailyFixedCost) || 0),
      dailyRevenueTarget: Math.max(0, Number(dailyRevenueTarget) || 0),
      bankAccount: bankAccount.trim(),
    });
  };

  // 1. Loading Auth or Initial Cloud State
  if (!authReady || (user && cloudLoading)) {
    return (
      <div className="min-h-screen bg-[#EDE8DF] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3.5 text-center">
          <BrandMark size={44} />
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin text-[#14263E]" />
            <span>Menyiapkan workspace KasirLoka Anda...</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Signed-Out Screen — Unified Navy-Inspired Bento Aesthetic
  if (!user) {
    return (
      <div className="min-h-screen bg-[#EDE8DF] text-slate-900 relative overflow-hidden flex flex-col selection:bg-[#14263E] selection:text-white">
        <style>{`
          @keyframes klOrbA {
            0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
            50% { transform: translate3d(45px, -30px, 0) scale(1.14); }
          }
          @keyframes klOrbB {
            0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
            50% { transform: translate3d(-40px, 30px, 0) scale(1.1); }
          }
          @keyframes klMarqueeSmooth {
            0% { transform: translate3d(0, 0, 0); }
            100% { transform: translate3d(-50%, 0, 0); }
          }
          @keyframes klSpinSmooth {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          @keyframes klLoginGlow {
            0%, 100% {
              opacity: 0.45;
              transform: translate3d(-12%, -10%, 0) scale(1);
            }
            50% {
              opacity: 0.9;
              transform: translate3d(18%, 14%, 0) scale(1.2);
            }
          }
          @keyframes klBtnShimmer {
            0% { transform: translateX(-130%) skewX(-18deg); }
            45%, 100% { transform: translateX(260%) skewX(-18deg); }
          }
          @keyframes klParticleFloat {
            0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.25; }
            50% { transform: translate3d(0, -14px, 0); opacity: 0.8; }
          }
          @keyframes klRise {
            from { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.99); }
            to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
          }
          @keyframes klInsightIn {
            from { opacity: 0; transform: translate3d(0, 8px, 0); }
            to { opacity: 1; transform: translate3d(0, 0, 0); }
          }
          @keyframes klPopCheck {
            0% { transform: scale(0.75); }
            55% { transform: scale(1.18); }
            100% { transform: scale(1); }
          }
          @keyframes klProgress {
            from { width: 0%; }
            to { width: 100%; }
          }

          .kl-orb-a { animation: klOrbA 12s ease-in-out infinite; will-change: transform; }
          .kl-orb-b { animation: klOrbB 15s ease-in-out infinite; will-change: transform; }

          .kl-marquee-track {
            display: flex;
            width: max-content;
            will-change: transform;
            animation: klMarqueeSmooth 34s linear infinite;
          }
          .kl-marquee-wrapper:hover .kl-marquee-track {
            animation-play-state: paused;
          }

          .kl-spin-border {
            will-change: transform;
            animation: klSpinSmooth 6.5s linear infinite;
          }
          .kl-login-glow {
            will-change: transform, opacity;
            animation: klLoginGlow 6.5s ease-in-out infinite;
          }
          .kl-btn-shimmer {
            animation: klBtnShimmer 4.8s ease-in-out infinite;
          }
          .kl-particle {
            animation: klParticleFloat 4.2s ease-in-out infinite;
          }
          .kl-rise {
            animation: klRise 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          }
          .kl-insight-in {
            animation: klInsightIn 0.4s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          }
          .kl-pop-check {
            animation: klPopCheck 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
          }
          .kl-progress-bar {
            animation: klProgress 4.5s linear forwards;
          }

          .kl-spotlight {
            position: relative;
            overflow: hidden;
            transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1),
                        box-shadow 0.25s ease,
                        border-color 0.25s ease;
          }
          .kl-spotlight::before {
            content: '';
            pointer-events: none;
            position: absolute;
            inset: 0;
            opacity: 0;
            transition: opacity 0.25s ease;
            background: radial-gradient(
              260px circle at var(--mx, 50%) var(--my, 50%),
              rgba(20, 38, 62, 0.08),
              transparent 70%
            );
            z-index: 0;
          }
          .kl-spotlight:hover::before { opacity: 1; }
          .kl-spotlight:hover {
            transform: translateY(-2px);
            box-shadow: 0 20px 44px rgba(20, 38, 62, 0.11);
            border-color: rgba(20, 38, 62, 0.28);
          }

          .kl-spotlight-dark::before {
            content: '';
            pointer-events: none;
            position: absolute;
            inset: 0;
            opacity: 0;
            transition: opacity 0.25s ease;
            background: radial-gradient(
              280px circle at var(--mx, 50%) var(--my, 50%),
              rgba(147, 197, 253, 0.22),
              transparent 70%
            );
            z-index: 1;
          }
          .kl-spotlight-dark:hover::before { opacity: 1; }
        `}</style>

        {/* Layered Architectural Background */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#EDE8DF]">
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, #E7EEF5 0%, #F2EDE4 48%, #E4DFD5 100%)',
            }}
          />
          <div
            className="kl-orb-a absolute -top-32 -left-24 h-[560px] w-[560px] rounded-full blur-[95px] opacity-75"
            style={{
              background:
                'radial-gradient(circle, rgba(30, 64, 110, 0.24) 0%, rgba(147, 197, 253, 0.12) 50%, transparent 72%)',
            }}
          />
          <div
            className="kl-orb-b absolute -bottom-32 -right-20 h-[600px] w-[600px] rounded-full blur-[100px] opacity-80"
            style={{
              background:
                'radial-gradient(circle, rgba(180, 145, 105, 0.28) 0%, rgba(217, 199, 175, 0.15) 50%, transparent 72%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-[0.45]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(20, 38, 62, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(20, 38, 62, 0.06) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[760px] w-[760px] rounded-full border border-[#14263E]/[0.06]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[1060px] w-[1060px] rounded-full border border-[#14263E]/[0.04]" />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 75% 70% at 50% 50%, transparent 45%, rgba(20, 38, 62, 0.08) 100%)',
            }}
          />
        </div>

        {/* Seamless Ticker Bar — Smooth & Pauses on Hover */}
        <div
          className="kl-marquee-wrapper relative z-10 border-b border-[#E3DBD0] bg-[#14263E] text-white overflow-hidden py-2 cursor-default"
          title="Arahkan kursor untuk menjeda"
        >
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#14263E] to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#14263E] to-transparent z-10" />

          <div className="kl-marquee-track text-[11px] font-medium tracking-wide">
            {[0, 1].map((groupIdx) => (
              <div key={groupIdx} className="flex shrink-0 items-center gap-12 pr-12">
                {LIVE_TICKER.map((item, idx) => (
                  <span
                    key={`${groupIdx}-${idx}`}
                    className="inline-flex items-center gap-2 whitespace-nowrap text-slate-200 transition-colors hover:text-white"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-300 animate-pulse" />
                    {item}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Minimal Header */}
        <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 sm:px-10 pt-6 pb-2">
          <a
            href="#"
            onClick={(e) => e.preventDefault()}
            className="group flex items-center gap-3 cursor-pointer"
          >
            <BrandMark size={36} />
            <div>
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 leading-none block">
                KasirLoka
              </span>
              <span className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[#14263E]">
                Smart F&B Cloud
              </span>
            </div>
          </a>

          <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#DFD6C8] bg-white/80 px-3.5 py-1.5 text-[11px] font-semibold text-slate-700 backdrop-blur-sm shadow-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Sinkron Cloud Real-Time</span>
          </div>
        </header>

        {/* Main Bento Stage */}
        <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 sm:px-10 py-6 lg:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* BENTO 1 (Left-Top): Unified Navy-Accented Hero + Interactive Weekly Chart */}
            <div
              onMouseMove={handleSpotlightMove}
              className="kl-spotlight kl-rise lg:col-span-7 rounded-3xl border border-[#14263E]/15 bg-white/92 p-7 sm:p-9 backdrop-blur-md flex flex-col justify-between shadow-[0_14px_40px_rgba(20,38,62,0.08)]"
            >
              {/* Subtle top accent stripe matching login card */}
              <div className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#14263E] via-sky-400/70 to-[#14263E]/20" />

              <div className="relative z-10 space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#14263E]/15 bg-[#14263E]/[0.05] px-3.5 py-1 text-[11px] font-bold tracking-wide text-[#14263E]">
                  <TrendingUp className="h-3.5 w-3.5 text-sky-600" />
                  <span>WORKSPACE OPERASIONAL UMKM F&B</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl xl:text-[44px] font-extrabold tracking-tight leading-[1.08] text-[#0F1F35]">
                  Jualan Makin Cepat, Stok & Laba{' '}
                  <span className="text-[#1D4E89]">Otomatis Terjaga.</span>
                </h1>
                <p className="text-sm leading-relaxed text-slate-600 max-w-xl">
                  Bukan sekadar mesin kasir. KasirLoka menghubungkan pesanan POS, antrean dapur,
                  resep 4-tahap, dan insight harian dalam satu tampilan yang bersih.
                </p>
              </div>

              {/* Interactive Weekly Metric Strip (Hover/Click Bar) */}
              <div className="relative z-10 mt-7 pt-6 border-t border-[#14263E]/10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                <div className="grid grid-cols-2 gap-6 sm:gap-8">
                  <div key={`omzet-${selectedDayIdx}`} className="kl-insight-in">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      Omzet ({activeDay.day})
                    </p>
                    <p className="mt-1 font-mono text-xl sm:text-2xl font-extrabold text-[#14263E] tabular-nums">
                      Rp {activeDay.omzet.toFixed(2).replace('.', ',')}jt
                    </p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700">
                      {activeDay.delta} ↑
                    </span>
                  </div>
                  <div key={`margin-${selectedDayIdx}`} className="kl-insight-in">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      Margin Bersih
                    </p>
                    <p className="mt-1 font-mono text-xl sm:text-2xl font-extrabold text-[#14263E] tabular-nums">
                      {activeDay.margin.toFixed(1).replace('.', ',')}%
                    </p>
                    <span className="text-[11px] font-medium text-slate-500">Auto HPP</span>
                  </div>
                </div>

                {/* Clickable Bar Chart */}
                <div className="flex flex-col items-start sm:items-end gap-1.5">
                  <span className="text-[10px] font-semibold text-slate-400">
                    Pilih hari untuk lihat detail
                  </span>
                  <div className="flex items-end gap-1.5 h-14">
                    {WEEKLY_DATA.map((d, i) => {
                      const active = i === selectedDayIdx;
                      return (
                        <button
                          key={d.day}
                          type="button"
                          onMouseEnter={() => setSelectedDayIdx(i)}
                          onClick={() => setSelectedDayIdx(i)}
                          aria-label={`Lihat data hari ${d.day}`}
                          className="group flex flex-col items-center gap-1 cursor-pointer focus:outline-none"
                        >
                          <span
                            className={`w-3.5 sm:w-4 rounded-t-md transition-all duration-300 ${
                              active
                                ? 'bg-[#14263E] shadow-[0_0_12px_rgba(20,38,62,0.35)]'
                                : 'bg-[#D6CFC3] group-hover:bg-sky-300'
                            }`}
                            style={{ height: `${Math.max(14, (d.h / 100) * 44)}px` }}
                          />
                          <span
                            className={`text-[9px] font-bold transition-colors ${
                              active ? 'text-[#14263E]' : 'text-slate-400'
                            }`}
                          >
                            {d.day[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* BENTO 2 (Right): 3D Tilt + Dual-Beam Border Login Card */}
            <div className="kl-rise lg:col-span-5 relative" style={{ perspective: '1000px' }}>
              <div
                onMouseMove={handleLoginCardMove}
                onMouseLeave={handleLoginCardLeave}
                style={{
                  transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                  transition: 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="relative h-full w-full rounded-3xl p-[2px] overflow-hidden shadow-[0_24px_60px_rgba(20,38,62,0.24)]"
              >
                <div
                  className="kl-spin-border pointer-events-none absolute -inset-[100%]"
                  style={{
                    background:
                      'conic-gradient(from 0deg, rgba(147,197,253,0.12) 0deg, rgba(96,165,250,0.9) 45deg, rgba(255,255,255,0.98) 70deg, rgba(147,197,253,0.12) 115deg, rgba(147,197,253,0.12) 180deg, rgba(96,165,250,0.8) 225deg, rgba(224,242,254,0.9) 250deg, rgba(147,197,253,0.12) 295deg, rgba(147,197,253,0.12) 360deg)',
                  }}
                />

                <div className="kl-spotlight-dark relative z-10 h-full w-full rounded-[22px] bg-[#14263E] p-7 sm:p-9 text-white flex flex-col justify-between overflow-hidden">
                  <div
                    className="kl-login-glow pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-[65px]"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(96, 165, 250, 0.38) 0%, rgba(147, 197, 253, 0.14) 50%, transparent 72%)',
                    }}
                  />
                  <div
                    className="kl-login-glow pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full blur-[65px]"
                    style={{
                      animationDelay: '-3.2s',
                      background:
                        'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, rgba(186, 230, 253, 0.08) 55%, transparent 75%)',
                    }}
                  />

                  <span
                    className="kl-particle pointer-events-none absolute top-14 right-12 h-1.5 w-1.5 rounded-full bg-sky-300/70"
                    style={{ animationDelay: '0s' }}
                  />
                  <span
                    className="kl-particle pointer-events-none absolute bottom-28 right-8 h-1 w-1 rounded-full bg-white/50"
                    style={{ animationDelay: '-1.5s' }}
                  />
                  <span
                    className="kl-particle pointer-events-none absolute top-28 left-8 h-1 w-1 rounded-full bg-sky-200/60"
                    style={{ animationDelay: '-2.8s' }}
                  />

                  <div className="relative z-10 space-y-6">
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-200">
                        {isStaff ? 'Akses Tim Outlet' : 'Masuk ke Workspace'}
                      </p>
                      <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                        {isStaff ? 'Login Karyawan' : 'Mulai Kelola Outlet'}
                      </h2>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {isStaff
                          ? 'Gunakan akun Google yang sudah didaftarkan pemilik untuk masuk ke Kasir POS atau Layar Dapur.'
                          : 'Masuk dengan Google. Pemilik baru bisa langsung membuat outlet kosong atau mencoba data simulasi.'}
                      </p>
                    </div>

                    <div className="relative grid grid-cols-2 rounded-xl bg-white/10 p-1">
                      <div
                        className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-sm transition-transform duration-300 ease-out ${
                          isStaff ? 'translate-x-[calc(100%+4px)]' : 'translate-x-0'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setRoleMode('owner')}
                        className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                          !isStaff ? 'text-[#14263E]' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <Briefcase className="h-3.5 w-3.5" />
                        <span>Pemilik</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRoleMode('staff')}
                        className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                          isStaff ? 'text-[#14263E]' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Karyawan</span>
                      </button>
                    </div>

                    {authError && (
                      <div className="space-y-2.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3.5 py-2.5 text-xs font-medium text-rose-100">
                        <p>{authError}</p>
                        <button
                          type="button"
                          onClick={enterLocalPreview}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/25 cursor-pointer"
                        >
                          Buka Preview Dashboard (Data Demo Lokal)
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      disabled={authBusy}
                      className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-white px-5 py-4 text-sm font-bold text-[#14263E] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-50 hover:shadow-sky-300/25 hover:shadow-xl active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                    >
                      <span
                        className="kl-btn-shimmer pointer-events-none absolute top-0 left-0 h-full w-1/3"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent, rgba(20, 38, 62, 0.14), transparent)',
                        }}
                      />
                      {authBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#14263E]" />
                      ) : (
                        <GoogleIcon />
                      )}
                      <span>
                        {authBusy
                          ? 'Menghubungkan ke Google...'
                          : isStaff
                          ? 'Masuk Karyawan dengan Google'
                          : 'Lanjutkan dengan Google'}
                      </span>
                    </button>
                  </div>

                  <div className="relative z-10 mt-7 flex flex-wrap items-center gap-4 border-t border-white/15 pt-4 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-sky-300" />
                      Cloud Aman
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-sky-300" />
                      Multi-Peran
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-sky-300" />
                      Resep 4-Tahap
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* BENTO 3 (Bottom-Left): Interactive Feature Dock (Matches Login Palette) */}
            <div
              onMouseMove={handleSpotlightMove}
              className="kl-spotlight kl-rise lg:col-span-8 rounded-3xl border border-[#14263E]/15 bg-white/92 backdrop-blur-md shadow-[0_14px_40px_rgba(20,38,62,0.08)] overflow-hidden"
            >
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#14263E]/10 bg-[#14263E]/[0.03] px-5 py-3">
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#14263E]">
                  Coba Klik Tab Interaktif
                </span>
                <div className="inline-flex flex-wrap rounded-xl bg-[#14263E]/[0.07] p-1 gap-1">
                  {[
                    { id: 'insight' as const, label: 'Insight & Reminder', icon: Bell },
                    { id: 'pos' as const, label: 'Kasir POS', icon: ShoppingBag },
                    { id: 'recipe' as const, label: 'Resep', icon: Layers },
                    { id: 'kds' as const, label: 'Layar Dapur', icon: ChefHat },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = previewTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPreviewTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all duration-200 cursor-pointer ${
                          active
                            ? 'bg-[#14263E] text-white shadow-sm'
                            : 'text-slate-600 hover:bg-white hover:text-[#14263E]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative z-10 p-5">
                {previewTab === 'insight' && (
                  <div key="insight" className="kl-insight-in space-y-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-500">
                        Klik kartu untuk menandai selesai
                      </span>
                      <span className="rounded-full bg-[#14263E]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#14263E]">
                        {doneCount}/2 Selesai
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        {
                          id: 'stock',
                          badge: 'Stok Menipis',
                          title: 'Daging Ayam Giling sisa 1,2 kg',
                          desc: 'Cukup ±18 porsi lagi — disarankan restok hari ini.',
                          icon: AlertTriangle,
                        },
                        {
                          id: 'closing',
                          badge: 'Tutup Kasir',
                          title: 'Rekonsiliasi kas & QRIS 22:00',
                          desc: 'Cocokkan laci tunai dengan 64 struk transaksi.',
                          icon: Clock,
                        },
                      ].map((rem) => {
                        const done = Boolean(checkedReminders[rem.id]);
                        const Icon = rem.icon;
                        return (
                          <button
                            key={rem.id}
                            type="button"
                            onClick={() => toggleReminder(rem.id)}
                            className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                              done
                                ? 'border-[#14263E]/20 bg-[#14263E]/[0.04]'
                                : 'border-[#14263E]/12 bg-white hover:border-[#14263E]/35'
                            }`}
                          >
                            <div
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                done
                                  ? 'kl-pop-check border-[#14263E] bg-[#14263E] text-white'
                                  : 'border-slate-300 bg-white text-transparent'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`text-xs font-bold transition-colors ${
                                    done ? 'text-slate-400 line-through' : 'text-[#0F1F35]'
                                  }`}
                                >
                                  {rem.title}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#14263E]/[0.07] px-2 py-0.5 text-[10px] font-bold text-[#14263E]">
                                  <Icon className="h-2.5 w-2.5" />
                                  {rem.badge}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-slate-500">{rem.desc}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {previewTab === 'pos' && (
                  <div key="pos" className="kl-insight-in space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['all', 'qris', 'ojol'] as PosChannel[]).map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setPosChannel(ch)}
                          className={`rounded-full px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                            posChannel === ch
                              ? 'bg-[#14263E] text-white'
                              : 'border border-[#14263E]/15 bg-white text-slate-600 hover:border-[#14263E]/40'
                          }`}
                        >
                          {POS_CHANNELS[ch].label}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-2xl border border-[#14263E]/12 bg-[#FAF8F4] p-4">
                        <p className="text-[10px] font-bold uppercase text-slate-500">Omzet</p>
                        <p className="mt-1 font-mono text-lg font-extrabold text-[#0F1F35]">
                          {activePos.omzet}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#14263E]/12 bg-[#FAF8F4] p-4">
                        <p className="text-[10px] font-bold uppercase text-slate-500">Transaksi</p>
                        <p className="mt-1 font-mono text-lg font-extrabold text-[#0F1F35]">
                          {activePos.trx}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#14263E] bg-[#14263E] p-4 text-white">
                        <p className="text-[10px] font-bold uppercase text-sky-200">Margin</p>
                        <p className="mt-1 font-mono text-lg font-extrabold">
                          {activePos.margin}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {previewTab === 'recipe' && (
                  <div key="recipe" className="kl-insight-in space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {RECIPE_STEPS.map((s, idx) => {
                        const active = idx === recipeStepIdx;
                        return (
                          <button
                            key={s.step}
                            type="button"
                            onClick={() => setRecipeStepIdx(idx)}
                            className={`rounded-xl border p-3.5 text-left transition-all duration-200 cursor-pointer ${
                              active
                                ? 'border-[#14263E] bg-[#14263E] text-white shadow-sm'
                                : 'border-[#14263E]/12 bg-[#FAF8F4] text-slate-900 hover:border-[#14263E]/35'
                            }`}
                          >
                            <span
                              className={`font-mono text-[10px] font-bold ${
                                active ? 'text-sky-200' : 'text-[#14263E]'
                              }`}
                            >
                              Tahap {s.step}
                            </span>
                            <p className="mt-1 text-xs font-extrabold">{s.label}</p>
                          </button>
                        );
                      })}
                    </div>
                    <p className="rounded-xl border border-[#14263E]/10 bg-[#14263E]/[0.04] px-3.5 py-2 text-[11px] font-medium text-[#14263E]">
                      {RECIPE_STEPS[recipeStepIdx].detail}
                    </p>
                  </div>
                )}

                {previewTab === 'kds' && (
                  <div key="kds" className="kl-insight-in grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        id: 'm04',
                        title: 'Meja 04',
                        items: '2× Dimsum Mentai Isi 6',
                      },
                      {
                        id: 'gf218',
                        title: 'GrabFood #GF-218',
                        items: '1× Paket Family Mix',
                      },
                    ].map((order) => {
                      const ready = Boolean(kdsDone[order.id]);
                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() =>
                            setKdsDone((prev) => ({ ...prev, [order.id]: !prev[order.id] }))
                          }
                          className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                            ready
                              ? 'border-[#14263E] bg-[#14263E]/[0.04]'
                              : 'border-[#14263E]/12 bg-white hover:border-[#14263E]/35'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-xs font-extrabold text-[#0F1F35]">
                              {order.title}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                                ready
                                  ? 'bg-[#14263E] text-white'
                                  : 'bg-[#14263E]/10 text-[#14263E]'
                              }`}
                            >
                              {ready ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3" /> Siap
                                </>
                              ) : (
                                <>
                                  <Flame className="h-3 w-3" /> Prioritas
                                </>
                              )}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[11px] text-slate-600">{order.items}</p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* BENTO 4 (Bottom-Right): Navy-Themed Auto-Rotating Insight Card */}
            <div
              onMouseMove={handleSpotlightMove}
              onMouseEnter={() => setInsightPaused(true)}
              onMouseLeave={() => setInsightPaused(false)}
              className="kl-spotlight-dark kl-rise lg:col-span-4 relative rounded-3xl border border-[#14263E]/20 bg-[#14263E] p-6 text-white shadow-[0_14px_40px_rgba(20,38,62,0.18)] flex flex-col justify-between overflow-hidden"
            >
              <div
                className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full blur-[50px]"
                style={{
                  background: 'radial-gradient(circle, rgba(96,165,250,0.32), transparent 70%)',
                }}
              />

              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-200">
                  Insight Otomatis
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-300 animate-pulse" />
                  {insightPaused ? 'Dijeda' : 'Live'}
                </span>
              </div>

              <div key={insightIdx} className="relative z-10 kl-insight-in my-3 space-y-1.5">
                <span className="inline-block rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-200">
                  {currentInsight.tag} · {currentInsight.highlight}
                </span>
                <p className="text-sm font-bold leading-snug text-white">
                  {currentInsight.title}
                </p>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  {currentInsight.desc}
                </p>
              </div>

              <div className="relative z-10 space-y-2.5">
                {/* Thin Auto-Advance Progress Line */}
                <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    key={`${insightIdx}-${insightPaused}`}
                    className={`h-full bg-sky-300 ${insightPaused ? 'w-1/3 opacity-50' : 'kl-progress-bar'}`}
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {AUTO_INSIGHTS.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setInsightIdx(idx)}
                      aria-label={`Insight ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === insightIdx ? 'w-6 bg-white' : 'w-1.5 bg-white/30 hover:bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // 3. First-Time Workspace Onboarding Gate (User Signed In, No Branches Yet)
  return (
    <div className="min-h-screen bg-[#EDE8DF] flex flex-col">
      <header className="border-b border-[#E3DBD0] bg-white px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandMark size={30} />
            <span className="font-display text-lg font-extrabold text-slate-900">KasirLoka</span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline text-slate-500">{user.email}</span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-600 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-5xl space-y-6">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#14263E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#14263E]" />
              Persiapan Outlet Pertama
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              Halo, {user.displayName || 'Pemilik Usaha'} — Siapkan Outlet Anda
            </h1>
            <p className="text-sm text-slate-600">
              Mulai dari nol untuk usaha asli Anda, atau coba eksplorasi dulu dengan data contoh.
              Laporan bulan lalu & bulan ini bisa diimpor kapan saja dari menu Kelola Data.
            </p>
          </div>

          {availableStaffInvites.length > 0 && (
            <div className="rounded-2xl border border-[#DCE4EE] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#14263E]">
                <Database className="h-4 w-4" />
                <span>Undangan Akses Karyawan Ditemukan</span>
              </div>
              <div className="space-y-2">
                {availableStaffInvites.map((invite) => (
                  <div
                    key={invite.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#DCE4EE] bg-[#F4F7FB] px-4 py-3"
                  >
                    <div className="text-xs">
                      <p className="font-bold text-slate-900">{invite.outletName}</p>
                      <p className="text-slate-500">
                        Masuk sebagai{' '}
                        <span className="font-semibold text-[#14263E] capitalize">
                          {invite.role}
                        </span>{' '}
                        ({invite.staffName})
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={cloudBusy}
                      onClick={() => void enterStaffWorkspace(invite)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#14263E] px-4 py-2 text-xs font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0F1E32] disabled:opacity-60 cursor-pointer"
                    >
                      <span>Masuk Mode Karyawan</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleStartEmpty}
              className="lg:col-span-7 rounded-2xl border-2 border-[#14263E] bg-white p-6 sm:p-7 shadow-sm space-y-5"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[#14263E]">
                  <Store className="h-4 w-4" />
                  <span className="text-xs font-bold">Disarankan untuk Usaha Asli</span>
                </div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  Mulai Usaha Baru (Data Kosong)
                </h2>
                <p className="text-xs text-slate-500">
                  Mulai dari nol tanpa data contoh. Buat outlet pertama Anda, lalu input bahan baku,
                  resep, dan menu jual asli Anda.
                </p>
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-semibold text-slate-700">
                    Nama Usaha / Outlet *
                  </label>
                  <input
                    type="text"
                    required
                    value={outletName}
                    onChange={(e) => setOutletName(e.target.value)}
                    placeholder="cth: Dimsum Mentai Berkah — Cabang Utama"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#14263E] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-semibold text-slate-700">
                    Alamat Outlet (Opsional)
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="cth: Jl. Tebet Barat Dalam No. 12, Jakarta"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#14263E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-slate-700">
                    Modal Awal Kas (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={initialCapital}
                    onChange={(e) => setInitialCapital(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 tabular-nums focus:border-[#14263E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-slate-700">
                    Rekening Bank / QRIS (Opsional)
                  </label>
                  <input
                    type="text"
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value)}
                    placeholder="cth: BCA •••• 5193"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#14263E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-slate-700">
                    Biaya Tetap Harian / BEP (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={dailyFixedCost}
                    onChange={(e) => setDailyFixedCost(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 tabular-nums focus:border-[#14263E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-slate-700">
                    Target Omzet Harian (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={dailyRevenueTarget}
                    onChange={(e) => setDailyRevenueTarget(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 tabular-nums focus:border-[#14263E] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={cloudBusy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14263E] px-4 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0F1E32] hover:shadow-md disabled:opacity-60 cursor-pointer"
              >
                {cloudBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Menyiapkan Outlet di Cloud...</span>
                  </>
                ) : (
                  <>
                    <span>Buat Outlet Kosong & Mulai Pakai</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="lg:col-span-5 rounded-2xl border border-[#DFD6C8] bg-white p-6 sm:p-7 space-y-5 shadow-xs">
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#14263E]">
                  Eksplorasi Fitur Terlebih Dahulu
                </p>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  Coba dengan Data Contoh
                </h2>
                <p className="text-xs leading-relaxed text-slate-600">
                  Muat simulasi lengkap bisnis Dimsum & Mentai untuk melihat cara kerja alur stok
                  4-tahap, kasir POS, layar dapur KDS, dan laporan laba rugi secara langsung.
                </p>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-600">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#14263E]" />
                  <span>
                    Contoh lengkap Bahan Baku → Adonan → Dimsum Jadi (40 pcs/batch) → Menu POS
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#14263E]" />
                  <span>
                    Contoh transaksi GrabFood, GoFood, QRIS, cashflow, dan analisis BEP harian
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#14263E]" />
                  <span>
                    Kapan pun siap, Anda bisa menghapus data contoh dan memulai data usaha kosong
                  </span>
                </li>
              </ul>

              <button
                type="button"
                disabled={cloudBusy}
                onClick={() => void loadDemoData()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DFD6C8] bg-[#FAF8F4] px-4 py-3 text-sm font-bold text-slate-900 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#14263E] hover:bg-[#F4F7FB] disabled:opacity-60 cursor-pointer"
              >
                {cloudBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#14263E]" />
                    <span>Memuat Data Contoh...</span>
                  </>
                ) : (
                  <span>Muat Data Contoh Dimsum & Mentai</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
