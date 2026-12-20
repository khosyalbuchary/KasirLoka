import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  Eye,
  Flame,
  Layers,
  LogOut,
  Moon,
  Package,
  Search,
  ShoppingCart,
  Store,
  Sun,
  Trash2,
} from 'lucide-react';
import { useBusiness } from '../store/BusinessContext';
import { PosModule } from '../modules/PosModule';
import { KitchenModule } from '../modules/KitchenModule';
import { ShiftReportModule } from '../modules/FnbToolsModules';
import { Product, StaffRole, WasteLog } from '../types';

type StaffTabId = 'pos' | 'kitchen' | 'production' | 'shift';

const ROLE_LABELS: Record<StaffRole, string> = {
  kasir: 'Kasir & Operasional',
  dapur: 'Tim Dapur (KDS)',
  produksi: 'Tim Produksi & Stok',
};

const ROLE_TABS: Record<StaffRole, StaffTabId[]> = {
  kasir: ['pos', 'kitchen', 'production', 'shift'],
  dapur: ['kitchen', 'production'],
  produksi: ['production', 'kitchen'],
};

const DEFAULT_TAB_BY_ROLE: Record<StaffRole, StaffTabId> = {
  kasir: 'pos',
  dapur: 'kitchen',
  produksi: 'production',
};

const STAGE_LABELS: Record<string, string> = {
  raw: 'Bahan Baku',
  semi: 'Setengah Jadi',
  finished: 'Produk Jadi',
};

const WASTE_REASONS: WasteLog['reason'][] = [
  'Basi / Kedaluwarsa',
  'Salah Masak',
  'Tumpah / Rusak',
  'Sisa Tutup Toko',
];

function StaffProductionWasteView() {
  const { state, activeBranch, executeBatchProduction, recordWaste } = useBusiness();

  const [stageFilter, setStageFilter] = useState<'all' | 'raw' | 'semi' | 'finished'>('all');
  const [search, setSearch] = useState('');

  // Batch Production State
  const [selectedProdId, setSelectedProdId] = useState('');
  const [batchCount, setBatchCount] = useState('1');
  const [customYield, setCustomYield] = useState('');
  const [prodMessage, setProdMessage] = useState<string | null>(null);

  // Waste Logging State
  const [wasteProdId, setWasteProdId] = useState('');
  const [wasteQty, setWasteQty] = useState('1');
  const [wasteReason, setWasteReason] = useState<WasteLog['reason']>('Basi / Kedaluwarsa');
  const [wasteNote, setWasteNote] = useState('');
  const [wasteMessage, setWasteMessage] = useState<string | null>(null);

  const operationalProducts = useMemo(
    () =>
      state.products.filter(
        (p) =>
          p.branchId === activeBranch.id &&
          (p.type === 'raw' || p.type === 'semi' || p.type === 'finished')
      ),
    [state.products, activeBranch.id]
  );

  const producibleProducts = useMemo(
    () =>
      operationalProducts.filter(
        (p) => (p.type === 'semi' || p.type === 'finished') && p.recipe && p.recipe.length > 0
      ),
    [operationalProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return operationalProducts.filter((p) => {
      if (stageFilter !== 'all' && p.type !== stageFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [operationalProducts, stageFilter, search]);

  const lowStockCount = useMemo(
    () =>
      operationalProducts.filter(
        (p) => p.stock !== null && p.stock <= p.minThreshold
      ).length,
    [operationalProducts]
  );

  const recentWaste = useMemo(
    () =>
      state.wasteLogs
        .filter((w) => w.branchId === activeBranch.id)
        .slice(0, 8),
    [state.wasteLogs, activeBranch.id]
  );

  const selectedProduct: Product | undefined = producibleProducts.find(
    (p) => p.id === selectedProdId
  );

  const handleRunProduction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const batches = Math.max(0.1, Number(batchCount) || 1);
    const yieldNum = customYield.trim() ? Math.max(1, Number(customYield) || 0) : undefined;
    executeBatchProduction(selectedProduct.id, batches, yieldNum);
    const totalOut = yieldNum ?? Math.round((selectedProduct.batchYield || 1) * batches);
    setProdMessage(
      `Produksi ${selectedProduct.name} (+${totalOut} ${selectedProduct.unit}) berhasil dicatat & stok bahan otomatis terpotong.`
    );
    setBatchCount('1');
    setCustomYield('');
    setTimeout(() => setProdMessage(null), 5000);
  };

  const handleLogWaste = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wasteProdId) return;
    const qtyNum = Math.max(0.1, Number(wasteQty) || 0);
    const target = operationalProducts.find((p) => p.id === wasteProdId);
    if (!target || qtyNum <= 0) return;
    recordWaste({
      productId: target.id,
      qty: qtyNum,
      reason: wasteReason,
      note: wasteNote.trim() || undefined,
    });
    setWasteMessage(`Waste ${target.name} (${qtyNum} ${target.unit}) berhasil dicatat.`);
    setWasteQty('1');
    setWasteNote('');
    setTimeout(() => setWasteMessage(null), 5000);
  };

  return (
    <div className="kl-dash-in space-y-6">
      {/* Operational Summary Strip (Zero Financial Values) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="fnb-card p-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Total Item Operasional
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums">
              {operationalProducts.length}
            </p>
            <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              Bahan baku, adonan & produk jadi
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Package className="h-5 w-5" />
          </div>
        </div>

        <div className="fnb-card p-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Stok Menipis / Habis
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-[var(--warning)] tabular-nums">
              {lowStockCount}
            </p>
            <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              Segera lapor owner untuk restok
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--warning-soft)] text-[var(--warning)]">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>

        <div className="fnb-card p-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Resep Siap Produksi
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-[var(--success)] tabular-nums">
              {producibleProducts.length}
            </p>
            <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              Otomatis potong bahan saat produksi
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--success-soft)] text-[var(--success)]">
            <Flame className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Action Forms: Batch Production & Waste Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Batch Production Card */}
        <form onSubmit={handleRunProduction} className="fnb-card p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Catat Produksi Batch
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Masak adonan setengah jadi atau bungkus produk jadi (stok bahan terpotong otomatis).
              </p>
            </div>
          </div>

          {prodMessage && (
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--success)]/25 bg-[var(--success-soft)] px-4 py-3 text-xs font-medium text-[var(--success)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{prodMessage}</span>
            </div>
          )}

          {producibleProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-muted)]/60 p-5 text-xs text-[var(--text-secondary)] leading-relaxed">
              Belum ada produk Setengah Jadi atau Produk Jadi yang memiliki resep. Minta pemilik
              outlet menambahkan resep terlebih dahulu.
            </div>
          ) : (
            <>
              <div className="space-y-4 text-xs">
                <div>
                  <label className="mb-1.5 block font-semibold text-[var(--text-primary)]">
                    Pilih Item yang Diproduksi
                  </label>
                  <select
                    required
                    value={selectedProdId}
                    onChange={(e) => setSelectedProdId(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="">-- Pilih adonan / produk jadi --</option>
                    {producibleProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{STAGE_LABELS[p.type]}] {p.name} (Stok: {p.stock ?? 0} {p.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="mb-1.5 block font-semibold text-[var(--text-primary)]">
                      Jumlah Batch
                    </label>
                    <input
                      type="number"
                      min={0.5}
                      step={0.5}
                      required
                      value={batchCount}
                      onChange={(e) => setBatchCount(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono text-sm text-[var(--text-primary)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block font-semibold text-[var(--text-primary)]">
                      Hasil Jadi Aktual (Opsional)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={customYield}
                      onChange={(e) => setCustomYield(e.target.value)}
                      placeholder={
                        selectedProduct
                          ? `Default: ${Math.round(
                              (selectedProduct.batchYield || 1) * (Number(batchCount) || 1)
                            )} ${selectedProduct.unit}`
                          : 'Sesuai standar'
                      }
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>

                {selectedProduct && selectedProduct.recipe && selectedProduct.recipe.length > 0 && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/70 p-4 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                      Bahan yang akan terpotong otomatis
                    </p>
                    <ul className="space-y-1.5">
                      {selectedProduct.recipe.map((ing) => {
                        const src = state.products.find((p) => p.id === ing.productId);
                        const need = +(ing.qty * (Number(batchCount) || 1)).toFixed(2);
                        const short = src && src.stock !== null && src.stock < need;
                        return (
                          <li
                            key={ing.productId}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="text-[var(--text-primary)]">
                              {src?.name || 'Bahan'}
                            </span>
                            <span
                              className={`font-mono font-semibold tabular-nums ${
                                short ? 'text-[var(--danger)]' : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              -{need} {src?.unit || ''} · Sisa: {src?.stock ?? 0}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={!selectedProduct}
                className="fnb-press flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-45 disabled:hover:transform-none"
              >
                <Layers className="h-4 w-4" />
                <span>Simpan Hasil Produksi</span>
              </button>
            </>
          )}
        </form>

        {/* Food Waste Form Card */}
        <form onSubmit={handleLogWaste} className="fnb-card p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--danger-soft)] text-[var(--danger)]">
              <Trash2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Catat Bahan Rusak / Waste
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Laporkan bahan basi, tumpah, atau salah masak agar stok gudang tetap akurat.
              </p>
            </div>
          </div>

          {wasteMessage && (
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--success)]/25 bg-[var(--success-soft)] px-4 py-3 text-xs font-medium text-[var(--success)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{wasteMessage}</span>
            </div>
          )}

          <div className="space-y-4 text-xs">
            <div>
              <label className="mb-1.5 block font-semibold text-[var(--text-primary)]">
                Pilih Bahan / Produk
              </label>
              <select
                required
                value={wasteProdId}
                onChange={(e) => setWasteProdId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="">-- Pilih item --</option>
                {operationalProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stok: {p.stock ?? 0} {p.unit})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="mb-1.5 block font-semibold text-[var(--text-primary)]">
                  Jumlah Terbuang
                </label>
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  required
                  value={wasteQty}
                  onChange={(e) => setWasteQty(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono text-sm text-[var(--text-primary)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-semibold text-[var(--text-primary)]">
                  Alasan
                </label>
                <select
                  value={wasteReason}
                  onChange={(e) => setWasteReason(e.target.value as WasteLog['reason'])}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {WASTE_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-semibold text-[var(--text-primary)]">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={wasteNote}
                onChange={(e) => setWasteNote(e.target.value)}
                placeholder="cth: Kukusan terlalu lama, kulit sobek"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!wasteProdId}
            className="fnb-press flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--text-primary)] px-4 py-3 text-sm font-semibold text-[var(--bg-surface)] hover:opacity-90 disabled:opacity-45 disabled:hover:transform-none"
          >
            <AlertTriangle className="h-4 w-4" />
            <span>Catat Waste & Potong Stok</span>
          </button>
        </form>
      </div>

      {/* Live Stock Checklist (Operational Only — No HPP / Rupiah Values) */}
      <div className="fnb-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] p-5 sm:p-6">
          <div>
            <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Cek Stok Gudang & Dapur
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Pantau sisa stok bahan baku, adonan, dan produk jadi secara real-time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[var(--bg-muted)] p-1">
            {(['all', 'raw', 'semi', 'finished'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStageFilter(tab)}
                className={`fnb-press rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  stageFilter === tab
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab === 'all' ? 'Semua' : STAGE_LABELS[tab]}
              </button>
            ))}
          </div>
        </div>

        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 px-5 py-3.5">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama bahan atau kategori..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-10 pr-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 text-[var(--text-secondary)]">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Item</th>
                <th className="px-4 py-3.5 font-semibold">Tahap</th>
                <th className="px-4 py-3.5 font-semibold text-right">Sisa Stok</th>
                <th className="px-4 py-3.5 font-semibold text-right">Batas Min</th>
                <th className="px-6 py-3.5 font-semibold text-right">Kondisi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-[var(--text-muted)]">
                    Belum ada data stok pada kategori ini.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const qty = p.stock ?? 0;
                  const status =
                    qty <= 0 ? 'Habis' : qty <= p.minThreshold ? 'Menipis' : 'Aman';
                  return (
                    <tr
                      key={p.id}
                      className="transition-colors hover:bg-[var(--bg-muted)]/45"
                    >
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-[var(--text-primary)]">{p.name}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">{p.category}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                        {STAGE_LABELS[p.type] || p.type}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-[var(--text-primary)] tabular-nums">
                        {qty} {p.unit}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-[var(--text-muted)] tabular-nums">
                        {p.minThreshold} {p.unit}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            status === 'Habis'
                              ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                              : status === 'Menipis'
                              ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                              : 'bg-[var(--success-soft)] text-[var(--success)]'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Operational Waste Log (No Cost Column) */}
      {recentWaste.length > 0 && (
        <div className="fnb-card p-6 space-y-3">
          <h4 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Catatan Waste Terbaru
          </h4>
          <div className="divide-y divide-[var(--border-subtle)] text-xs">
            {recentWaste.map((w) => (
              <div key={w.id} className="flex items-center justify-between py-3 gap-3">
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    {w.productName}{' '}
                    <span className="font-mono text-[var(--danger)] tabular-nums">
                      -{w.qty} {w.unit}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {w.reason}
                    {w.note ? ` · ${w.note}` : ''}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0 tabular-nums">
                  {w.date}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function StaffShell() {
  const {
    user,
    activeBranch,
    activeStaffProfile,
    staffPreviewMode,
    staffPreviewRole,
    setStaffPreview,
    signOut,
    state,
  } = useBusiness();

  const effectiveRole: StaffRole = staffPreviewMode
    ? staffPreviewRole
    : activeStaffProfile?.role || 'kasir';

  const allowedTabs = ROLE_TABS[effectiveRole];
  const [activeTab, setActiveTab] = useState<StaffTabId>(DEFAULT_TAB_BY_ROLE[effectiveRole]);

  // Persistent Dark Mode Toggle
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      localStorage.getItem('kasirloka-theme') === 'dark' ||
      document.documentElement.classList.contains('dark')
    );
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('kasirloka-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('kasirloka-theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    if (!allowedTabs.includes(activeTab)) {
      setActiveTab(DEFAULT_TAB_BY_ROLE[effectiveRole]);
    }
  }, [effectiveRole, allowedTabs, activeTab]);

  const activeKitchenCount = useMemo(
    () =>
      state.kitchenTickets.filter(
        (t) => t.branchId === activeBranch.id && t.status !== 'selesai'
      ).length,
    [state.kitchenTickets, activeBranch.id]
  );

  const tabMeta: Record<
    StaffTabId,
    { label: string; icon: React.ComponentType<{ className?: string }> }
  > = {
    pos: { label: 'Kasir POS', icon: ShoppingCart },
    kitchen: { label: 'Layar Dapur & Meja', icon: ChefHat },
    production: { label: 'Produksi & Stok', icon: Package },
    shift: { label: 'Shift Kasir', icon: Clock },
  };

  const displayName = staffPreviewMode
    ? `Preview (${ROLE_LABELS[effectiveRole]})`
    : activeStaffProfile?.staffName || user?.displayName || 'Karyawan';

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col transition-colors duration-200">
      {/* Owner Preview Banner */}
      {staffPreviewMode && (
        <div className="no-print border-b border-amber-500/30 bg-amber-500/95 text-stone-950 px-4 py-2.5">
          <div className="mx-auto max-w-[1380px] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 font-semibold">
              <Eye className="h-4 w-4 shrink-0" />
              <span>
                Mode Preview Karyawan — Ini tampilan staf Anda (tanpa akses keuangan, laba rugi,
                atau HPP).
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium">Coba peran:</span>
              {(['kasir', 'dapur', 'produksi'] as StaffRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setStaffPreview(true, role)}
                  className={`fnb-press rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition-colors ${
                    staffPreviewRole === role
                      ? 'bg-stone-950 text-white'
                      : 'bg-amber-400/70 text-stone-950 hover:bg-amber-400'
                  }`}
                >
                  {role}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setStaffPreview(false)}
                className="fnb-press ml-1 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-stone-900 shadow-sm hover:bg-stone-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali ke Mode Owner</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Glassmorphism Top Bar */}
      <header className="no-print fnb-glass sticky top-0 z-30">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Brand & Outlet Identity */}
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white font-display font-bold text-base shadow-sm">
                KL
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] truncate">
                    {activeBranch.name || activeStaffProfile?.outletName || 'Outlet Operasional'}
                  </span>
                  <span className="hidden sm:inline-flex items-center rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    Operasional
                  </span>
                </div>
                <p className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] truncate">
                  <Store className="h-3 w-3 text-[var(--accent)] shrink-0" />
                  <span>{displayName}</span>
                  <span>·</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {ROLE_LABELS[effectiveRole]}
                  </span>
                </p>
              </div>
            </div>

            {/* Right Controls: Theme Toggle & Sign Out */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label="Ganti tema gelap atau terang"
                title={isDark ? 'Mode Terang' : 'Mode Gelap'}
                className="fnb-press inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {!staffPreviewMode && (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="fnb-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--danger)]/40 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              )}
            </div>
          </div>

          {/* Dock-style Operational Tab Switcher */}
          <nav className="flex items-center gap-2 overflow-x-auto pb-3 pt-1">
            {allowedTabs.map((tabId) => {
              const meta = tabMeta[tabId];
              const Icon = meta.icon;
              const active = activeTab === tabId;
              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setActiveTab(tabId)}
                  className={`fnb-press inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? 'bg-[var(--accent)] text-white shadow-sm'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{meta.label}</span>
                  {tabId === 'kitchen' && activeKitchenCount > 0 && (
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-bold tabular-nums ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-[var(--warning-soft)] text-[var(--warning)]'
                      }`}
                    >
                      {activeKitchenCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Operational Viewport */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-[1380px]">
          {activeTab === 'pos' && <PosModule />}
          {activeTab === 'kitchen' && (
            <KitchenModule
              onNavigate={(mod) => {
                if (mod === 'pos' && allowedTabs.includes('pos')) setActiveTab('pos');
              }}
            />
          )}
          {activeTab === 'production' && <StaffProductionWasteView />}
          {activeTab === 'shift' && <ShiftReportModule />}
        </div>
      </main>
    </div>
  );
}
