import { Office } from '../Office';
import { useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  Landmark,
  LogOut,
  MessageCircle,
  Package,
  Palette,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { buildWhatsAppUrl } from '../data/catalog';
import { NativeDialog } from '../components/NativeDialog';
import { BrandBadge } from '../components/BrandLogo';
import { AssistanceAdminPanel } from '../components/AssistanceAdminPanel';
import type { AssistanceBootstrap } from '../data/assistanceCatalog';
import type {
  CustomOrderRecord,
  CustomOrderStatus,
  LeadRecord,
  LeadStatus,
  OrderRecord,
  OrderStatus,
  PartnerCategory,
  PartnerLink,
  ProductAdmin,
  ProductCategory,
  SiteSettings,
} from '../data/types';

interface AdminPageProps {
  settings: SiteSettings;
  assistanceData?: AssistanceBootstrap | null;
  onBackHome: () => void;
}

const EMPTY_PROD: Omit<ProductAdmin, 'id' | 'netProfit'> = {
  title: '',
  titleHi: '',
  category: 'women',
  mrp: 999,
  sellingPrice: 549,
  sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  images: ['/images/products/cotton-suit.jpg'],
  rating: 4.5,
  reviewCount: 25,
  inStock: true,
  isActive: true,
  badge: 'Trending',
  description: '',
  sortOrder: 10,
  supplierSource: 'Meesho',
  supplierCode: '',
  baseCost: 300,
  shippingCost: 65,
};

export function AdminPage({ settings, assistanceData, onBackHome }: AdminPageProps) {
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showOpenBrowserHint, setShowOpenBrowserHint] = useState(false);

  const [tab, setTab] = useState<'products' | 'custom' | 'orders' | 'finance' | 'assistance'>('assistance');
  const [products, setProducts] = useState<ProductAdmin[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [customOrders, setCustomOrders] = useState<CustomOrderRecord[]>([]);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [links, setLinks] = useState<PartnerLink[]>([]);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // Product modal
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [prodForm, setProdForm] = useState(EMPTY_PROD);
  const [sizesText, setSizesText] = useState('S, M, L, XL, XXL');
  const [imgText, setImgText] = useState('/images/products/cotton-suit.jpg');

  // Link modal + filter state
  const [linkEdit, setLinkEdit] = useState<PartnerLink | null>(null);
  const [linkSearch, setLinkSearch] = useState('');
  const [linkCatFilter, setLinkCatFilter] = useState<'all' | PartnerCategory>('all');

  const flash = (ok: boolean, msg: string) => {
    setToast({ ok, msg });
    window.setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const u = new URL(window.location.href);
    if (u.hostname === '127.0.0.1') {
      u.hostname = 'localhost';
      window.location.replace(u.toString());
      return;
    }
    if (window.self !== window.top) setShowOpenBrowserHint(true);
  }, []);

  const authedFetch = async (url: string, options: RequestInit = {}) => {
    const userNow = auth.currentUser;
    if (!userNow) throw new Error('Not signed in');
    const doReq = async (forceRefresh: boolean) => {
      const token = await userNow.getIdToken(forceRefresh);
      return fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });
    };
    let res = await doReq(false);
    if (res.status === 401) {
      res = await doReq(true);
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  };

  const loadAllAdminData = async () => {
    const [p, o, c, l, k] = await Promise.all([
      authedFetch('/api/admin/products'),
      authedFetch('/api/admin/orders'),
      authedFetch('/api/admin/custom-orders'),
      authedFetch('/api/admin/leads'),
      authedFetch('/api/admin/links'),
    ]);
    setProducts(p.products || []);
    setOrders(o.orders || []);
    setCustomOrders(c.orders || []);
    setLeads(l.leads || []);
    setLinks(k.links || []);
  };

  useEffect(() => {
    let active = true;
    let gen = 0;
    const unsub = onAuthStateChanged(auth, async (u) => {
      const myGen = ++gen;
      if (!active) return;
      setUser(u);
      setIsAdmin(false);
      setAuthError('');
      if (!u) {
        setAuthLoading(false);
        return;
      }
      try {
        const token = await u.getIdToken();
        if (!active || myGen !== gen) return;
        const res = await fetch('/api/admin/verify', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!active || myGen !== gen) return;
        if (!res.ok) {
          setAuthError(data.error || 'Unauthorized Google account.');
          setAuthLoading(false);
          return;
        }
        setIsAdmin(true);
        setAuthLoading(false);
        await loadAllAdminData();
      } catch {
        if (!active || myGen !== gen) return;
        setAuthError('Could not verify owner session.');
        setAuthLoading(false);
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code.includes('popup') || code.includes('unauthorized')) {
        setShowOpenBrowserHint(true);
        setAuthError('Popup blocked. Click "Open in Browser to Sign In" below.');
      } else {
        setAuthError('Sign-in failed. Please try again.');
      }
    }
  };

  const openAddProd = () => {
    setEditingProdId(null);
    setProdForm(EMPTY_PROD);
    setSizesText('S, M, L, XL, XXL');
    setImgText('/images/products/cotton-suit.jpg');
    setProdModalOpen(true);
  };

  const openEditProd = (p: ProductAdmin) => {
    setEditingProdId(p.id);
    const { id: _id, netProfit: _np, ...rest } = p;
    setProdForm(rest);
    setSizesText(p.sizes.join(', '));
    setImgText(p.images.join('\n'));
    setProdModalOpen(true);
  };

  const saveProduct = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...prodForm,
        sizes: sizesText.split(',').map((s) => s.trim()).filter(Boolean),
        images: imgText.split('\n').map((s) => s.trim()).filter(Boolean),
      };
      if (editingProdId) {
        await authedFetch(`/api/admin/products/${editingProdId}`, { method: 'PUT', body: JSON.stringify(payload) });
        flash(true, 'Product updated!');
      } else {
        await authedFetch('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        flash(true, 'New product added!');
      }
      setProdModalOpen(false);
      await loadAllAdminData();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Save failed');
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      await authedFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      flash(true, 'Product deleted.');
      await loadAllAdminData();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    try {
      await authedFetch(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      flash(true, `Order marked ${status.replace(/_/g, ' ')}`);
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Update failed');
    }
  };

  const copyAddress = async (o: OrderRecord) => {
    const txt = `${o.customerName}\nPhone: ${o.customerPhone}\n${o.addressLine}\n${o.city}, ${o.state} - ${o.pincode}\n(Order #${o.orderCode} • ${o.productTitle} | Size: ${o.size} | Qty: ${o.quantity})`;
    try {
      await navigator.clipboard.writeText(txt);
      flash(true, `Copied address for #${o.orderCode} — paste into Meesho/Qikink!`);
    } catch {
      flash(false, 'Clipboard blocked. Select address manually.');
    }
  };

  const updateCustomOrder = async (id: string, patch: { status?: CustomOrderStatus; paymentVerified?: boolean }) => {
    try {
      await authedFetch(`/api/admin/custom-orders/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      setCustomOrders((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
      flash(true, 'Custom print order updated.');
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Update failed');
    }
  };

  const updateLead = async (id: string, patch: { status?: LeadStatus; commissionEarned?: number }) => {
    try {
      await authedFetch(`/api/admin/leads/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
      flash(true, 'Lead updated.');
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Update failed');
    }
  };

  const saveLinkEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!linkEdit) return;
    try {
      await authedFetch(`/api/admin/links/${linkEdit.id}`, { method: 'PUT', body: JSON.stringify(linkEdit) });
      flash(true, `Updated link for ${linkEdit.titleEn}`);
      setLinkEdit(null);
      await loadAllAdminData();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Link save failed');
    }
  };

  // KPI calculations
  const nonRtoOrders = orders.filter((o) => o.status !== 'returned_rto');
  const totalRevenue = nonRtoOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  const totalNetProfit = nonRtoOrders.reduce((sum, o) => sum + (Number(o.netProfit) || 0), 0);
  const totalCommission = leads.reduce((sum, l) => sum + (Number(l.commissionEarned) || 0), 0);
  const previewNetProfit = (Number(prodForm.sellingPrice) || 0) - (Number(prodForm.baseCost) || 0) - (Number(prodForm.shippingCost) || 0);

  return (
    <div className="min-h-dvh bg-[#f4f7fb]">
      <div className="tricolor-bar w-full" aria-hidden="true" />
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <BrandBadge className="h-9 w-9 shrink-0" />
            <button type="button" onClick={onBackHome} className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-bold text-slate-700 cursor-pointer">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Store</span>
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-black text-trust-950 sm:text-lg">{settings.brandName} — Owner Dashboard</h1>
              <p className="hidden truncate text-xs text-seva-700 font-semibold sm:block">Secret Admin Panel • {settings.ownerName}</p>
            </div>
          </div>
          {user && (
            <button type="button" onClick={() => signOut(auth)} className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 cursor-pointer">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        {authLoading ? (
          <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center shadow-sm">Checking owner access...</div>
        ) : !user || !isAdmin ? (
          <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-md">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-trust-100 text-trust-900">
              {user && !isAdmin ? <ShieldAlert className="h-8 w-8 text-red-600" /> : <Landmark className="h-8 w-8" />}
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-trust-950">Protected Owner Login</h2>
            <p className="mt-2 text-sm text-slate-600">Sign in with Md Shadab Ansari’s verified Google account to manage products, supplier margins, custom print designs, anti-RTO orders & affiliate links.</p>
            {authError && (
              <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-left text-xs font-semibold text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {authError}
              </div>
            )}
            <div className="mt-6 space-y-2.5">
              {!user ? (
                <button type="button" onClick={handleSignIn} className="min-h-[50px] w-full rounded-xl bg-trust-700 px-5 text-sm font-extrabold text-white hover:bg-trust-800 cursor-pointer">
                  Sign in with Google
                </button>
              ) : (
                <button type="button" onClick={() => signOut(auth)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold cursor-pointer">
                  Switch Google Account
                </button>
              )}
              {showOpenBrowserHint && (
                <a href={window.location.href} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-trust-700 bg-trust-50 text-xs font-bold text-trust-900">
                  <ExternalLink className="h-4 w-4" /> Open in Browser to Sign In
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {toast && (
              <div role="status" className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold ${toast.ok ? 'border-emerald-200 bg-seva-50 text-seva-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
                {toast.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                <span>{toast.msg}</span>
              </div>
            )}

            <Office request={authedFetch} />
            {/* Revenue & Profit Summary Cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold text-slate-500">Order Revenue (excl. RTO)</p>
                <p className="mt-1 text-2xl font-black text-trust-950">₹{totalRevenue.toLocaleString('en-IN')}</p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-seva-50 p-4">
                <p className="text-xs font-semibold text-seva-700">Net Dropship Profit</p>
                <p className="mt-1 text-2xl font-black text-seva-700">₹{totalNetProfit.toLocaleString('en-IN')}</p>
              </div>
              <div className="rounded-2xl border border-blue-200 bg-trust-50 p-4">
                <p className="text-xs font-semibold text-trust-800">Custom Print Queue</p>
                <p className="mt-1 text-2xl font-black text-trust-950">{customOrders.length}</p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs font-semibold text-amber-800">Finance/CSC Commission</p>
                <p className="mt-1 text-2xl font-black text-amber-900">₹{totalCommission.toLocaleString('en-IN')}</p>
              </div>
            </div>

            {/* 4 Admin Tabs */}
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div role="tablist" className="flex overflow-x-auto border-b border-slate-200 bg-trust-50/60 px-3">
                {[
                  { id: 'assistance' as const, label: 'Jan Sahayata (Public Assistance)', icon: Users },
                  { id: 'orders' as const, label: `Orders & Anti-RTO (${orders.length})`, icon: Truck },
                  { id: 'products' as const, label: `Dropship Products (${products.length})`, icon: Package },
                  { id: 'custom' as const, label: `Custom Print Desk (${customOrders.length})`, icon: Palette },
                  { id: 'finance' as const, label: `Finance & CSC (${leads.length})`, icon: Landmark },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={tab === item.id}
                      onClick={() => setTab(item.id)}
                      className="seva-tab flex min-h-[54px] shrink-0 items-center gap-2 whitespace-nowrap px-4 text-xs font-bold text-slate-600 sm:text-sm cursor-pointer"
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: Order & Anti-RTO Tracker */}
              <div hidden={tab !== 'orders'} className="p-4 sm:p-6">
                {orders.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">No fashion orders yet. Customer orders from Buy Now (COD / UPI) appear here.</p>
                ) : (
                  <div className="admin-table-wrap rounded-2xl border border-slate-200">
                    <table className="admin-table text-left text-xs sm:text-sm">
                      <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-600">
                        <tr>
                          <th className="px-4 py-3 border-b">Order / Customer</th>
                          <th className="px-4 py-3 border-b">Item & Qty</th>
                          <th className="px-4 py-3 border-b">Total / Profit</th>
                          <th className="px-4 py-3 border-b">Status Pipeline</th>
                          <th className="px-4 py-3 border-b text-right">1-Click Fulfillment</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {orders.map((o) => {
                          const waUpdate = buildWhatsAppUrl(
                            o.customerPhone,
                            `Hi ${o.customerName}! Update for your ${settings.brandName} order #${o.orderCode} (${o.productTitle}): Status is now "${o.status.replace(/_/g, ' ').toUpperCase()}". For help, reply here or call ${settings.phone}.`
                          );
                          return (
                            <tr key={o.id}>
                              <th className="px-4 py-3 font-semibold">
                                <span className="font-mono font-extrabold text-trust-900">#{o.orderCode}</span>
                                <span className="block">{o.customerName}</span>
                                <span className="block text-xs font-normal text-slate-500">+91 {o.customerPhone} • {o.city}, {o.pincode}</span>
                              </th>
                              <td data-label="Item" className="px-4 py-3">
                                <span className="font-semibold">{o.productTitle}</span>
                                <span className="block text-xs text-slate-500">Size: {o.size} | Qty: {o.quantity} | {o.paymentMethod.toUpperCase()}</span>
                              </td>
                              <td data-label="Total / Profit" className="px-4 py-3 whitespace-nowrap">
                                <span className="font-extrabold text-slate-900">₹{o.totalAmount}</span>
                                <span className={`block text-xs font-bold ${o.netProfit >= 0 ? 'text-seva-700' : 'text-red-600'}`}>
                                  Net: ₹{o.netProfit}
                                </span>
                              </td>
                              <td data-label="Status" className="px-4 py-3">
                                <select
                                  value={o.status}
                                  onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-bold"
                                >
                                  <option value="pending_confirmation">Pending Confirmation</option>
                                  <option value="ordered_from_supplier">Ordered from Supplier</option>
                                  <option value="shipped">Shipped</option>
                                  <option value="delivered">Delivered</option>
                                  <option value="returned_rto">Returned (RTO)</option>
                                </select>
                              </td>
                              <td data-label="Actions" className="px-4 py-3 text-right">
                                <div className="inline-flex gap-1.5">
                                  <button type="button" onClick={() => copyAddress(o)} className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-trust-700 bg-trust-50 px-2.5 text-[11px] font-bold text-trust-900 cursor-pointer">
                                    <ClipboardCopy className="h-3.5 w-3.5" /> Copy Addr
                                  </button>
                                  <a href={waUpdate} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-seva-600 px-2.5 text-[11px] font-bold text-white">
                                    <MessageCircle className="h-3.5 w-3.5" /> WA Update
                                  </a>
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

              {/* TAB 2: Dropshipping Product Manager (with Private Cost & Profit!) */}
              <div hidden={tab !== 'products'} className="p-4 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-600">Private supplier sources, base cost & shipping cost are stored in an admin-only collection and hidden from customers.</p>
                  <button type="button" onClick={openAddProd} className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-trust-700 px-4 text-xs font-bold text-white cursor-pointer">
                    <Plus className="h-4 w-4" /> Add Product
                  </button>
                </div>
                <div className="admin-table-wrap rounded-2xl border border-slate-200">
                  <table className="admin-table text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-600">
                      <tr>
                        <th className="px-4 py-3 border-b">Product</th>
                        <th className="px-4 py-3 border-b">Public Price</th>
                        <th className="px-4 py-3 border-b">Private Supplier / Cost</th>
                        <th className="px-4 py-3 border-b">Net Profit/Sale</th>
                        <th className="px-4 py-3 border-b text-right">Edit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {products.map((p) => (
                        <tr key={p.id}>
                          <th className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <img src={p.images[0]} alt="" className="h-11 w-11 rounded-lg object-cover border" />
                              <div>
                                <span className="block font-bold text-slate-900">{p.title}</span>
                                <span className="text-[11px] text-slate-500">{p.category} • {p.inStock ? 'In Stock' : 'Out'}</span>
                              </div>
                            </div>
                          </th>
                          <td data-label="Price" className="px-4 py-3 whitespace-nowrap">
                            <span className="font-extrabold">₹{p.sellingPrice}</span>
                            <span className="ml-1 text-xs text-slate-400 line-through">₹{p.mrp}</span>
                          </td>
                          <td data-label="Supplier" className="px-4 py-3">
                            <span className="inline-block rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">{p.supplierSource}</span>
                            <span className="block text-[11px] text-slate-600">Code: {p.supplierCode || '-'} • Base ₹{p.baseCost} + Ship ₹{p.shippingCost}</span>
                          </td>
                          <td data-label="Profit" className="px-4 py-3 whitespace-nowrap">
                            <span className={`rounded-lg px-2 py-1 font-extrabold ${p.netProfit >= 0 ? 'bg-seva-100 text-seva-700' : 'bg-red-100 text-red-700'}`}>
                              ₹{p.netProfit}
                            </span>
                          </td>
                          <td data-label="Actions" className="px-4 py-3 text-right">
                            <div className="inline-flex gap-1.5">
                              <button type="button" onClick={() => openEditProd(p)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white cursor-pointer" aria-label={`Edit ${p.title}`}>
                                <Pencil className="h-4 w-4 text-trust-700" />
                              </button>
                              <button type="button" onClick={() => deleteProduct(p.id)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 cursor-pointer" aria-label={`Delete ${p.title}`}>
                                <Trash2 className="h-4 w-4 text-red-700" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* TAB 3: Custom Print Order Desk */}
              <div hidden={tab !== 'custom'} className="p-4 sm:p-6">
                {customOrders.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">No custom print/jersey orders yet.</p>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {customOrders.map((c) => (
                      <div key={c.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono text-sm font-black text-trust-900">#{c.orderCode}</p>
                            <p className="text-sm font-extrabold">{c.productType} ({c.quantity} pcs)</p>
                            <p className="text-xs text-slate-600">{c.color} • Size {c.size} • Text: “{c.customText || '-'}”</p>
                          </div>
                          {c.designDataUrl && (
                            <img src={c.designDataUrl} alt="Customer uploaded design" className="h-16 w-16 rounded-xl border bg-white object-contain p-1" />
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-700">{c.customerName} (+91 {c.customerPhone}) • {c.paymentMethod === 'advance_100' ? '₹100 Advance' : 'Full UPI'} (Est. ₹{c.estimatedTotal})</p>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 rounded-lg border bg-white px-2.5 py-1.5 text-xs font-bold cursor-pointer">
                            <input type="checkbox" checked={c.paymentVerified} onChange={(e) => updateCustomOrder(c.id, { paymentVerified: e.target.checked })} className="accent-emerald-600" />
                            <span>₹{c.advanceAmount} Verified</span>
                          </label>
                          <select value={c.status} onChange={(e) => updateCustomOrder(c.id, { status: e.target.value as CustomOrderStatus })} className="min-h-[34px] rounded-lg border bg-white px-2 text-xs font-bold">
                            <option value="awaiting_advance">Awaiting Advance</option>
                            <option value="in_printing">In Printing</option>
                            <option value="dispatched">Dispatched</option>
                            <option value="completed">Completed</option>
                          </select>
                          {c.designDataUrl && (
                            <a href={c.designDataUrl} download={`${c.orderCode}-${c.designFileName || 'design.png'}`} className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-trust-700 px-3 text-xs font-bold text-white">
                              <Download className="h-3.5 w-3.5" /> Download Design
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* TAB 4: Finance & CSC Lead Manager + Affiliate Links */}
              <div hidden={tab !== 'finance'} className="p-4 sm:p-6 space-y-6">
                <div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="text-sm font-extrabold uppercase tracking-wide text-trust-900">
                      Affiliate Referral Links ({links.length} Products • GroMo / BankSathi / TurtlemintPro)
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="search"
                        value={linkSearch}
                        onChange={(e) => setLinkSearch(e.target.value)}
                        placeholder="Search 68+ products..."
                        className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs sm:w-52"
                      />
                      <select
                        value={linkCatFilter}
                        onChange={(e) => setLinkCatFilter(e.target.value as 'all' | PartnerCategory)}
                        className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold"
                      >
                        <option value="all">All Categories</option>
                        <option value="credit_card">Credit Card</option>
                        <option value="personal_loan">Personal Loan</option>
                        <option value="savings">Savings A/c</option>
                        <option value="demat">Demat A/c</option>
                        <option value="business_loan">Business Loan</option>
                        <option value="credit_line">Credit Line</option>
                        <option value="investment">Investment</option>
                        <option value="insurance">Insurance</option>
                        <option value="csc">RTPS / CSC</option>
                      </select>
                    </div>
                  </div>
                  <div className="mt-3 max-h-[520px] overflow-y-auto pr-1 grid gap-2.5 md:grid-cols-2">
                    {links
                      .filter((lk) => {
                        const catOk = linkCatFilter === 'all' || lk.category === linkCatFilter;
                        const q = linkSearch.trim().toLowerCase();
                        const qOk =
                          !q ||
                          lk.titleEn.toLowerCase().includes(q) ||
                          lk.providerName.toLowerCase().includes(q) ||
                          lk.category.includes(q);
                        return catOk && qOk;
                      })
                      .map((lk) => (
                        <div key={lk.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-bold text-slate-900">{lk.titleEn}</span>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  lk.url ? 'bg-trust-100 text-trust-900' : 'bg-seva-100 text-seva-700'
                                }`}
                              >
                                {lk.url ? 'Live Link' : 'WhatsApp'}
                              </span>
                            </div>
                            <p className="truncate text-[11px] font-semibold text-slate-500">
                              {lk.category.replace('_', ' ').toUpperCase()} • {lk.url || 'Opens Hindi WhatsApp inquiry'}
                            </p>
                          </div>
                          <button type="button" onClick={() => setLinkEdit(lk)} className="shrink-0 rounded-lg border border-trust-700 bg-white px-3 py-1.5 text-xs font-bold text-trust-900 cursor-pointer">
                            Edit URL
                          </button>
                        </div>
                      ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-trust-900">Finance, Insurance & CSC Leads</h3>
                  {leads.length === 0 ? (
                    <p className="mt-2 rounded-xl border border-dashed p-8 text-center text-sm text-slate-500">No service leads yet.</p>
                  ) : (
                    <div className="mt-3 admin-table-wrap rounded-2xl border border-slate-200">
                      <table className="admin-table text-left text-xs sm:text-sm">
                        <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-600">
                          <tr>
                            <th className="px-4 py-3 border-b">Customer / Ref</th>
                            <th className="px-4 py-3 border-b">Service</th>
                            <th className="px-4 py-3 border-b">Status</th>
                            <th className="px-4 py-3 border-b">Commission (₹)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {leads.map((l) => (
                            <tr key={l.id}>
                              <th className="px-4 py-3">
                                <span className="font-mono text-xs text-trust-700">{l.refCode}</span>
                                <span className="block font-bold">{l.name}</span>
                                <span className="text-xs font-normal text-slate-500">+91 {l.phone}</span>
                              </th>
                              <td data-label="Service" className="px-4 py-3">
                                <span className="font-semibold">{l.serviceName}</span>
                                {l.vehicleNumber && <span className="block font-mono text-xs text-slate-500">Veh: {l.vehicleNumber}</span>}
                              </td>
                              <td data-label="Status" className="px-4 py-3">
                                <select value={l.status} onChange={(e) => updateLead(l.id, { status: e.target.value as LeadStatus })} className="min-h-[36px] rounded-lg border bg-white px-2 text-xs font-bold">
                                  <option value="new">New</option>
                                  <option value="in_progress">In Progress</option>
                                  <option value="completed">Completed</option>
                                </select>
                              </td>
                              <td data-label="Commission" className="px-4 py-3">
                                <input
                                  type="number"
                                  min={0}
                                  defaultValue={l.commissionEarned || 0}
                                  onBlur={(e) => updateLead(l.id, { commissionEarned: Number(e.target.value) || 0 })}
                                  className="min-h-[36px] w-24 rounded-lg border px-2 font-bold text-seva-700"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* TAB 5: Jan Samasya Samadhan & Field Support Admin Suite */}
              <div hidden={tab !== 'assistance'} className="p-4 sm:p-6">
                {tab === 'assistance' && assistanceData ? (
                  <AssistanceAdminPanel bootstrap={assistanceData} brandName={settings.brandName} />
                ) : tab === 'assistance' ? (
                  <p className="p-6 text-center text-sm text-slate-600">Loading Jan Sahayata configuration...</p>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add/Edit Product Modal (with LIVE Net Profit Calculation) */}
      <NativeDialog open={prodModalOpen} onClose={() => setProdModalOpen(false)} titleId="prod-edit-title" title={editingProdId ? 'Edit Product & Private Costs' : 'Add Dropshipping Product'} wide>
        <form onSubmit={saveProduct} className="space-y-3.5 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <input required placeholder="Product Title (English)" value={prodForm.title} onChange={(e) => setProdForm({ ...prodForm, title: e.target.value })} className="min-h-[44px] rounded-xl border px-3" />
            <input placeholder="Product Title (Hindi)" value={prodForm.titleHi} onChange={(e) => setProdForm({ ...prodForm, titleHi: e.target.value })} className="min-h-[44px] rounded-xl border px-3" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <select value={prodForm.category} onChange={(e) => setProdForm({ ...prodForm, category: e.target.value as ProductCategory })} className="min-h-[44px] rounded-xl border bg-white px-3">
              <option value="women">Women's Ethnic</option>
              <option value="men">Men's Fashion</option>
              <option value="kids">Kids Wear</option>
              <option value="home_gadgets">Home & Gadgets</option>
            </select>
            <input type="number" required placeholder="MRP (₹)" value={prodForm.mrp} onChange={(e) => setProdForm({ ...prodForm, mrp: Number(e.target.value) })} className="min-h-[44px] rounded-xl border px-3" />
            <input type="number" required placeholder="Selling Price (₹)" value={prodForm.sellingPrice} onChange={(e) => setProdForm({ ...prodForm, sellingPrice: Number(e.target.value) })} className="min-h-[44px] rounded-xl border px-3 font-bold" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input placeholder="Sizes (comma separated)" value={sizesText} onChange={(e) => setSizesText(e.target.value)} className="min-h-[44px] rounded-xl border px-3" />
            <input placeholder="Badge (e.g. Bestseller)" value={prodForm.badge} onChange={(e) => setProdForm({ ...prodForm, badge: e.target.value })} className="min-h-[44px] rounded-xl border px-3" />
          </div>
          <textarea rows={2} placeholder="Image URLs / paths (1 per line)" value={imgText} onChange={(e) => setImgText(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs font-mono" />

          {/* Private Admin-Only Section */}
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 space-y-3">
            <p className="text-xs font-extrabold uppercase text-amber-900">🔒 Private Admin-Only Supplier & Profit Fields (Hidden from Customers)</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <select value={prodForm.supplierSource} onChange={(e) => setProdForm({ ...prodForm, supplierSource: e.target.value })} className="min-h-[42px] rounded-xl border bg-white px-3 text-xs font-bold">
                <option value="Meesho">Meesho</option>
                <option value="Qikink">Qikink</option>
                <option value="Wholesale Supplier">Wholesale Supplier</option>
                <option value="Local Stock">Local Stock</option>
              </select>
              <input placeholder="Supplier Code / Product Link" value={prodForm.supplierCode} onChange={(e) => setProdForm({ ...prodForm, supplierCode: e.target.value })} className="min-h-[42px] rounded-xl border bg-white px-3 text-xs" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[11px] font-bold">Base Cost (₹)</label>
                <input type="number" min={0} value={prodForm.baseCost} onChange={(e) => setProdForm({ ...prodForm, baseCost: Number(e.target.value) })} className="mt-0.5 min-h-[42px] w-full rounded-xl border bg-white px-3" />
              </div>
              <div>
                <label className="text-[11px] font-bold">Shipping Cost (₹)</label>
                <input type="number" min={0} value={prodForm.shippingCost} onChange={(e) => setProdForm({ ...prodForm, shippingCost: Number(e.target.value) })} className="mt-0.5 min-h-[42px] w-full rounded-xl border bg-white px-3" />
              </div>
              <div className="flex flex-col justify-end">
                <div className={`flex min-h-[42px] items-center justify-center rounded-xl font-extrabold ${previewNetProfit >= 0 ? 'bg-seva-600 text-white' : 'bg-red-600 text-white'}`}>
                  Net Profit: ₹{previewNetProfit}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input type="checkbox" checked={prodForm.inStock} onChange={(e) => setProdForm({ ...prodForm, inStock: e.target.checked })} className="accent-emerald-600" /> In Stock
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input type="checkbox" checked={prodForm.isActive} onChange={(e) => setProdForm({ ...prodForm, isActive: e.target.checked })} className="accent-emerald-600" /> Visible on Storefront
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setProdModalOpen(false)} className="min-h-[44px] rounded-xl border px-4 font-bold cursor-pointer">Cancel</button>
            <button type="submit" className="min-h-[44px] rounded-xl bg-trust-700 px-5 font-bold text-white cursor-pointer">Save Product</button>
          </div>
        </form>
      </NativeDialog>

      {/* Edit Affiliate Link Modal */}
      <NativeDialog open={Boolean(linkEdit)} onClose={() => setLinkEdit(null)} titleId="lk-edit-title" title={linkEdit ? `Edit Affiliate Link: ${linkEdit.titleEn}` : ''}>
        {linkEdit && (
          <form onSubmit={saveLinkEdit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700">Partner Referral URL (https://...)</label>
              <input type="url" placeholder="https://gromo.in/..." value={linkEdit.url} onChange={(e) => setLinkEdit({ ...linkEdit, url: e.target.value })} className="mt-1 min-h-[46px] w-full rounded-xl border px-3 font-mono text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Category</label>
              <select value={linkEdit.category} onChange={(e) => setLinkEdit({ ...linkEdit, category: e.target.value as PartnerCategory })} className="mt-1 min-h-[46px] w-full rounded-xl border bg-white px-3 text-sm">
                <option value="credit_card">Credit Card</option>
                <option value="personal_loan">Personal Loan</option>
                <option value="savings">Savings Account</option>
                <option value="demat">Demat Account</option>
                <option value="business_loan">Business Loan</option>
                <option value="credit_line">Credit Line</option>
                <option value="investment">Investment (FD/SIP/Gold)</option>
                <option value="insurance">Insurance</option>
                <option value="csc">CSC / RTPS</option>
              </select>
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-bold cursor-pointer">
              <input type="checkbox" checked={linkEdit.isActive} onChange={(e) => setLinkEdit({ ...linkEdit, isActive: e.target.checked })} className="accent-emerald-600" />
              Active on Website
            </label>
            <button type="submit" className="min-h-[48px] w-full rounded-xl bg-trust-700 font-bold text-white cursor-pointer">Save Link</button>
          </form>
        )}
      </NativeDialog>
    </div>
  );
}
