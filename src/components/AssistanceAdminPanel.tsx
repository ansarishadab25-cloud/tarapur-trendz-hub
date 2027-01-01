import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  IndianRupee,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  ASSISTANCE_STATUS_BADGE,
  type AssistanceBootstrap,
  type AssistanceConfig,
  type AssistancePaymentRecord,
  type AssistancePricingPlan,
  type AssistanceRequestRecord,
  type AssistanceReviewPublic,
  type AssistanceStaffRecord,
  type AssistanceStatusId,
} from '../data/assistanceCatalog';
import { NativeDialog } from './NativeDialog';

interface AdminOverviewData {
  config: AssistanceConfig;
  kpis: {
    totalCustomers: number;
    totalRequests: number;
    newRequests: number;
    pendingRequests: number;
    completedServices: number;
    unresolvedCases: number;
    todayVisits: number;
    upcomingFollowUps: number;
    deptCounts: Record<string, number>;
    villageCounts: Record<string, number>;
    wardCounts: Record<string, number>;
  };
  requests: AssistanceRequestRecord[];
  staff: AssistanceStaffRecord[];
  pricing: AssistancePricingPlan[];
  payments: AssistancePaymentRecord[];
  expenses: { id: string; category: string; description: string; amount: number; requestId?: string; expenseDate: string }[];
  monthlyReport: { month: string; income: number; refunds: number; expenses: number; profit: number }[];
  reviews: AssistanceReviewPublic[];
  deletionRequests: { id: string; requestId?: string; mobile: string; reason?: string; status: string; createdAt: string }[];
  notifications: { id: string; requestId: string; eventType: string; recipientMasked: string; status: string; detail: string; createdAt: string }[];
  integrations: {
    razorpay: boolean;
    razorpayWebhook: boolean;
    whatsappCloudApi: boolean;
    smsMsg91: boolean;
    smsTwilio: boolean;
    phoneAuthNote: string;
  };
}

interface AssistanceAdminPanelProps {
  bootstrap: AssistanceBootstrap;
  brandName: string;
}

export function AssistanceAdminPanel({ bootstrap, brandName }: AssistanceAdminPanelProps) {
  const [subTab, setSubTab] = useState<'overview' | 'cases' | 'accounts' | 'people' | 'settings'>('overview');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const [caseSearch, setCaseSearch] = useState('');
  const [caseStatusFilter, setCaseStatusFilter] = useState<'all' | AssistanceStatusId>('all');
  const [caseEdit, setCaseEdit] = useState<AssistanceRequestRecord | null>(null);
  const [caseForm, setCaseForm] = useState({
    status: 'request_received' as AssistanceStatusId,
    statusNote: '',
    officialStatusNote: '',
    assignedAgentId: '',
    nextFollowUpDate: '',
    visitScheduledAt: '',
    quotedPrivateFee: 0,
    quotedGovtFee: 0,
    quotationNote: '',
    sendQuotation: false,
    internalNote: '',
    notifyCustomer: false,
  });

  const [payForm, setPayForm] = useState({ requestDocId: '', kind: 'payment', method: 'cash', amount: 0, reference: '', note: '' });
  const [expForm, setExpForm] = useState({ category: 'office', description: '', amount: 0, expenseDate: new Date().toISOString().slice(0, 10) });
  const [staffForm, setStaffForm] = useState({ name: '', phone: '', email: '', area: 'Tarapur' });
  const [receipt, setReceipt] = useState<AssistancePaymentRecord | null>(null);
  const [cfgForm, setCfgForm] = useState<AssistanceConfig>(bootstrap.config);
  const [newPlan, setNewPlan] = useState<AssistancePricingPlan>({
    id: '',
    titleHi: '',
    titleEn: '',
    minFee: 0,
    maxFee: 0,
    unitHi: 'पैकेज',
    unitEn: 'Package',
    isCustomQuote: false,
    govtFeeNoteHi: 'सरकारी शुल्क अलग से',
    govtFeeNoteEn: 'Govt fee separate',
    isActive: true,
    sortOrder: 10,
  });
  const [editingPlan, setEditingPlan] = useState<AssistancePricingPlan | null>(null);

  const flash = (ok: boolean, text: string) => {
    setToast({ ok, text });
    window.setTimeout(() => setToast(null), 4000);
  };

  const authedFetch = useCallback(async (url: string, options: RequestInit = {}) => {
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new Error('Not authenticated');
    const resp = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
    const json = await resp.json();
    if (!resp.ok) throw new Error(json.error || 'Request failed');
    return json;
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const json: AdminOverviewData = await authedFetch('/api/assistance/admin/overview');
      setOverview(json);
      setCfgForm(json.config);
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Unable to load Jan Sahayata data.');
    } finally {
      setLoading(false);
    }
  }, [authedFetch]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleExportCsv = async () => {
    try {
      const token = await auth.currentUser?.getIdToken();
      const resp = await fetch('/api/assistance/admin/export/requests.csv', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error('Export failed');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'jan-sahayata-requests.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      flash(false, 'CSV export failed.');
    }
  };

  const handleDownloadDoc = async (docId: string, fileName: string) => {
    const token = await auth.currentUser?.getIdToken();
    const resp = await fetch(`/api/assistance/documents/${encodeURIComponent(docId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) return flash(false, 'Document download failed.');
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const openCaseEditor = (r: AssistanceRequestRecord) => {
    setCaseEdit(r);
    setCaseForm({
      status: r.status,
      statusNote: '',
      officialStatusNote: r.officialStatusNote || '',
      assignedAgentId: r.assignedAgentId || '',
      nextFollowUpDate: r.nextFollowUpDate || '',
      visitScheduledAt: (r.visitScheduledAt || '').slice(0, 10),
      quotedPrivateFee: r.quotedPrivateFee || 0,
      quotedGovtFee: r.quotedGovtFee || 0,
      quotationNote: r.quotationNote || '',
      sendQuotation: false,
      internalNote: '',
      notifyCustomer: false,
    });
  };

  const handleSaveCase = async (e: FormEvent) => {
    e.preventDefault();
    if (!caseEdit) return;
    try {
      await authedFetch(`/api/assistance/admin/requests/${encodeURIComponent(caseEdit.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(caseForm),
      });
      flash(true, `Updated ${caseEdit.requestId}.`);
      setCaseEdit(null);
      await loadOverview();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await authedFetch('/api/assistance/admin/payments', { method: 'POST', body: JSON.stringify(payForm) });
      flash(true, `Saved ${res.invoiceNo}.`);
      setPayForm({ requestDocId: '', kind: 'payment', method: 'cash', amount: 0, reference: '', note: '' });
      await loadOverview();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Payment save failed.');
    }
  };

  const handleAddExpense = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await authedFetch('/api/assistance/admin/expenses', { method: 'POST', body: JSON.stringify(expForm) });
      flash(true, 'Expense added.');
      setExpForm({ category: 'office', description: '', amount: 0, expenseDate: new Date().toISOString().slice(0, 10) });
      await loadOverview();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to add expense.');
    }
  };

  const handleAddStaff = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await authedFetch('/api/assistance/admin/staff', { method: 'POST', body: JSON.stringify(staffForm) });
      flash(true, 'Field agent added.');
      setStaffForm({ name: '', phone: '', email: '', area: 'Tarapur' });
      await loadOverview();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to add staff.');
    }
  };

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await authedFetch('/api/assistance/admin/config', { method: 'PUT', body: JSON.stringify(cfgForm) });
      flash(true, 'Website content & UPI settings saved.');
      await loadOverview();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Config save failed.');
    }
  };

  const handleSavePlan = async (plan: AssistancePricingPlan) => {
    const slug = plan.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    if (!slug) return flash(false, 'Plan ID required (e.g., custom_pkg_1).');
    try {
      await authedFetch(`/api/assistance/admin/pricing/${encodeURIComponent(slug)}`, { method: 'PUT', body: JSON.stringify({ ...plan, id: slug }) });
      flash(true, 'Pricing plan saved.');
      setEditingPlan(null);
      setNewPlan({ ...newPlan, id: '', titleHi: '', titleEn: '', minFee: 0, maxFee: 0 });
      await loadOverview();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to save pricing plan.');
    }
  };

  if (loading && !overview) {
    return <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-600">Loading Jan Sahayata Admin Suite...</div>;
  }
  if (!overview) return null;

  const filteredCases = overview.requests.filter((r) => {
    if (caseStatusFilter !== 'all' && r.status !== caseStatusFilter) return false;
    const q = caseSearch.trim().toLowerCase();
    if (!q) return true;
    return [r.requestId, r.fullName, r.mobile, r.village, r.wardNumber, r.block, r.serviceTitleHi, r.serviceTitleEn]
      .some((f) => String(f || '').toLowerCase().includes(q));
  });

  const customers = Array.from(
    overview.requests.reduce((acc, r) => {
      const k = r.mobile;
      const cur = acc.get(k) || { name: r.fullName, mobile: r.mobile, village: r.village, block: r.block, count: 0 };
      cur.count += 1;
      acc.set(k, cur);
      return acc;
    }, new Map<string, { name: string; mobile: string; village: string; block: string; count: number }>())
  ).map(([, v]) => v);

  return (
    <div className="space-y-5">
      {toast && (
        <div role="status" className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-bold ${toast.ok ? 'border-emerald-300 bg-seva-50 text-seva-700' : 'border-red-300 bg-red-50 text-red-900'}`}>
          {toast.ok ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <AlertCircle className="h-4 w-4" aria-hidden="true" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-2">
        <div className="flex flex-wrap gap-1">
          {[
            { id: 'overview' as const, label: 'KPIs & Analytics' },
            { id: 'cases' as const, label: `Cases (${overview.requests.length})` },
            { id: 'accounts' as const, label: 'Payments & Profit' },
            { id: 'people' as const, label: 'Customers, Staff & Reviews' },
            { id: 'settings' as const, label: 'Pricing, Content & APIs' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[40px] rounded-xl px-3.5 text-xs font-extrabold cursor-pointer ${
                subTab === t.id ? 'bg-trust-900 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          <button type="button" onClick={handleExportCsv} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-seva-600 px-3 text-xs font-bold text-white cursor-pointer">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Excel / CSV</span>
          </button>
          <button type="button" onClick={loadOverview} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold cursor-pointer">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 1. OVERVIEW / KPIs */}
      {subTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Total Customers', val: overview.kpis.totalCustomers, cls: 'text-trust-900' },
              { label: 'New Requests', val: overview.kpis.newRequests, cls: 'text-blue-700' },
              { label: 'Pending Cases', val: overview.kpis.pendingRequests, cls: 'text-amber-800' },
              { label: 'Completed', val: overview.kpis.completedServices, cls: 'text-seva-700' },
              { label: 'Unresolved', val: overview.kpis.unresolvedCases, cls: 'text-red-700' },
              { label: "Today's Visits", val: overview.kpis.todayVisits, cls: 'text-trust-900' },
              { label: 'Upcoming Follow-ups', val: overview.kpis.upcomingFollowUps, cls: 'text-amber-900' },
              { label: 'Total Requests', val: overview.kpis.totalRequests, cls: 'text-slate-900' },
            ].map((k) => (
              <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-[11px] font-bold text-slate-600">{k.label}</p>
                <p className={`mt-1 text-2xl font-black ${k.cls}`}>{k.val}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              { title: 'Department-wise', map: overview.kpis.deptCounts },
              { title: 'Village-wise', map: overview.kpis.villageCounts },
              { title: 'Ward-wise', map: overview.kpis.wardCounts },
            ].map((box) => (
              <div key={box.title} className="rounded-2xl border border-slate-200 bg-white p-4">
                <h4 className="mb-2 text-xs font-extrabold uppercase text-trust-950">{box.title}</h4>
                {Object.keys(box.map).length === 0 ? (
                  <p className="text-xs text-slate-500">No requests yet.</p>
                ) : (
                  <ul className="space-y-1 text-xs">
                    {Object.entries(box.map)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 10)
                      .map(([k, v]) => (
                        <li key={k} className="flex justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
                          <span className="font-semibold text-slate-800">{k}</span>
                          <strong className="text-trust-900">{v}</strong>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. CASES & WORKFLOW */}
      {subTab === 'cases' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <input type="search" value={caseSearch} onChange={(e) => setCaseSearch(e.target.value)} placeholder="Search TPS ID, name, mobile, village..." className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs" />
            <select value={caseStatusFilter} onChange={(e) => setCaseStatusFilter(e.target.value as 'all' | AssistanceStatusId)} className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs">
              <option value="all">All Statuses</option>
              {bootstrap.statuses.map((s) => <option key={s.id} value={s.id}>{s.labelHi} ({s.labelEn})</option>)}
            </select>
          </div>
          <div className="admin-table-wrap rounded-2xl border border-slate-200 bg-white">
            <table className="admin-table text-left text-xs">
              <thead className="bg-trust-900 uppercase text-white">
                <tr>
                  <th className="px-3 py-3">ID / Date</th>
                  <th className="px-3 py-3">Customer / Area</th>
                  <th className="px-3 py-3">Service</th>
                  <th className="px-3 py-3">Status & Agent</th>
                  <th className="px-3 py-3">Fees / Bal</th>
                  <th className="px-3 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredCases.map((r) => {
                  const st = bootstrap.statuses.find((s) => s.id === r.status);
                  const badge = ASSISTANCE_STATUS_BADGE[st?.tone || 'blue'];
                  const bal = r.totals?.balanceDue ?? Math.max(0, r.quotedPrivateFee + r.quotedGovtFee - (r.paidAmount - r.refundedAmount));
                  return (
                    <tr key={r.id}>
                      <th scope="row" className="px-3 py-3 font-mono font-bold text-trust-900">
                        {r.requestId}
                        <span className="block font-sans text-[10px] font-normal text-slate-600">{(r.createdAt || '').slice(0, 10)}</span>
                      </th>
                      <td data-label="Customer" className="px-3 py-3">
                        <strong>{r.fullName}</strong> ({r.mobile})
                        <div className="text-[11px] text-slate-600">{r.village}{r.wardNumber ? `, W-${r.wardNumber}` : ''}, {r.block}</div>
                      </td>
                      <td data-label="Service" className="px-3 py-3">{r.serviceTitleHi}</td>
                      <td data-label="Status" className="px-3 py-3">
                        <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge}`}>{st?.labelHi || r.status}</span>
                        <div className="mt-1 text-[10px] text-slate-600">{r.assignedAgentName ? `Agent: ${r.assignedAgentName}` : 'Unassigned'}</div>
                      </td>
                      <td data-label="Balance" className="px-3 py-3">₹{bal.toLocaleString('en-IN')} due</td>
                      <td data-label="Action" className="px-3 py-3">
                        <button type="button" onClick={() => openCaseEditor(r)} className="rounded-lg bg-trust-900 px-3 py-1.5 font-bold text-white cursor-pointer">Manage</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. PAYMENTS, EXPENSES & MONTHLY PROFIT */}
      {subTab === 'accounts' && (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <form onSubmit={handleRecordPayment} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
              <h4 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-trust-950"><IndianRupee className="h-4 w-4 text-seva-600" aria-hidden="true" /> Record Payment / Refund</h4>
              <select required value={payForm.requestDocId} onChange={(e) => setPayForm({ ...payForm, requestDocId: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3">
                <option value="">— Select Request —</option>
                {overview.requests.map((r) => <option key={r.id} value={r.id}>{r.requestId} — {r.fullName}</option>)}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <select value={payForm.kind} onChange={(e) => setPayForm({ ...payForm, kind: e.target.value })} className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-2">
                  <option value="payment">Payment</option>
                  <option value="refund">Refund</option>
                </select>
                <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })} className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-2">
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="qr">QR Code</option>
                  <option value="bank_transfer">Bank</option>
                </select>
                <input type="number" required min={1} placeholder="₹ Amt" value={payForm.amount || ''} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} className="min-h-[42px] rounded-xl border border-slate-300 px-2" />
              </div>
              <input placeholder="UTR / Reference No. (optional)" value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
              <input placeholder="Note (e.g., Advance / Balance / Govt receipt)" value={payForm.note} onChange={(e) => setPayForm({ ...payForm, note: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
              <button type="submit" className="min-h-[44px] w-full rounded-xl bg-seva-600 font-extrabold text-white cursor-pointer">Save & Generate Invoice</button>
            </form>

            <form onSubmit={handleAddExpense} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
              <h4 className="text-sm font-extrabold text-trust-950">Add Business / Field Expense</h4>
              <div className="grid grid-cols-2 gap-2">
                <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-2">
                  <option value="office">Office</option>
                  <option value="agent_travel">Agent Travel</option>
                  <option value="printing">Printing / Photocopy</option>
                  <option value="salary">Staff Payment</option>
                  <option value="other">Other</option>
                </select>
                <input type="date" value={expForm.expenseDate} onChange={(e) => setExpForm({ ...expForm, expenseDate: e.target.value })} className="min-h-[42px] rounded-xl border border-slate-300 px-2" />
              </div>
              <input required placeholder="Expense description" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
              <input type="number" required min={1} placeholder="Amount (₹)" value={expForm.amount || ''} onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
              <button type="submit" className="min-h-[44px] w-full rounded-xl bg-trust-900 font-extrabold text-white cursor-pointer">Record Expense</button>
            </form>
          </div>

          {/* Monthly Profit Report */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h4 className="mb-2 text-sm font-extrabold text-trust-950">Monthly Profit Report</h4>
            {overview.monthlyReport.length === 0 ? <p className="text-xs text-slate-500">No ledger entries yet.</p> : (
              <div className="admin-table-wrap">
                <table className="admin-table text-left text-xs">
                  <thead className="bg-slate-100 text-slate-800"><tr><th className="px-3 py-2">Month</th><th className="px-3 py-2">Income</th><th className="px-3 py-2">Refunds</th><th className="px-3 py-2">Expenses</th><th className="px-3 py-2">Net Profit</th></tr></thead>
                  <tbody className="divide-y divide-slate-200">
                    {overview.monthlyReport.map((m) => (
                      <tr key={m.month}>
                        <th className="px-3 py-2 font-mono">{m.month}</th>
                        <td data-label="Income" className="px-3 py-2 text-seva-700 font-bold">₹{m.income.toLocaleString('en-IN')}</td>
                        <td data-label="Refunds" className="px-3 py-2 text-red-700">₹{m.refunds.toLocaleString('en-IN')}</td>
                        <td data-label="Expenses" className="px-3 py-2 text-amber-800">₹{m.expenses.toLocaleString('en-IN')}</td>
                        <td data-label="Profit" className="px-3 py-2 font-black text-trust-950">₹{m.profit.toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payment History */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h4 className="mb-2 text-sm font-extrabold text-trust-950">Payment & Invoice History</h4>
            <div className="space-y-2 text-xs">
              {overview.payments.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                  <span><strong className="font-mono">{p.invoiceNo}</strong> • {p.requestId} • {p.customerName} • <strong>₹{p.amount}</strong> ({p.method}/{p.kind})</span>
                  <button type="button" onClick={() => setReceipt(p)} className="inline-flex items-center gap-1 font-bold text-trust-700 cursor-pointer"><Printer className="h-3.5 w-3.5" aria-hidden="true" /> PDF Receipt</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. CUSTOMERS, STAFF, REVIEWS & DELETIONS */}
      {subTab === 'people' && (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <form onSubmit={handleAddStaff} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
              <h4 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-trust-950"><Users className="h-4 w-4 text-trust-700" aria-hidden="true" /> Add Field Agent / Staff</h4>
              <input required placeholder="Agent Name" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
              <input placeholder="Mobile (10 digits for OTP login)" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
              <input type="email" placeholder="Google Email (for Google login)" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
              <input placeholder="Area (e.g., Tarapur / Asarganj)" value={staffForm.area} onChange={(e) => setStaffForm({ ...staffForm, area: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
              <button type="submit" className="min-h-[44px] w-full rounded-xl bg-trust-900 font-extrabold text-white cursor-pointer">Add Agent</button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs">
              <h4 className="mb-2 text-sm font-extrabold text-trust-950">Active Staff ({overview.staff.length})</h4>
              <ul className="space-y-2">
                {overview.staff.map((s) => (
                  <li key={s.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <div>
                      <strong>{s.name}</strong> ({s.area})
                      <div className="text-[10px] text-slate-600">{s.email || s.phone}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await authedFetch(`/api/assistance/admin/staff/${encodeURIComponent(s.id)}`, { method: 'PATCH', body: JSON.stringify({ isActive: !s.isActive }) });
                        await loadOverview();
                      }}
                      className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${s.isActive ? 'bg-seva-100 text-seva-700' : 'bg-slate-200 text-slate-700'}`}
                    >
                      {s.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs">
            <h4 className="mb-2 text-sm font-extrabold text-trust-950">Customer Directory ({customers.length})</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              {customers.map((c) => (
                <div key={c.mobile} className="rounded-xl bg-slate-50 p-2.5">
                  <strong>{c.name}</strong> • {c.mobile}
                  <div className="text-[11px] text-slate-600">{c.village}, {c.block} ({c.count} case{c.count > 1 ? 's' : ''})</div>
                </div>
              ))}
            </div>
          </div>

          {/* Genuine Review Moderation */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs">
            <h4 className="mb-2 text-sm font-extrabold text-trust-950">Customer Reviews Moderation ({overview.reviews.length})</h4>
            <div className="space-y-2">
              {overview.reviews.map((rev) => (
                <div key={rev.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                  <div>
                    <strong>{rev.customerDisplayName}</strong> ({rev.rating}★ • {rev.area})
                    <p className="text-slate-700">{rev.comment}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await authedFetch(`/api/assistance/admin/reviews/${encodeURIComponent(rev.id)}`, { method: 'PATCH', body: JSON.stringify({ isApproved: !rev.isApproved }) });
                        await loadOverview();
                      }}
                      className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${rev.isApproved ? 'bg-seva-600 text-white' : 'bg-amber-200 text-amber-950'}`}
                    >
                      {rev.isApproved ? 'Approved' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      aria-label="Delete review"
                      onClick={async () => {
                        await authedFetch(`/api/assistance/admin/reviews/${encodeURIComponent(rev.id)}`, { method: 'DELETE' });
                        await loadOverview();
                      }}
                      className="rounded-lg bg-red-100 p-1.5 text-red-800 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Data Deletion Queue */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs">
            <h4 className="mb-2 text-sm font-extrabold text-trust-950">Data Deletion Requests ({overview.deletionRequests.length})</h4>
            <div className="space-y-2">
              {overview.deletionRequests.map((dr) => (
                <div key={dr.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50/50 p-2.5">
                  <span>{dr.mobile} {dr.requestId ? `(${dr.requestId})` : ''} — {dr.reason || 'No reason'} • <strong>{dr.status}</strong></span>
                  {dr.status === 'pending' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await authedFetch(`/api/assistance/admin/deletion-requests/${encodeURIComponent(dr.id)}`, { method: 'PATCH', body: JSON.stringify({ status: 'completed' }) });
                        await loadOverview();
                      }}
                      className="rounded-lg bg-trust-900 px-2.5 py-1 font-bold text-white cursor-pointer"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. PRICING, CONTENT & API STATUS */}
      {subTab === 'settings' && (
        <div className="space-y-5 text-xs">
          {/* API Integration Live Status */}
          <div className="rounded-2xl border border-blue-200 bg-trust-50 p-4">
            <h4 className="mb-2 text-sm font-extrabold text-trust-950">API Integration Status (Never Simulated)</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { name: 'Razorpay Payment Gateway', ok: overview.integrations.razorpay },
                { name: 'Razorpay Webhook Secret', ok: overview.integrations.razorpayWebhook },
                { name: 'WhatsApp Business Cloud API', ok: overview.integrations.whatsappCloudApi },
                { name: 'SMS (MSG91)', ok: overview.integrations.smsMsg91 },
                { name: 'SMS (Twilio)', ok: overview.integrations.smsTwilio },
              ].map((item) => (
                <div key={item.name} className={`rounded-xl border px-3 py-2 font-bold ${item.ok ? 'border-emerald-300 bg-seva-50 text-seva-700' : 'border-amber-200 bg-amber-50 text-amber-950'}`}>
                  {item.ok ? '✓ Configured' : '○ Pending Keys'} — {item.name}
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-700">{overview.integrations.phoneAuthNote}</p>
          </div>

          {/* Pricing Plans Editor */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <h4 className="text-sm font-extrabold text-trust-950">Editable Pricing & Packages</h4>
            <div className="space-y-2">
              {overview.pricing.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                  <div>
                    <strong>{p.titleHi}</strong> / {p.titleEn} — <span className="font-bold text-seva-700">{p.isCustomQuote ? p.unitEn : `₹${p.minFee}–₹${p.maxFee} (${p.unitHi})`}</span>
                  </div>
                  <button type="button" onClick={() => setEditingPlan(p)} className="rounded-lg bg-trust-900 px-3 py-1 font-bold text-white cursor-pointer">Edit</button>
                </div>
              ))}
            </div>
            <div className="grid gap-2 border-t border-slate-200 pt-3 sm:grid-cols-6">
              <input placeholder="id (e.g. pkg_vip)" value={newPlan.id} onChange={(e) => setNewPlan({ ...newPlan, id: e.target.value })} className="min-h-[40px] rounded-lg border border-slate-300 px-2" />
              <input placeholder="Hindi Title" value={newPlan.titleHi} onChange={(e) => setNewPlan({ ...newPlan, titleHi: e.target.value })} className="min-h-[40px] rounded-lg border border-slate-300 px-2" />
              <input placeholder="English Title" value={newPlan.titleEn} onChange={(e) => setNewPlan({ ...newPlan, titleEn: e.target.value })} className="min-h-[40px] rounded-lg border border-slate-300 px-2" />
              <input type="number" placeholder="Min ₹" value={newPlan.minFee} onChange={(e) => setNewPlan({ ...newPlan, minFee: Number(e.target.value) })} className="min-h-[40px] rounded-lg border border-slate-300 px-2" />
              <input type="number" placeholder="Max ₹" value={newPlan.maxFee} onChange={(e) => setNewPlan({ ...newPlan, maxFee: Number(e.target.value) })} className="min-h-[40px] rounded-lg border border-slate-300 px-2" />
              <button type="button" onClick={() => handleSavePlan(newPlan)} className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg bg-seva-600 font-bold text-white cursor-pointer"><Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add</button>
            </div>
          </div>

          {/* Website Content & UPI Settings */}
          <form onSubmit={handleSaveConfig} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <h4 className="text-sm font-extrabold text-trust-950">Website Content, UPI QR & Contact Config</h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <input placeholder="UPI ID (e.g. name@okaxis)" value={cfgForm.upiId} onChange={(e) => setCfgForm({ ...cfgForm, upiId: e.target.value })} className="min-h-[42px] rounded-xl border border-slate-300 px-3" />
              <input placeholder="UPI Merchant Name" value={cfgForm.upiMerchantName} onChange={(e) => setCfgForm({ ...cfgForm, upiMerchantName: e.target.value })} className="min-h-[42px] rounded-xl border border-slate-300 px-3" />
              <input placeholder="Phone" value={cfgForm.servicePhone} onChange={(e) => setCfgForm({ ...cfgForm, servicePhone: e.target.value })} className="min-h-[42px] rounded-xl border border-slate-300 px-3" />
              <input placeholder="WhatsApp Number (digits)" value={cfgForm.serviceWhatsapp} onChange={(e) => setCfgForm({ ...cfgForm, serviceWhatsapp: e.target.value })} className="min-h-[42px] rounded-xl border border-slate-300 px-3" />
              <input placeholder="Hindi Section Title" value={cfgForm.heroTitleHi} onChange={(e) => setCfgForm({ ...cfgForm, heroTitleHi: e.target.value })} className="min-h-[42px] rounded-xl border border-slate-300 px-3" />
              <input placeholder="English Section Title" value={cfgForm.heroTitleEn} onChange={(e) => setCfgForm({ ...cfgForm, heroTitleEn: e.target.value })} className="min-h-[42px] rounded-xl border border-slate-300 px-3" />
            </div>
            <textarea rows={2} value={cfgForm.disclaimerHi} onChange={(e) => setCfgForm({ ...cfgForm, disclaimerHi: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
              <input type="checkbox" checked={cfgForm.enableNewRequests} onChange={(e) => setCfgForm({ ...cfgForm, enableNewRequests: e.target.checked })} className="h-4 w-4 accent-seva-600" />
              <span>Accept new customer requests</span>
            </label>
            <button type="submit" className="min-h-[44px] w-full rounded-xl bg-trust-900 font-extrabold text-white cursor-pointer">Save Content & UPI Settings</button>
          </form>
        </div>
      )}

      {/* Case Management Modal */}
      <NativeDialog open={Boolean(caseEdit)} onClose={() => setCaseEdit(null)} titleId="js-case-edit-title" title={caseEdit ? `Manage ${caseEdit.requestId}` : ''} wide>
        {caseEdit && (
          <form onSubmit={handleSaveCase} className="space-y-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-3">
              <p><strong>{caseEdit.fullName}</strong> • {caseEdit.mobile} • {caseEdit.village}, {caseEdit.block}</p>
              <p className="mt-1 text-slate-700">{caseEdit.description}</p>
              {caseEdit.documentsMeta.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {caseEdit.documentsMeta.map((d) => (
                    <button key={d.id} type="button" onClick={() => handleDownloadDoc(d.id, d.fileName)} className="inline-flex items-center gap-1 rounded bg-white px-2 py-1 font-bold text-trust-700 border border-slate-200 cursor-pointer">
                      <Download className="h-3 w-3" aria-hidden="true" /> {d.fileName}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold">Internal Status</label>
                <select value={caseForm.status} onChange={(e) => setCaseForm({ ...caseForm, status: e.target.value as AssistanceStatusId })} className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-2">
                  {bootstrap.statuses.map((s) => <option key={s.id} value={s.id}>{s.labelHi} ({s.labelEn})</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">Assign Field Agent</label>
                <select value={caseForm.assignedAgentId} onChange={(e) => setCaseForm({ ...caseForm, assignedAgentId: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-2">
                  <option value="">— Unassigned —</option>
                  {overview.staff.filter((s) => s.isActive).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.area})</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">Visit Date</label>
                <input type="date" value={caseForm.visitScheduledAt} onChange={(e) => setCaseForm({ ...caseForm, visitScheduledAt: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-2" />
              </div>
              <div>
                <label className="mb-1 block font-bold">Next Follow-up Date</label>
                <input type="date" value={caseForm.nextFollowUpDate} onChange={(e) => setCaseForm({ ...caseForm, nextFollowUpDate: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-2" />
              </div>
              <div>
                <label className="mb-1 block font-bold">Private Service Charge (₹)</label>
                <input type="number" min={0} value={caseForm.quotedPrivateFee} onChange={(e) => setCaseForm({ ...caseForm, quotedPrivateFee: Number(e.target.value) })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-2" />
              </div>
              <div>
                <label className="mb-1 block font-bold">Official Govt Fee (₹ separate)</label>
                <input type="number" min={0} value={caseForm.quotedGovtFee} onChange={(e) => setCaseForm({ ...caseForm, quotedGovtFee: Number(e.target.value) })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-2" />
              </div>
            </div>
            <input placeholder="Official Govt Department Status Note (shown separately from internal status)" value={caseForm.officialStatusNote} onChange={(e) => setCaseForm({ ...caseForm, officialStatusNote: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
            <input placeholder="Timeline update message for customer (optional)" value={caseForm.statusNote} onChange={(e) => setCaseForm({ ...caseForm, statusNote: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
            <input placeholder="Quotation note (optional)" value={caseForm.quotationNote} onChange={(e) => setCaseForm({ ...caseForm, quotationNote: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
            <textarea rows={2} placeholder="Private internal case note (hidden from customer)" value={caseForm.internalNote} onChange={(e) => setCaseForm({ ...caseForm, internalNote: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 font-bold cursor-pointer"><input type="checkbox" checked={caseForm.sendQuotation} onChange={(e) => setCaseForm({ ...caseForm, sendQuotation: e.target.checked })} /> Send quotation for approval</label>
              <label className="inline-flex items-center gap-2 font-bold cursor-pointer"><input type="checkbox" checked={caseForm.notifyCustomer} onChange={(e) => setCaseForm({ ...caseForm, notifyCustomer: e.target.checked })} /> Trigger WhatsApp/SMS notifier</label>
            </div>
            <button type="submit" className="min-h-[46px] w-full rounded-xl bg-trust-900 font-extrabold text-white cursor-pointer">Save Case Updates</button>
          </form>
        )}
      </NativeDialog>

      {/* Edit Pricing Plan Modal */}
      <NativeDialog open={Boolean(editingPlan)} onClose={() => setEditingPlan(null)} titleId="js-plan-edit-title" title="Edit Pricing Plan">
        {editingPlan && (
          <div className="space-y-3 text-xs">
            <input value={editingPlan.titleHi} onChange={(e) => setEditingPlan({ ...editingPlan, titleHi: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
            <input value={editingPlan.titleEn} onChange={(e) => setEditingPlan({ ...editingPlan, titleEn: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={editingPlan.minFee} onChange={(e) => setEditingPlan({ ...editingPlan, minFee: Number(e.target.value) })} className="min-h-[42px] rounded-xl border border-slate-300 px-3" />
              <input type="number" value={editingPlan.maxFee} onChange={(e) => setEditingPlan({ ...editingPlan, maxFee: Number(e.target.value) })} className="min-h-[42px] rounded-xl border border-slate-300 px-3" />
            </div>
            <input value={editingPlan.govtFeeNoteHi} onChange={(e) => setEditingPlan({ ...editingPlan, govtFeeNoteHi: e.target.value })} className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3" />
            <label className="inline-flex items-center gap-2 font-bold"><input type="checkbox" checked={editingPlan.isCustomQuote} onChange={(e) => setEditingPlan({ ...editingPlan, isCustomQuote: e.target.checked })} /> Custom quotation / mutually agreed</label>
            <button type="button" onClick={() => handleSavePlan(editingPlan)} className="min-h-[44px] w-full rounded-xl bg-seva-600 font-extrabold text-white cursor-pointer">Save Changes</button>
          </div>
        )}
      </NativeDialog>

      {/* Printable Invoice Receipt */}
      <NativeDialog open={Boolean(receipt)} onClose={() => setReceipt(null)} titleId="js-admin-receipt-title" title={receipt?.invoiceNo || 'Receipt'}>
        {receipt && (
          <div className="printable-invoice space-y-2 text-xs">
            <p className="text-base font-black text-trust-950">{brandName}</p>
            <p>Invoice: <strong className="font-mono">{receipt.invoiceNo}</strong> • Request: <strong className="font-mono">{receipt.requestId}</strong></p>
            <p>Customer: {receipt.customerName}</p>
            <p>Amount: <strong>₹{receipt.amount.toLocaleString('en-IN')}</strong> ({receipt.method.toUpperCase()} / {receipt.kind})</p>
            <p>Date: {new Date(receipt.createdAt).toLocaleString('en-IN')}</p>
            <button type="button" onClick={() => window.print()} className="no-print min-h-[44px] w-full rounded-xl bg-trust-900 font-extrabold text-white cursor-pointer">Print / Save PDF</button>
          </div>
        )}
      </NativeDialog>
    </div>
  );
}
