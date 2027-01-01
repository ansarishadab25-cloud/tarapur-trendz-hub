import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileUp,
  LogOut,
  MessageCircle,
  Phone,
  Printer,
  RefreshCw,
  RotateCcw,
  Star,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { buildWhatsAppUrl } from '../data/catalog';
import {
  fileToDataUrl,
  type AssistanceBootstrap,
  type AssistancePaymentRecord,
  type AssistanceRequestRecord,
  type AssistanceVisitReport,
} from '../data/assistanceCatalog';
import { BrandBadge } from '../components/BrandLogo';
import { NativeDialog } from '../components/NativeDialog';
import { PhoneOrGoogleAuth } from '../components/PhoneOrGoogleAuth';
import { AssistanceTracker } from '../components/AssistanceTracker';
import { AssistanceRequestForm } from '../components/AssistanceRequestForm';
import { UpiQrCode } from '../components/UpiQrCode';
import type { Lang, SiteSettings } from '../data/types';

interface CustomerPortalPageProps {
  lang: Lang;
  settings: SiteSettings;
  data: AssistanceBootstrap;
  onBackHome: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
  }
}

export function CustomerPortalPage({ lang, settings, data, onBackHome }: CustomerPortalPageProps) {
  const isHi = lang !== 'en';
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [requests, setRequests] = useState<AssistanceRequestRecord[]>([]);
  const [visits, setVisits] = useState<AssistanceVisitReport[]>([]);
  const [payments, setPayments] = useState<AssistancePaymentRecord[]>([]);
  const [upi, setUpi] = useState<{ upiId: string; merchantName: string }>({ upiId: '', merchantName: '' });
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const [newReqOpen, setNewReqOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<AssistanceRequestRecord | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [receiptTarget, setReceiptTarget] = useState<AssistancePaymentRecord | null>(null);
  const [reopenTarget, setReopenTarget] = useState<AssistanceRequestRecord | null>(null);
  const [reopenReason, setReopenReason] = useState('');
  const [fbTarget, setFbTarget] = useState<AssistanceRequestRecord | null>(null);
  const [fbForm, setFbForm] = useState({ rating: 5, comment: '' });

  const flash = (ok: boolean, text: string) => {
    setToast({ ok, text });
    window.setTimeout(() => setToast(null), 4500);
  };

  const authedFetch = useCallback(async (url: string, options: RequestInit = {}) => {
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new Error('Not signed in');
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

  const loadDashboard = useCallback(async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      const json = await authedFetch('/api/assistance/customer/me');
      setRequests(json.requests || []);
      setVisits(json.visitReports || []);
      setPayments(json.payments || []);
      setUpi(json.upi || { upiId: '', merchantName: '' });
      setRazorpayReady(Boolean(json.razorpayConfigured));
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [authedFetch]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        loadDashboard();
      } else {
        setRequests([]);
        setVisits([]);
        setPayments([]);
      }
    });
    return () => unsub();
  }, [loadDashboard]);

  const handleLinkByPhone = async () => {
    try {
      const res = await authedFetch('/api/assistance/customer/claim-by-phone', { method: 'POST' });
      flash(true, isHi ? `${res.linked} पुराने अनुरोध आपके खाते से जोड़े गए।` : `Linked ${res.linked} guest request(s) by verified mobile.`);
      await loadDashboard();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Phone OTP login required to link by phone.');
    }
  };

  const handleDownloadDoc = async (docId: string, fileName: string) => {
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) return;
      const resp = await fetch(`/api/assistance/documents/${encodeURIComponent(docId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        flash(false, isHi ? 'दस्तावेज डाउनलोड नहीं हो सका।' : 'Could not download document.');
        return;
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      flash(false, 'Download error.');
    }
  };

  const handleAddDoc = async (reqDocId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) || file.size > 600 * 1024) {
      flash(false, isHi ? 'केवल PDF/JPG/PNG और 600 KB से छोटी फाइल अपलोड करें।' : 'Only PDF/JPG/PNG under 600 KB allowed.');
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      await authedFetch(`/api/assistance/customer/requests/${encodeURIComponent(reqDocId)}/documents`, {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, dataUrl }),
      });
      flash(true, isHi ? 'अतिरिक्त दस्तावेज सुरक्षित अपलोड हो गया।' : 'Additional document uploaded privately.');
      await loadDashboard();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleQuotationDecision = async (reqDocId: string, decision: 'approved' | 'rejected') => {
    try {
      await authedFetch(`/api/assistance/customer/requests/${encodeURIComponent(reqDocId)}/quotation`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      flash(true, decision === 'approved' ? (isHi ? 'कोटेशन स्वीकृत किया गया।' : 'Quotation approved.') : (isHi ? 'कोटेशन अस्वीकार किया गया।' : 'Quotation rejected.'));
      await loadDashboard();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to update quotation.');
    }
  };

  const handleReopenSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reopenTarget) return;
    try {
      await authedFetch(`/api/assistance/customer/requests/${encodeURIComponent(reopenTarget.id)}/reopen`, {
        method: 'POST',
        body: JSON.stringify({ reason: reopenReason }),
      });
      flash(true, isHi ? 'अनुरोध पुनः खोल दिया गया है।' : 'Request reopened for follow-up.');
      setReopenTarget(null);
      setReopenReason('');
      await loadDashboard();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to reopen.');
    }
  };

  const handleFeedbackSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fbTarget) return;
    try {
      const resp = await fetch('/api/assistance/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: fbTarget.requestId,
          customerDisplayName: fbTarget.fullName.split(' ')[0] || 'Customer',
          area: fbTarget.block,
          rating: fbForm.rating,
          comment: fbForm.comment,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error);
      flash(true, isHi ? 'धन्यवाद! आपकी समीक्षा सत्यापन हेतु भेजी गई है।' : 'Feedback submitted for verification.');
      setFbTarget(null);
      setFbForm({ rating: 5, comment: '' });
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to send feedback.');
    }
  };

  const handleRazorpayPay = async () => {
    if (!payTarget) return;
    if (payAmount < 1) {
      flash(false, isHi ? 'कृपया सही भुगतान राशि लिखें।' : 'Enter a valid payment amount.');
      return;
    }
    try {
      const order = await authedFetch('/api/assistance/payments/razorpay/order', {
        method: 'POST',
        body: JSON.stringify({ requestDocId: payTarget.id, amount: payAmount }),
      });
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Failed to load Razorpay Checkout SDK.'));
          document.body.appendChild(s);
        });
      }
      const rzp = new window.Razorpay!({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: settings.brandName,
        description: `Jan Sahayata ${order.requestId}`,
        order_id: order.orderId,
        prefill: { name: payTarget.fullName, contact: payTarget.mobile },
        handler: async (response: Record<string, string>) => {
          try {
            const v = await authedFetch('/api/assistance/payments/razorpay/verify', {
              method: 'POST',
              body: JSON.stringify({ ...response, requestDocId: payTarget.id, amount: payAmount }),
            });
            flash(true, isHi ? `भुगतान सत्यापित! रसीद सं.: ${v.invoiceNo}` : `Payment verified! Receipt: ${v.invoiceNo}`);
            setPayTarget(null);
            await loadDashboard();
          } catch (err) {
            flash(false, err instanceof Error ? err.message : 'Verification failed.');
          }
        },
      });
      rzp.open();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Payment gateway not available.');
    }
  };

  return (
    <div className="min-h-dvh bg-[#f4f7fb] pb-12">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md no-print">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBackHome} className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{isHi ? 'होम' : 'Home'}</span>
            </button>
            <BrandBadge className="h-9 w-9" />
            <div>
              <p className="text-sm font-black text-trust-950">{isHi ? 'ग्राहक डैशबोर्ड' : 'Customer Dashboard'}</p>
              <p className="text-[11px] text-slate-600">{isHi ? 'जन समस्या समाधान सेवा' : 'Jan Sahayata Portal'}</p>
            </div>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{isHi ? 'लॉगआउट' : 'Sign Out'}</span>
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {toast && (
          <div role="status" className={`mb-4 flex items-center gap-2 rounded-xl border p-3 text-xs font-bold ${toast.ok ? 'border-emerald-300 bg-seva-50 text-seva-700' : 'border-red-300 bg-red-50 text-red-900'}`}>
            {toast.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" /> : <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />}
            <span>{toast.text}</span>
          </div>
        )}

        {!authReady ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            {isHi ? 'लोड हो रहा है...' : 'Loading session...'}
          </div>
        ) : !user ? (
          <PhoneOrGoogleAuth
            titleHi="ग्राहक लॉगिन"
            titleEn="Customer Login"
            subtitleHi="अपने अनुरोध ट्रैक करने, कोटेशन स्वीकृति, दस्तावेज डाउनलोड व रसीद देखने के लिए सत्यापित मोबाइल OTP या Google से लॉगिन करें।"
            subtitleEn="Sign in via verified mobile OTP or Google to track requests, approve quotations, upload/download private documents, and view receipts."
            isHi={isHi}
            onAuthenticated={() => loadDashboard()}
          />
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div>
                <p className="text-xs font-bold text-slate-600">{isHi ? 'सत्यापित ग्राहक खाता' : 'Verified Customer Account'}</p>
                <p className="text-sm font-extrabold text-trust-950">{user.phoneNumber || user.email || user.displayName}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {user.phoneNumber && (
                  <button type="button" onClick={handleLinkByPhone} className="min-h-[42px] rounded-xl border border-trust-700 bg-trust-50 px-3 text-xs font-bold text-trust-900 cursor-pointer">
                    {isHi ? 'पुराने अनुरोध जोड़ें' : 'Link Guest Requests'}
                  </button>
                )}
                <button type="button" onClick={loadDashboard} className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 cursor-pointer">
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isHi ? 'रिफ्रेश' : 'Refresh'}</span>
                </button>
                <button type="button" onClick={() => setNewReqOpen(true)} className="min-h-[42px] rounded-xl bg-seva-600 px-4 text-xs font-extrabold text-white hover:bg-seva-700 cursor-pointer">
                  {isHi ? '+ नया अनुरोध दर्ज करें' : '+ New Request'}
                </button>
              </div>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                {isHi ? 'आपके अनुरोध लोड हो रहे हैं...' : 'Loading your requests...'}
              </div>
            ) : requests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="text-sm font-bold text-trust-950">
                  {isHi ? 'इस खाते से अभी कोई अनुरोध जुड़ा नहीं है।' : 'No requests linked to this account yet.'}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {isHi
                    ? 'ऊपर "+ नया अनुरोध दर्ज करें" बटन दबाएं या यदि आपने मोबाइल OTP से लॉगिन किया है तो "पुराने अनुरोध जोड़ें" दबाएं।'
                    : 'Click "+ New Request" above, or if signed in via mobile OTP, click "Link Guest Requests".'}
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {requests.map((r) => {
                  const reqVisits = visits.filter((v) => v.requestDocId === r.id);
                  const reqPays = payments.filter((p) => p.requestDocId === r.id);
                  const totals = r.totals || { totalQuoted: r.quotedPrivateFee + r.quotedGovtFee, netPaid: r.paidAmount - r.refundedAmount, balanceDue: Math.max(0, r.quotedPrivateFee + r.quotedGovtFee - (r.paidAmount - r.refundedAmount)) };
                  return (
                    <article key={r.id} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                          <span className="font-mono text-sm font-black text-trust-900">{r.requestId}</span>
                          <h3 className="mt-1 text-base font-extrabold text-trust-950">{isHi ? r.serviceTitleHi : r.serviceTitleEn}</h3>
                          <p className="text-xs text-slate-600">
                            {r.village}{r.wardNumber ? `, Ward ${r.wardNumber}` : ''}, {r.block}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {r.assignedAgentPhone && (
                            <a href={`tel:${r.assignedAgentPhone}`} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-emerald-300 bg-seva-50 px-3 text-xs font-bold text-seva-700">
                              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{r.assignedAgentName || (isHi ? 'प्रतिनिधि कॉल' : 'Call Agent')}</span>
                            </a>
                          )}
                          <a href={buildWhatsAppUrl(data.config.serviceWhatsapp || settings.whatsappNumber, `नमस्ते, मेरी अनुरोध संख्या ${r.requestId} (${r.serviceTitleHi}) के बारे में अपडेट चाहिए।`)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-seva-600 px-3 text-xs font-bold text-white">
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>WhatsApp</span>
                          </a>
                          {['unresolved', 'closed', 'completed'].includes(r.status) && (
                            <button type="button" onClick={() => setReopenTarget(r)} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-950 cursor-pointer">
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{isHi ? 'पुनः खोलें' : 'Reopen'}</span>
                            </button>
                          )}
                          <button type="button" onClick={() => setFbTarget(r)} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 cursor-pointer">
                            <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                            <span>{isHi ? 'फीडबैक' : 'Feedback'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Tracker */}
                      <AssistanceTracker
                        statuses={data.statuses}
                        currentStatus={r.status}
                        officialStatusNote={r.officialStatusNote}
                        nextFollowUpDate={r.nextFollowUpDate}
                        timeline={r.timeline}
                        isHi={isHi}
                      />

                      {/* Quotation & Charges */}
                      <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                        <div className="space-y-1 text-xs">
                          <p className="font-extrabold text-trust-950">{isHi ? 'शुल्क विवरण एवं कोटेशन' : 'Charges & Quotation'}</p>
                          <p>{isHi ? 'निजी सहायता शुल्क: ' : 'Private assistance fee: '}<strong>₹{(r.quotedPrivateFee || 0).toLocaleString('en-IN')}</strong></p>
                          <p>{isHi ? 'सरकारी शुल्क (अलग): ' : 'Official govt fee (separate): '}<strong>₹{(r.quotedGovtFee || 0).toLocaleString('en-IN')}</strong></p>
                          <p className="text-seva-700">{isHi ? 'जमा राशि: ' : 'Paid: '}<strong>₹{totals.netPaid.toLocaleString('en-IN')}</strong> | {isHi ? 'शेष: ' : 'Balance: '}<strong>₹{totals.balanceDue.toLocaleString('en-IN')}</strong></p>
                          {r.quotationNote && <p className="text-slate-600">{r.quotationNote}</p>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                          {r.quotationStatus === 'pending' && (
                            <>
                              <button type="button" onClick={() => handleQuotationDecision(r.id, 'approved')} className="min-h-[42px] rounded-xl bg-seva-600 px-3.5 text-xs font-extrabold text-white cursor-pointer">
                                {isHi ? 'कोटेशन स्वीकार करें' : 'Approve Quotation'}
                              </button>
                              <button type="button" onClick={() => handleQuotationDecision(r.id, 'rejected')} className="min-h-[42px] rounded-xl border border-red-300 bg-red-50 px-3.5 text-xs font-bold text-red-900 cursor-pointer">
                                {isHi ? 'अस्वीकार करें' : 'Reject'}
                              </button>
                            </>
                          )}
                          {totals.balanceDue > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayTarget(r);
                                setPayAmount(totals.balanceDue);
                              }}
                              className="min-h-[42px] rounded-xl bg-trust-900 px-4 text-xs font-extrabold text-white cursor-pointer"
                            >
                              {isHi ? `भुगतान करें (₹${totals.balanceDue})` : `Pay ₹${totals.balanceDue}`}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Documents & Upload Additional */}
                      <div className="space-y-2 rounded-xl border border-slate-200 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-xs font-extrabold text-trust-950">{isHi ? 'दस्तावेज (प्राइवेट सुरक्षित)' : 'Private Documents'}</h4>
                          <label className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-trust-700 bg-trust-50 px-3 text-xs font-bold text-trust-900 cursor-pointer">
                            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{isHi ? 'अतिरिक्त दस्तावेज जोड़ें' : 'Upload Additional Doc'}</span>
                            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleAddDoc(r.id, e)} className="visually-hidden" />
                          </label>
                        </div>
                        {r.documentsMeta.length === 0 ? (
                          <p className="text-xs text-slate-600">{isHi ? 'कोई दस्तावेज अपलोड नहीं है।' : 'No documents uploaded yet.'}</p>
                        ) : (
                          <ul className="grid gap-2 sm:grid-cols-2">
                            {r.documentsMeta.map((d) => (
                              <li key={d.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                                <span className="truncate font-semibold">{d.fileName}</span>
                                <button type="button" onClick={() => handleDownloadDoc(d.id, d.fileName)} className="ml-2 inline-flex items-center gap-1 font-bold text-trust-700 hover:underline cursor-pointer">
                                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{isHi ? 'डाउनलोड' : 'Download'}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Field Visit Reports */}
                      {reqVisits.length > 0 && (
                        <div className="space-y-2 rounded-xl border border-emerald-200 bg-seva-50 p-3.5">
                          <h4 className="text-xs font-extrabold text-seva-700">{isHi ? 'फील्ड विजिट रिपोर्ट' : 'Field Visit Reports'}</h4>
                          {reqVisits.map((v) => (
                            <div key={v.id} className="rounded-lg border border-emerald-100 bg-white p-2.5 text-xs">
                              <p className="font-bold text-trust-950">{v.agentName} • <span className="font-normal text-slate-600">{new Date(v.createdAt).toLocaleString(isHi ? 'hi-IN' : 'en-IN')}</span></p>
                              <p className="mt-1 text-slate-700">{v.summary}</p>
                              {v.docsCollected && <p className="mt-1 font-semibold text-seva-700">✓ {isHi ? 'दस्तावेज प्राप्त किए गए' : 'Documents collected'}</p>}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Receipts */}
                      {reqPays.length > 0 && (
                        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                          <h4 className="text-xs font-extrabold text-trust-950">{isHi ? 'भुगतान इतिहास एवं रसीदें' : 'Payments & Receipts'}</h4>
                          <div className="space-y-1.5">
                            {reqPays.map((p) => (
                              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                                <span>
                                  <strong className="font-mono">{p.invoiceNo}</strong> • ₹{p.amount.toLocaleString('en-IN')} ({p.method.toUpperCase()} {p.kind === 'refund' ? 'REFUND' : ''})
                                </span>
                                <button type="button" onClick={() => setReceiptTarget(p)} className="inline-flex items-center gap-1 font-bold text-trust-700 hover:underline cursor-pointer">
                                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{isHi ? 'रसीद देखें / PDF' : 'Receipt / PDF'}</span>
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* New Request Dialog */}
      <NativeDialog open={newReqOpen} onClose={() => setNewReqOpen(false)} titleId="js-cust-newreq-title" title={isHi ? 'नया अनुरोध दर्ज करें' : 'Submit New Request'} wide>
        <AssistanceRequestForm
          categories={data.categories}
          services={data.services}
          disclaimerHi={data.config.disclaimerHi}
          disclaimerEn={data.config.disclaimerEn}
          isHi={isHi}
          onSuccess={() => loadDashboard()}
        />
      </NativeDialog>

      {/* Payment Dialog (Real UPI QR + Real Razorpay only if configured) */}
      <NativeDialog open={Boolean(payTarget)} onClose={() => setPayTarget(null)} titleId="js-cust-pay-title" title={isHi ? `भुगतान (${payTarget?.requestId || ''})` : `Pay (${payTarget?.requestId || ''})`}>
        {payTarget && (
          <div className="space-y-4">
            <div>
              <label htmlFor="pay-amt" className="mb-1 block text-xs font-bold">{isHi ? 'राशि (₹)' : 'Amount (₹)'}</label>
              <input id="pay-amt" type="number" min={1} max={200000} value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3" />
            </div>
            <UpiQrCode upiId={upi.upiId} merchantName={upi.merchantName} amount={payAmount} note={`TPS ${payTarget.requestId}`} isHi={isHi} />
            {razorpayReady ? (
              <button type="button" onClick={handleRazorpayPay} className="min-h-[48px] w-full rounded-xl bg-seva-600 text-sm font-extrabold text-white hover:bg-seva-700 cursor-pointer">
                {isHi ? `Razorpay से ऑनलाइन भुगतान (₹${payAmount})` : `Pay Online via Razorpay (₹${payAmount})`}
              </button>
            ) : (
              <p className="rounded-xl bg-slate-100 p-3 text-[11px] text-slate-700">
                {isHi
                  ? 'ऑनलाइन गेटवे (Razorpay) अभी सर्वर पर कॉन्फ़िगर नहीं है — कोई नकली भुगतान नहीं दिखाया जाता। ऊपर UPI QR या नकद से भुगतान कर रसीद दर्ज करवाएं।'
                  : 'Razorpay gateway keys are not configured on this server (transactions are never simulated). Pay via UPI QR above or cash and let admin record your receipt.'}
              </p>
            )}
          </div>
        )}
      </NativeDialog>

      {/* Printable Invoice Receipt */}
      <NativeDialog open={Boolean(receiptTarget)} onClose={() => setReceiptTarget(null)} titleId="js-cust-receipt-title" title={receiptTarget?.invoiceNo || 'Receipt'}>
        {receiptTarget && (
          <div className="printable-invoice space-y-3 text-xs">
            <div className="border-b border-slate-200 pb-2">
              <p className="text-base font-black text-trust-950">{settings.brandName}</p>
              <p className="text-slate-600">{isHi ? 'निजी जन सहायता एवं दस्तावेज सेवा रसीद' : 'Private Assistance & Documentation Receipt'}</p>
            </div>
            <div className="space-y-1">
              <p><strong>{isHi ? 'रसीद संख्या:' : 'Invoice No:'}</strong> <span className="font-mono">{receiptTarget.invoiceNo}</span></p>
              <p><strong>{isHi ? 'अनुरोध आईडी:' : 'Request ID:'}</strong> <span className="font-mono">{receiptTarget.requestId}</span></p>
              <p><strong>{isHi ? 'ग्राहक:' : 'Customer:'}</strong> {receiptTarget.customerName}</p>
              <p><strong>{isHi ? 'राशि:' : 'Amount:'}</strong> ₹{receiptTarget.amount.toLocaleString('en-IN')} ({receiptTarget.kind.toUpperCase()})</p>
              <p><strong>{isHi ? 'माध्यम:' : 'Method:'}</strong> {receiptTarget.method.toUpperCase()}</p>
              {receiptTarget.reference && <p><strong>UTR / Ref:</strong> {receiptTarget.reference}</p>}
              <p><strong>{isHi ? 'दिनांक:' : 'Date:'}</strong> {new Date(receiptTarget.createdAt).toLocaleString(isHi ? 'hi-IN' : 'en-IN')}</p>
            </div>
            <p className="rounded-lg bg-amber-50 p-2 text-[10px] text-amber-950">{isHi ? data.config.disclaimerHi : data.config.disclaimerEn}</p>
            <button type="button" onClick={() => window.print()} className="no-print min-h-[44px] w-full rounded-xl bg-trust-900 text-xs font-extrabold text-white cursor-pointer">
              {isHi ? 'प्रिंट / PDF सेव करें' : 'Print / Save PDF'}
            </button>
          </div>
        )}
      </NativeDialog>

      {/* Reopen Dialog */}
      <NativeDialog open={Boolean(reopenTarget)} onClose={() => setReopenTarget(null)} titleId="js-cust-reopen-title" title={isHi ? 'अनुरोध पुनः खोलें' : 'Reopen Request'}>
        <form onSubmit={handleReopenSubmit} className="space-y-3">
          <label htmlFor="reopen-why" className="block text-xs font-bold">{isHi ? 'पुनः खोलने का कारण *' : 'Reason for reopening *'}</label>
          <textarea id="reopen-why" required minLength={5} maxLength={400} rows={3} value={reopenReason} onChange={(e) => setReopenReason(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          <button type="submit" className="min-h-[46px] w-full rounded-xl bg-amber-600 text-sm font-extrabold text-white cursor-pointer">
            {isHi ? 'पुनः खोलने हेतु भेजें' : 'Reopen Request'}
          </button>
        </form>
      </NativeDialog>

      {/* Feedback Dialog */}
      <NativeDialog open={Boolean(fbTarget)} onClose={() => setFbTarget(null)} titleId="js-cust-fb-title" title={isHi ? 'फीडबैक दर्ज करें' : 'Submit Feedback'}>
        <form onSubmit={handleFeedbackSubmit} className="space-y-3">
          <div>
            <label htmlFor="fb-rat" className="mb-1 block text-xs font-bold">{isHi ? 'रेटिंग' : 'Rating'}</label>
            <select id="fb-rat" value={fbForm.rating} onChange={(e) => setFbForm({ ...fbForm, rating: Number(e.target.value) })} className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3">
              <option value={5}>5 ★</option>
              <option value={4}>4 ★</option>
              <option value={3}>3 ★</option>
              <option value={2}>2 ★</option>
              <option value={1}>1 ★</option>
            </select>
          </div>
          <div>
            <label htmlFor="fb-cmt" className="mb-1 block text-xs font-bold">{isHi ? 'आपका अनुभव *' : 'Comment *'}</label>
            <textarea id="fb-cmt" required minLength={10} maxLength={500} rows={3} value={fbForm.comment} onChange={(e) => setFbForm({ ...fbForm, comment: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <button type="submit" className="min-h-[46px] w-full rounded-xl bg-seva-600 text-sm font-extrabold text-white cursor-pointer">
            {isHi ? 'फीडबैक भेजें' : 'Submit Feedback'}
          </button>
        </form>
      </NativeDialog>
    </div>
  );
}
