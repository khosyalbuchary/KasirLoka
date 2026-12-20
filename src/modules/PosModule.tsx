import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingBag,
  Trash2,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { computeAvailablePortions, useBusiness } from '../store/BusinessContext';
import { PaymentMethod, Product, SalesChannel, SaleTransaction } from '../types';
import { formatDateTime, formatIDR } from '../utils/format';
import { Modal } from '../components/Modal';
import { getMenuImage } from '../utils/menuMedia';

interface CartItem {
  product: Product;
  qty: number;
  note: string;
}

const CHANNELS: { value: SalesChannel; label: string; feeRate: number }[] = [
  { value: 'Offline', label: 'Offline / Dine-in', feeRate: 0 },
  { value: 'GrabFood', label: 'GrabFood (20%)', feeRate: 0.2 },
  { value: 'GoFood', label: 'GoFood (20%)', feeRate: 0.2 },
  { value: 'ShopeeFood', label: 'ShopeeFood (20%)', feeRate: 0.2 },
  { value: 'Event', label: 'Event / Booth', feeRate: 0 },
];

const PAYMENT_METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Transfer', 'EDC', 'Split'];

export function PosModule() {
  const { state, activeBranch, recordSale, getCustomerTier } = useBusiness();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [walkInName, setWalkInName] = useState('');
  const [channel, setChannel] = useState<SalesChannel>('Offline');
  const [tableLabel, setTableLabel] = useState<string>('Takeaway');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [manualDiscount, setManualDiscount] = useState<number>(0);
  const [isCredit, setIsCredit] = useState(false);
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [orderNote, setOrderNote] = useState('');
  const [receiptSale, setReceiptSale] = useState<SaleTransaction | null>(null);

  const menuProducts = useMemo(
    () => state.products.filter((p) => p.type === 'menu'),
    [state.products]
  );

  const categories = useMemo(() => {
    const set = new Set(menuProducts.map((p) => p.category));
    return ['Semua', ...Array.from(set)];
  }, [menuProducts]);

  const filteredProducts = useMemo(() => {
    return menuProducts.filter((p) => {
      const matchCat = selectedCategory === 'Semua' || p.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [menuProducts, selectedCategory, search]);

  const selectedCustomer = state.customers.find((c) => c.id === selectedCustomerId);
  const customerTierInfo = selectedCustomer ? getCustomerTier(selectedCustomer.totalSpent) : null;

  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.qty, 0);
  const totalHpp = cart.reduce((acc, item) => acc + item.product.hpp * item.qty, 0);
  const memberDiscount = customerTierInfo
    ? Math.round((subtotal * customerTierInfo.discountPercent) / 100)
    : 0;
  const totalDiscount = Math.min(subtotal, memberDiscount + manualDiscount);
  const grandTotal = Math.max(0, subtotal - totalDiscount);

  const channelCfg = CHANNELS.find((c) => c.value === channel)!;
  const qrisFee = paymentMethod === 'QRIS' ? Math.round(grandTotal * 0.007) : 0;
  const channelFee = Math.round(grandTotal * channelCfg.feeRate) + qrisFee;

  const addToCart = (product: Product) => {
    const avail = computeAvailablePortions(product, state.products);
    if (avail !== null && avail <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (avail !== null && existing.qty >= avail) return prev;
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { product, qty: 1, note: '' }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const avail = computeAvailablePortions(item.product, state.products);
          const next = item.qty + delta;
          if (avail !== null && next > avail) return item;
          return { ...item, qty: next };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const updateItemNote = (productId: string, note: string) => {
    setCart((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, note } : item))
    );
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const paidAmount = isCredit ? 0 : grandTotal;
    const activeShift = state.shifts.find(
      (s) => s.status === 'Aktif' && s.branchId === activeBranch.id
    );
    const created = recordSale({
      date: new Date().toISOString(),
      branchId: activeBranch.id,
      cashier: activeShift?.cashier || 'Ammar Faisal',
      shift: activeShift?.shiftName || 'Pagi',
      channel,
      tableLabel: channel === 'Offline' ? tableLabel : channel,
      paymentMethod,
      customerId: selectedCustomer?.id,
      customerName:
        selectedCustomer?.name || walkInName.trim() || `Pelanggan ${channel}`,
      items: cart.map((c) => ({
        productId: c.product.id,
        productName: c.product.name,
        qty: c.qty,
        unitPrice: c.product.price,
        unitHpp: c.product.hpp,
        note: c.note || undefined,
      })),
      subtotal,
      discount: totalDiscount,
      channelFee,
      total: grandTotal,
      totalHpp,
      paidAmount,
      status: isCredit ? 'Piutang' : 'Lunas',
      note: orderNote.trim() || undefined,
    });

    setReceiptSale(created);
    setCart([]);
    setManualDiscount(0);
    setCashReceived(0);
    setIsCredit(false);
    setOrderNote('');
    setWalkInName('');
  };

  const changeAmount =
    paymentMethod === 'Tunai' && !isCredit ? Math.max(0, cashReceived - grandTotal) : 0;

  return (
    <div className="kl-dash-in grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left: Menu Catalog */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-5">
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-[var(--accent)]">
              Kasir &amp; Pesanan · {activeBranch.name}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Aplikasi Kasir
            </h1>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Transaksi otomatis terhubung ke stok dapur, rekap penjualan, &amp; cashflow
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari menu atau SKU..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        {/* Category Segmented Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <div className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-muted)] p-1">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`fnb-press whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Menu Grid */}
        {filteredProducts.length === 0 ? (
          <div className="fnb-card px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-muted)] text-[var(--text-muted)]">
              <UtensilsCrossed className="h-6 w-6" />
            </div>
            <p className="mt-3.5 text-sm font-semibold text-[var(--text-primary)]">
              Menu tidak ditemukan
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Ubah kata kunci pencarian atau tambah produk jadi di menu Manajemen Stok.
            </p>
          </div>
        ) : (
          <div key={selectedCategory} className="kl-dash-swap grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product, idx) => {
              const inCart = cart.find((i) => i.product.id === product.id);
              const avail = computeAvailablePortions(product, state.products);
              const outOfStock = avail !== null && avail <= 0;
              const lowStock = avail !== null && avail > 0 && avail <= product.minThreshold;
              const marginPct =
                product.price > 0
                  ? Math.round(((product.price - product.hpp) / product.price) * 100)
                  : 0;
              const menuImg = getMenuImage(product.name, product.category);
              const staggerClass = `kl-stagger-${Math.min(6, (idx % 6) + 1)}`;

              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addToCart(product)}
                  className={`${staggerClass} fnb-card fnb-press group flex flex-col overflow-hidden text-left ${
                    outOfStock
                      ? 'cursor-not-allowed opacity-60 hover:transform-none'
                      : inCart
                      ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/30 shadow-[0_14px_30px_-18px_rgba(15,118,110,0.45)]'
                      : ''
                  }`}
                >
                  {/* Editorial Food Photography Frame */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                    <img
                      src={menuImg}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F1E32]/65 via-transparent to-transparent"
                    />
                    <span className="absolute bottom-2.5 left-3 font-mono text-[10px] font-medium text-white/90 tracking-wide drop-shadow-sm">
                      {product.sku} · {product.category}
                    </span>
                    {inCart && (
                      <span
                        key={inCart.qty}
                        className="kl-cart-pop absolute top-2.5 right-2.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#0F766E] px-2 font-mono text-[11px] font-bold text-white shadow-md tabular-nums"
                      >
                        {inCart.qty}×
                      </span>
                    )}
                    {outOfStock && (
                      <span className="absolute top-2.5 left-2.5 rounded-md bg-rose-700/90 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                        Habis
                      </span>
                    )}
                  </div>

                  {/* Clean Card Body */}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <h3 className="font-display text-[15px] font-semibold text-[var(--text-primary)] leading-snug group-hover:text-[var(--accent)] transition-colors line-clamp-2">
                      {product.name}
                    </h3>

                    <div className="mt-3 flex items-end justify-between border-t border-[var(--border-subtle)] pt-3">
                      <div>
                        <p className="font-mono text-base font-bold text-[var(--text-primary)] tabular-nums">
                          {formatIDR(product.price)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                          Margin {marginPct}%
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        {outOfStock ? (
                          <span className="text-[11px] font-semibold text-[var(--danger)]">
                            Stok kosong
                          </span>
                        ) : avail === null ? (
                          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                            Made to order
                          </span>
                        ) : (
                          <span
                            className={`text-[11px] font-semibold ${
                              lowStock ? 'text-[var(--warning)]' : 'text-[var(--success)]'
                            }`}
                          >
                            Siap {avail} {product.unit}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Order Cart & Checkout */}
      <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24">
        <div className="fnb-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-muted)]/45 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                <ShoppingBag className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Keranjang Pesanan
                </h2>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {cart.reduce((s, i) => s + i.qty, 0)} item dipilih
                </p>
              </div>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs font-semibold text-[var(--danger)] hover:underline"
              >
                Kosongkan
              </button>
            )}
          </div>

          <div className="p-5 space-y-4">
            {/* Channel & Customer */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Channel Penjualan
                </label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as SalesChannel)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {CHANNELS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Pelanggan / Member
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="">Tamu / Walk-in</option>
                  {state.customers.map((c) => {
                    const tier = getCustomerTier(c.totalSpent);
                    return (
                      <option key={c.id} value={c.id}>
                        {c.name} ({tier.tier}{' '}
                        {tier.discountPercent > 0 ? `-${tier.discountPercent}%` : ''})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {channel === 'Offline' && (
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Tipe Pesanan / Meja (Kirim ke Layar Dapur)
                </label>
                <select
                  value={tableLabel}
                  onChange={(e) => setTableLabel(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="Takeaway">Takeaway / Bawa Pulang</option>
                  {state.tables.map((t) => (
                    <option key={t.id} value={t.number}>
                      {t.number} ({t.zone} · {t.status === 'kosong' ? 'Kosong' : 'Terisi'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!selectedCustomerId && (
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder="Nama pelanggan opsional (cth: Meja 4 / Kak Budi)"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/55 py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
                />
              </div>
            )}

            {/* Cart Items List */}
            <div className="max-h-60 overflow-y-auto divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] py-1">
              {cart.length === 0 ? (
                <div className="py-9 text-center text-xs text-[var(--text-muted)]">
                  Klik menu di sebelah kiri untuk menambahkan ke pesanan.
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.product.id} className="py-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {item.product.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {formatIDR(item.product.price)} × {item.qty} ={' '}
                          <span className="font-mono font-semibold text-[var(--text-primary)]">
                            {formatIDR(item.product.price * item.qty)}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, -1)}
                          className="fnb-press flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                          aria-label="Kurangi jumlah"
                        >
                          {item.qty === 1 ? (
                            <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                          ) : (
                            <Minus className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <span className="w-6 text-center font-mono text-xs font-bold text-[var(--text-primary)] tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, 1)}
                          className="fnb-press flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                          aria-label="Tambah jumlah"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={item.note}
                      onChange={(e) => updateItemNote(item.product.id, e.target.value)}
                      placeholder="Catatan dapur (cth: tidak pedas, tanpa bawang)"
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/50 px-2.5 py-1.5 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
                    />
                  </div>
                ))
              )}
            </div>

            {/* Payment Method */}
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold text-[var(--text-secondary)]">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`fnb-press rounded-xl py-2 text-[11px] font-semibold transition-all whitespace-nowrap ${
                      paymentMethod === pm
                        ? 'bg-[var(--text-primary)] text-[var(--bg-surface)] shadow-sm'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            {/* Discount & Tempo Toggle */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Diskon Manual (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={manualDiscount || ''}
                  onChange={(e) => setManualDiscount(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div className="flex flex-col justify-end">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]">
                  <input
                    type="checkbox"
                    checked={isCredit}
                    onChange={(e) => setIsCredit(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[var(--border-strong)] accent-[var(--accent)]"
                  />
                  <span>Catat Piutang</span>
                </label>
              </div>
            </div>

            {/* Cash Calculator when Tunai */}
            {paymentMethod === 'Tunai' && !isCredit && grandTotal > 0 && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/55 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">Uang Diterima</span>
                  <span className="font-mono font-bold text-[var(--success)] tabular-nums">
                    Kembali: {formatIDR(changeAmount)}
                  </span>
                </div>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={cashReceived || ''}
                  onChange={(e) => setCashReceived(Math.max(0, Number(e.target.value) || 0))}
                  placeholder={String(grandTotal)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[grandTotal, 50000, 100000, 200000].map((amt, idx) => (
                    <button
                      key={`${amt}-${idx}`}
                      type="button"
                      onClick={() => setCashReceived(amt)}
                      className="fnb-press rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] tabular-nums"
                    >
                      {idx === 0 ? 'Uang Pas' : formatIDR(amt)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Totals Summary */}
            <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3.5 text-xs">
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Subtotal ({cart.reduce((s, i) => s + i.qty, 0)} item)</span>
                <span className="font-mono tabular-nums">{formatIDR(subtotal)}</span>
              </div>
              {memberDiscount > 0 && customerTierInfo && (
                <div className="flex justify-between text-[var(--success)]">
                  <span>
                    Diskon Member {customerTierInfo.tier} ({customerTierInfo.discountPercent}%)
                  </span>
                  <span className="font-mono tabular-nums">-{formatIDR(memberDiscount)}</span>
                </div>
              )}
              {manualDiscount > 0 && (
                <div className="flex justify-between text-[var(--success)]">
                  <span>Diskon Promo / Manual</span>
                  <span className="font-mono tabular-nums">-{formatIDR(manualDiscount)}</span>
                </div>
              )}
              {channelFee > 0 && (
                <div className="flex justify-between text-[var(--text-muted)]">
                  <span>Est. Potongan Fee {channel} / QRIS</span>
                  <span className="font-mono tabular-nums">{formatIDR(channelFee)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between pt-2 text-[var(--text-primary)]">
                <span className="text-sm font-semibold">Total Bayar</span>
                <span className="font-mono text-2xl font-bold tabular-nums">
                  {formatIDR(grandTotal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={handleCheckout}
              className="fnb-press kl-btn-shine w-full rounded-xl bg-[var(--accent)] px-4 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--bg-muted)] disabled:text-[var(--text-muted)] disabled:shadow-none disabled:hover:transform-none"
            >
              {isCredit
                ? 'Simpan sebagai Piutang'
                : `Proses Bayar & Kirim Dapur · ${formatIDR(grandTotal)}`}
            </button>
          </div>
        </div>
      </div>

      {/* Receipt Preview Modal */}
      <Modal
        open={Boolean(receiptSale)}
        onClose={() => setReceiptSale(null)}
        title="Transaksi Berhasil Disimpan"
        subtitle="Stok, rekap penjualan, cashflow, dan shift aktif telah diperbarui otomatis."
        maxWidthClass="max-w-md"
      >
        {receiptSale && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-[var(--success)]/25 bg-[var(--success-soft)] px-4 py-3 text-[var(--success)]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <div className="text-xs">
                <p className="font-semibold">
                  {receiptSale.invoiceNo} · {receiptSale.status}
                </p>
                <p className="opacity-90">
                  {formatDateTime(receiptSale.date)} · Kasir: {receiptSale.cashier}
                </p>
              </div>
            </div>

            {/* Thermal Receipt Simulation */}
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-muted)]/60 p-4 font-mono text-xs text-[var(--text-primary)] space-y-2.5">
              <div className="border-b border-dashed border-[var(--border-strong)] pb-2.5 text-center">
                <p className="font-display text-base font-bold text-[var(--text-primary)]">
                  {activeBranch.name}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">{activeBranch.address}</p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {receiptSale.invoiceNo} · {receiptSale.channel}
                </p>
              </div>
              <div className="space-y-2 border-b border-dashed border-[var(--border-strong)] pb-2.5">
                {receiptSale.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between gap-2 tabular-nums">
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {item.qty} × {formatIDR(item.unitPrice)}
                        {item.note ? ` (${item.note})` : ''}
                      </p>
                    </div>
                    <span className="font-semibold">
                      {formatIDR(item.qty * item.unitPrice)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="space-y-1 tabular-nums">
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Subtotal</span>
                  <span>{formatIDR(receiptSale.subtotal)}</span>
                </div>
                {receiptSale.discount > 0 && (
                  <div className="flex justify-between text-[var(--success)]">
                    <span>Diskon</span>
                    <span>-{formatIDR(receiptSale.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1.5 text-sm font-bold text-[var(--text-primary)]">
                  <span>TOTAL</span>
                  <span>{formatIDR(receiptSale.total)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                  <span>Metode ({receiptSale.paymentMethod})</span>
                  <span>{receiptSale.status}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="fnb-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak Struk</span>
              </button>
              <button
                type="button"
                onClick={() => setReceiptSale(null)}
                className="fnb-press rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Transaksi Baru
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
