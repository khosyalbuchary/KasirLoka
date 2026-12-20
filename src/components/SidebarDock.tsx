import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Database,
  LogOut,
  Search,
  Sparkles,
  Star,
  Waves,
  X,
} from 'lucide-react';
import { ModuleId } from '../types';
import { formatIDR } from '../utils/format';

export interface SidebarNavItem {
  id: ModuleId;
  label: string;
  section: 'ops' | 'finance' | 'tools';
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
}

interface SidebarDockProps {
  items: SidebarNavItem[];
  activeModule: ModuleId;
  onNavigate: (id: ModuleId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeKitchenCount: number;
  criticalStockCount: number;
  todayRevenue: number;
  bepPercent: number;
  branchName: string;
  userName: string;
  userEmail?: string | null;
  photoUrl?: string | null;
  onPickPhoto: (url: string) => void;
  onOpenWorkspaceModal: () => void;
  onOpenCommand: () => void;
  onSignOut: () => void;
  mobile?: boolean;
  onCloseMobile?: () => void;
}

const PREVIEW_HINTS: Partial<Record<ModuleId, string>> = {
  overview: 'Cek BEP & matrix',
  pos: 'Input struk cepat',
  kitchen: 'Antrean KDS live',
  inventory: 'Stok & waste',
  team: 'Shift & akses',
  cashflow: 'Kas & QRIS',
  hpp: 'Hitung margin',
  promo: 'Simulasi diskon',
};

function getInitials(name?: string | null, email?: string | null): string {
  const src = (name || email || 'KL').trim();
  const parts = src.split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

export function SidebarDock({
  items,
  activeModule,
  onNavigate,
  collapsed,
  onToggleCollapse,
  activeKitchenCount,
  criticalStockCount,
  todayRevenue,
  bepPercent,
  branchName,
  userName,
  userEmail,
  photoUrl,
  onPickPhoto,
  onOpenWorkspaceModal,
  onOpenCommand,
  onSignOut,
  mobile = false,
  onCloseMobile,
}: SidebarDockProps) {
  const [filter, setFilter] = useState('');
  const [pinnedIds, setPinnedIds] = useState<ModuleId[]>(['pos', 'inventory']);
  const [hoveredId, setHoveredId] = useState<ModuleId | null>(null);
  const [clickedId, setClickedId] = useState<ModuleId | null>(null);
  const [quietMotion, setQuietMotion] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const togglePin = (e: React.MouseEvent, id: ModuleId) => {
    e.stopPropagation();
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id].slice(0, 4)
    );
  };

  const filteredItems = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.keywords.toLowerCase().includes(q)
    );
  }, [items, filter]);

  const pinnedItems = useMemo(
    () => items.filter((i) => pinnedIds.includes(i.id)),
    [items, pinnedIds]
  );

  const groups: { title: string; section: SidebarNavItem['section'] }[] = [
    { title: 'Operasional Outlet', section: 'ops' },
    { title: 'Keuangan & Mitra', section: 'finance' },
    { title: 'Alat Bisnis F&B', section: 'tools' },
  ];

  const showPhoto = Boolean(photoUrl) && !imgFailed;

  const handleRowPointerMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    e.currentTarget.style.setProperty('--hx', `${x}%`);
  };

  const handleSelect = (id: ModuleId) => {
    setClickedId(id);
    window.setTimeout(() => {
      setClickedId((curr) => (curr === id ? null : curr));
    }, 420);
    onNavigate(id);
    setProfileOpen(false);
  };

  const renderRow = (item: SidebarNavItem, showPin = true) => {
    const Icon = item.icon;
    const active = activeModule === item.id;
    const isHovered = hoveredId === item.id;
    const isClicked = clickedId === item.id;
    const pinned = pinnedIds.includes(item.id);
    const badge =
      item.id === 'kitchen'
        ? activeKitchenCount
        : item.id === 'inventory'
        ? criticalStockCount
        : 0;

    return (
      <div
        key={item.id}
        onMouseEnter={() => setHoveredId(item.id)}
        onMouseLeave={() => setHoveredId(null)}
        className="relative group/item"
      >
        <button
          type="button"
          onPointerMove={handleRowPointerMove}
          onClick={() => handleSelect(item.id)}
          className={`relative flex w-full items-center justify-between gap-2 overflow-hidden rounded-xl px-3 py-2.5 text-xs font-semibold cursor-pointer transition-all duration-200 ${
            active
              ? 'bg-white text-[#14263E] shadow-[0_10px_24px_rgba(0,0,0,0.28)] translate-x-0.5'
              : 'text-slate-200/90 hover:bg-white/[0.11] hover:text-white hover:translate-x-1.5'
          } ${collapsed ? 'justify-center px-2' : ''}`}
        >
          {/* Pre-click cursor spotlight */}
          {!active && (
            <span
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover/item:opacity-100"
              style={{
                background:
                  'radial-gradient(120px circle at var(--hx, 50%) 50%, rgba(125, 211, 252, 0.22), transparent 75%)',
              }}
            />
          )}

          {/* Active left indicator */}
          {active && !collapsed && (
            <span className="absolute left-1 top-2 bottom-2 w-1 rounded-full bg-[#14263E]" />
          )}

          {/* Click feedback ring */}
          {isClicked && (
            <span className="kl-nav-ring pointer-events-none absolute inset-0 rounded-xl border border-sky-300/80" />
          )}

          <span className="relative z-10 flex items-center gap-2.5 min-w-0">
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                active
                  ? 'bg-[#14263E]/10 text-[#14263E]'
                  : 'bg-white/[0.06] text-sky-300 group-hover/item:scale-110 group-hover/item:bg-sky-400/20 group-hover/item:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
            {!collapsed && (
              <span className="flex flex-col items-start min-w-0">
                <span className="truncate leading-tight">{item.label}</span>
                {!active && isHovered && PREVIEW_HINTS[item.id] && (
                  <span className="text-[9px] font-medium text-sky-200/85 leading-tight">
                    {PREVIEW_HINTS[item.id]}
                  </span>
                )}
              </span>
            )}
          </span>

          {!collapsed && (
            <span className="relative z-10 flex items-center gap-1.5 shrink-0">
              {badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                    item.id === 'kitchen'
                      ? active
                        ? 'bg-[#14263E] text-white'
                        : 'bg-sky-400/25 text-sky-200 animate-pulse'
                      : 'bg-amber-400/25 text-amber-200'
                  }`}
                >
                  {badge}
                </span>
              )}
              {showPin && (
                <span
                  role="button"
                  tabIndex={-1}
                  onClick={(e) => togglePin(e, item.id)}
                  title={pinned ? 'Lepas pin' : 'Pin ke cepat'}
                  className={`rounded p-0.5 transition ${
                    pinned
                      ? 'text-amber-300 opacity-100'
                      : 'opacity-0 group-hover/item:opacity-75 hover:text-amber-300'
                  }`}
                >
                  <Star className={`h-3 w-3 ${pinned ? 'fill-amber-300' : ''}`} />
                </span>
              )}
            </span>
          )}
        </button>

        {collapsed && !mobile && (
          <div className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 z-50 -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-xl border border-white/15 bg-[#0F1F35] px-3 py-1.5 text-[11px] font-bold text-white opacity-0 shadow-2xl transition-all duration-150 group-hover/item:translate-x-0 group-hover/item:opacity-100">
            {item.label}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      className={`relative flex h-full flex-col justify-between overflow-visible border-r border-[#14263E]/25 bg-[#14263E] text-slate-100 select-none transition-all duration-300 ${
        quietMotion ? 'kl-sidebar-reduced' : ''
      } ${mobile ? 'w-72 max-w-[85vw]' : collapsed ? 'w-[80px]' : 'w-[272px]'}`}
    >
      {/* Animated Ambient Background Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="kl-sb-aura-a absolute -top-24 -left-20 h-64 w-64 rounded-full blur-[75px]"
          style={{
            background:
              'radial-gradient(circle, rgba(125,211,252,0.34) 0%, rgba(56,189,248,0.12) 55%, transparent 75%)',
          }}
        />
        <div
          className="kl-sb-aura-b absolute bottom-16 -right-24 h-72 w-72 rounded-full blur-[85px]"
          style={{
            background:
              'radial-gradient(circle, rgba(217,199,175,0.22) 0%, rgba(147,197,253,0.1) 55%, transparent 75%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div
          className="kl-sb-sweep absolute inset-x-0 h-24 opacity-35"
          style={{
            background:
              'linear-gradient(180deg, transparent, rgba(186,230,253,0.14), transparent)',
          }}
        />
      </div>

      {/* Header */}
      <div className="relative z-10 flex h-16 items-center justify-between border-b border-white/10 px-4 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="group flex items-center gap-2.5 min-w-0 cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#14263E] shadow-md transition-transform duration-200 group-hover:rotate-6 group-hover:scale-105">
            <Sparkles className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="text-left min-w-0">
              <span className="block truncate font-display text-sm font-extrabold text-white leading-none">
                KasirLoka
              </span>
              <span className="mt-1 block truncate text-[9px] font-bold uppercase tracking-[0.16em] text-sky-200">
                Smart F&amp;B Cloud
              </span>
            </div>
          )}
        </button>

        {mobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white cursor-pointer"
            title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Navigation */}
      <div className="relative z-10 flex-1 overflow-y-auto overflow-x-visible px-3 py-3.5 space-y-4">
        {!collapsed && (
          <>
            <button
              type="button"
              onClick={() => handleSelect('overview')}
              className="w-full rounded-2xl border border-white/15 bg-white/[0.07] p-3 text-left transition hover:-translate-y-0.5 hover:border-sky-300/45 cursor-pointer"
            >
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-sky-200">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live BEP
                </span>
                <span className="font-mono text-white">{bepPercent}%</span>
              </div>
              <p className="mt-1 font-mono text-sm font-extrabold text-white tabular-nums">
                {formatIDR(todayRevenue)}
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-300 to-emerald-300 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(4, bepPercent))}%` }}
                />
              </div>
            </button>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter menu cepat..."
                className="w-full rounded-xl border border-white/12 bg-[#0F1F35]/75 py-2 pl-8 pr-7 text-[11px] text-white placeholder:text-slate-400 focus:border-sky-300/70 focus:outline-none"
              />
              {filter && (
                <button
                  type="button"
                  onClick={() => setFilter('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {!filter && pinnedItems.length > 0 && (
              <div className="space-y-1">
                <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300/90">
                  Pin Cepat
                </p>
                {pinnedItems.map((item) => renderRow(item, false))}
              </div>
            )}
          </>
        )}

        {groups.map((g) => {
          const groupItems = filteredItems.filter((i) => i.section === g.section);
          if (groupItems.length === 0) return null;
          return (
            <div key={g.section} className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-sky-200/70">
                  {g.title}
                </p>
              )}
              {groupItems.map((item) => renderRow(item, true))}
            </div>
          );
        })}
      </div>

      {/* Footer Profil */}
      <div className="relative z-10 border-t border-white/10 bg-[#0F1F35]/85 p-3 shrink-0">
        {profileOpen && !collapsed && (
          <div className="mb-2.5 rounded-2xl border border-white/15 bg-[#192F4D] p-2.5 text-[11px] space-y-1.5 shadow-2xl">
            <p className="truncate font-semibold text-sky-200">{userEmail || 'Akun Terhubung'}</p>
            <button
              type="button"
              onClick={() => setQuietMotion((q) => !q)}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Waves className="h-3.5 w-3.5 text-sky-300" />
                <span>Animasi Latar</span>
              </span>
              <span className="font-mono text-[10px] text-emerald-300">
                {quietMotion ? 'OFF' : 'ON'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                onOpenCommand();
              }}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <span>Pencarian Global</span>
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px]">⌘K</kbd>
            </button>
            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                onOpenWorkspaceModal();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <Database className="h-3.5 w-3.5 text-sky-300" />
              <span>Kelola &amp; Impor Data</span>
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar Akun</span>
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/12 bg-white/[0.06] p-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative group shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Ganti foto profil"
                className="relative h-9 w-9 overflow-hidden rounded-xl border border-sky-300/45 bg-sky-400/20 text-xs font-extrabold text-white transition hover:scale-105 cursor-pointer"
              >
                {showPhoto ? (
                  <img
                    src={photoUrl!}
                    alt={userName}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{getInitials(userName, userEmail)}</span>
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-[#0F1F35]/75 opacity-0 transition group-hover:opacity-100">
                  <Camera className="h-3.5 w-3.5 text-sky-200" />
                </span>
              </button>
              <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#14263E] bg-emerald-400" />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setImgFailed(false);
                  onPickPhoto(URL.createObjectURL(f));
                }}
              />
            </div>

            {!collapsed && (
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="min-w-0 text-left cursor-pointer"
              >
                <p className="truncate text-xs font-bold text-white">{userName}</p>
                <p className="truncate text-[10px] text-sky-200/80">{branchName}</p>
              </button>
            )}
          </div>

          {!collapsed && (
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              title="Menu akun"
              className="rounded-lg px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-white/10 cursor-pointer"
            >
              {profileOpen ? 'Tutup' : 'Akun'}
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
