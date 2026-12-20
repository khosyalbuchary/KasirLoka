import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  LayoutGrid,
  ShoppingCart,
  Users,
  Utensils,
} from 'lucide-react';
import { useBusiness } from '../store/BusinessContext';
import { KitchenStatus, KitchenTicket, ModuleId, TableStatus } from '../types';
import { formatDateTime } from '../utils/format';
import { FNB_HERO_BACKDROP } from '../utils/menuMedia';

interface KitchenModuleProps {
  onNavigate: (mod: ModuleId) => void;
}

export function KitchenModule({ onNavigate }: KitchenModuleProps) {
  const { state, activeBranch, advanceKitchenTicket, toggleKitchenPriority, updateTableStatus } =
    useBusiness();
  const [viewMode, setViewMode] = useState<'kds' | 'tables'>('kds');
  const [zoneFilter, setZoneFilter] = useState<'Semua' | 'Indoor' | 'Outdoor' | 'Bar'>('Semua');

  const branchTickets = useMemo(
    () => state.kitchenTickets.filter((t) => t.branchId === activeBranch.id),
    [state.kitchenTickets, activeBranch.id]
  );

  const columns: {
    status: KitchenStatus;
    title: string;
    nextStatus: KitchenStatus;
    actionLabel: string;
    accentText: string;
    badgeBg: string;
    btnClass: string;
  }[] = [
    {
      status: 'baru',
      title: 'Pesanan Masuk',
      nextStatus: 'dimasak',
      actionLabel: 'Mulai Masak',
      accentText: 'text-[var(--warning)]',
      badgeBg: 'bg-[var(--warning-soft)] text-[var(--warning)]',
      btnClass:
        'bg-[var(--text-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent)] hover:text-white',
    },
    {
      status: 'dimasak',
      title: 'Sedang Dimasak',
      nextStatus: 'siap',
      actionLabel: 'Tandai Siap Saji',
      accentText: 'text-[var(--accent)]',
      badgeBg: 'bg-[var(--accent-soft)] text-[var(--accent)]',
      btnClass: 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]',
    },
    {
      status: 'siap',
      title: 'Siap Saji / Pickup',
      nextStatus: 'selesai',
      actionLabel: 'Selesai Diantar',
      accentText: 'text-[var(--success)]',
      badgeBg: 'bg-[var(--success-soft)] text-[var(--success)]',
      btnClass: 'bg-[var(--success)] text-white hover:opacity-90',
    },
  ];

  const completedCount = branchTickets.filter((t) => t.status === 'selesai').length;
  const activeCount = branchTickets.filter((t) => t.status !== 'selesai').length;

  const filteredTables = state.tables.filter(
    (t) => zoneFilter === 'Semua' || t.zone === zoneFilter
  );

  const renderTicketCard = (ticket: KitchenTicket, col: (typeof columns)[number]) => (
    <div
      key={ticket.id}
      className={`fnb-card p-4 space-y-3.5 transition-all ${
        ticket.priority === 'rush'
          ? 'border-[var(--danger)]/50 ring-1 ring-[var(--danger)]/15'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold text-[var(--text-primary)] truncate">
              {ticket.tableLabel}
            </span>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              · {ticket.channel}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">
            {ticket.customerName} ·{' '}
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {ticket.invoiceNo}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => toggleKitchenPriority(ticket.id)}
          className={`fnb-press inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
            ticket.priority === 'rush'
              ? 'border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-[var(--danger)]'
              : 'border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
          }`}
          title="Ubah prioritas pesanan"
        >
          <Flame className="h-3 w-3" />
          <span>{ticket.priority === 'rush' ? 'Prioritas' : 'Normal'}</span>
        </button>
      </div>

      {/* Item List with Kitchen Notes */}
      <div className="space-y-2.5">
        {ticket.items.map((item, idx) => (
          <div key={idx} className="text-xs">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-sm font-bold text-[var(--accent)] tabular-nums">
                {item.qty}×
              </span>
              <span className="font-semibold text-[var(--text-primary)] leading-snug">
                {item.name}
              </span>
            </div>
            {item.note && (
              <p className="ml-7 mt-1 rounded-lg border border-[var(--warning)]/20 bg-[var(--warning-soft)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--warning)]">
                Catatan: {item.note}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] tabular-nums">
          <Clock className="h-3.5 w-3.5" />
          <span>{formatDateTime(ticket.createdAt)}</span>
        </span>
        <button
          type="button"
          onClick={() => advanceKitchenTicket(ticket.id, col.nextStatus)}
          className={`fnb-press rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${col.btnClass}`}
        >
          {col.actionLabel}
        </button>
      </div>
    </div>
  );

  return (
    <div className="kl-dash-in space-y-6">
      {/* Editorial Kitchen Banner with Live Completion Progress */}
      <section className="relative overflow-hidden rounded-3xl border border-[#1E344F] bg-[#0F1E32] p-6 sm:p-7 text-white shadow-[0_20px_44px_-26px_rgba(15,30,50,0.55)]">
        <img
          src={FNB_HERO_BACKDROP}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="kl-kenburns pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1626]/95 via-[#0F1E32]/85 to-[#0E2433]/65"
        />
        <div aria-hidden="true" className="kl-hero-rim pointer-events-none absolute inset-x-0 top-0 h-[1.5px]" />
        <div aria-hidden="true" className="kl-hero-beam" />
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 max-w-xl space-y-2.5">
            <p className="text-[11px] font-semibold tracking-wide text-teal-300">
              Kitchen Display &amp; Peta Meja · {activeBranch.name}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Layar Dapur (KDS) &amp; Peta Meja
            </h1>
            <p className="text-xs text-slate-300 tabular-nums">
              {activeCount} antrean aktif · {completedCount} selesai hari ini ·{' '}
              {state.tables.filter((t) => t.status !== 'kosong').length}/{state.tables.length} meja terisi
            </p>
            <div className="pt-1 flex items-center gap-3 max-w-sm">
              <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <div
                  className="kl-dash-bar-sheen relative h-full overflow-hidden rounded-full bg-teal-400 transition-all duration-700"
                  style={{
                    width: `${
                      branchTickets.length > 0
                        ? Math.max(8, Math.round((completedCount / branchTickets.length) * 100))
                        : 100
                    }%`,
                  }}
                />
              </div>
              <span className="font-mono text-[11px] font-semibold text-teal-200 tabular-nums">
                {branchTickets.length > 0
                  ? `${Math.round((completedCount / branchTickets.length) * 100)}% selesai`
                  : 'Semua siap'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex rounded-xl border border-white/15 bg-white/10 p-1 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => setViewMode('kds')}
                className={`fnb-press inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  viewMode === 'kds'
                    ? 'bg-white text-[#0F1E32] shadow-sm'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <ChefHat className="h-3.5 w-3.5" />
                <span>Layar Dapur ({activeCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('tables')}
                className={`fnb-press inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  viewMode === 'tables'
                    ? 'bg-white text-[#0F1E32] shadow-sm'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>
                  Peta Meja ({state.tables.filter((t) => t.status !== 'kosong').length}/
                  {state.tables.length})
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('pos')}
              className="fnb-press kl-btn-shine inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#0D5E58] whitespace-nowrap"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Order Baru</span>
            </button>
          </div>
        </div>
      </section>

      {/* MODE 1: KDS KANBAN BOARD */}
      {viewMode === 'kds' ? (
        <div key="kds-view" className="kl-dash-swap grid grid-cols-1 gap-5 lg:grid-cols-3">
          {columns.map((col) => {
            const list = branchTickets.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 p-4 space-y-3.5"
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className={`font-display text-base font-bold ${col.accentText}`}>
                    {col.title}
                  </h2>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${col.badgeBg}`}
                  >
                    {list.length} tiket
                  </span>
                </div>

                {list.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/60 px-4 py-12 text-center">
                    <CheckCircle2 className="h-6 w-6 text-[var(--text-muted)]/60" />
                    <p className="mt-2.5 text-xs font-medium text-[var(--text-secondary)]">
                      Tidak ada pesanan di tahap ini
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {list.map((ticket) => renderTicketCard(ticket, col))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* MODE 2: DINE-IN TABLE FLOOR BOARD */
        <div key="tables-view" className="kl-dash-swap space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[var(--bg-muted)] p-1 text-xs">
              {(['Semua', 'Indoor', 'Outdoor', 'Bar'] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZoneFilter(z)}
                  className={`fnb-press rounded-lg px-3.5 py-2 font-semibold transition-all ${
                    zoneFilter === z
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Area {z}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
                Tersedia: {state.tables.filter((t) => t.status === 'kosong').length}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                Terisi: {state.tables.filter((t) => t.status === 'terisi').length}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--warning)]">
                <span className="h-2 w-2 rounded-full bg-[var(--warning)]" />
                Menunggu Bayar: {state.tables.filter((t) => t.status === 'menunggu_bayar').length}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredTables.map((table) => {
              const statusMeta: Record<
                TableStatus,
                { label: string; border: string; badge: string }
              > = {
                kosong: {
                  label: 'Kosong · Siap Pakai',
                  border: 'border-[var(--border-subtle)]',
                  badge: 'bg-[var(--success-soft)] text-[var(--success)]',
                },
                terisi: {
                  label: 'Sedang Terisi',
                  border: 'border-[var(--accent)]/45 ring-1 ring-[var(--accent)]/10',
                  badge: 'bg-[var(--accent-soft)] text-[var(--accent)]',
                },
                menunggu_bayar: {
                  label: 'Menunggu Pembayaran',
                  border: 'border-[var(--warning)]/45 ring-1 ring-[var(--warning)]/10',
                  badge: 'bg-[var(--warning-soft)] text-[var(--warning)]',
                },
              };
              const meta = statusMeta[table.status];

              return (
                <div
                  key={table.id}
                  className={`fnb-card flex flex-col justify-between p-5 space-y-4 ${meta.border}`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-lg font-bold text-[var(--text-primary)]">
                        {table.number}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] tabular-nums">
                        <Users className="h-3.5 w-3.5" />
                        {table.capacity} kursi
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">Area {table.zone}</p>
                    <span
                      className={`mt-3 inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                    >
                      {meta.label}
                    </span>

                    {table.guestName && (
                      <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/55 p-3 text-xs">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {table.guestName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
                          Sejak {table.occupiedSince}
                          {table.activeInvoice ? ` · ${table.activeInvoice}` : ''}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                    {table.status === 'kosong' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => updateTableStatus(table.id, 'terisi', 'Tamu Dine-in')}
                          className="fnb-press flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                        >
                          Tandai Terisi
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('pos')}
                          className="fnb-press flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-2 font-semibold text-white hover:bg-[var(--accent-hover)]"
                        >
                          <Utensils className="h-3 w-3" />
                          <span>Order</span>
                        </button>
                      </>
                    ) : (
                      <>
                        {table.status === 'terisi' && (
                          <button
                            type="button"
                            onClick={() => updateTableStatus(table.id, 'menunggu_bayar')}
                            className="fnb-press flex-1 rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] px-2.5 py-2 font-semibold text-[var(--warning)] hover:opacity-90"
                          >
                            Minta Bill
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => updateTableStatus(table.id, 'kosong')}
                          className="fnb-press flex-1 rounded-xl bg-[var(--text-primary)] px-2.5 py-2 font-semibold text-[var(--bg-surface)] hover:opacity-90"
                        >
                          Kosongkan
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
