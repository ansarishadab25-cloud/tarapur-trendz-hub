import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileUp,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  fileToDataUrl,
  type AssistanceBootstrap,
  type AssistanceRequestRecord,
  type AssistanceStaffRecord,
  type AssistanceStatusId,
  type AssistanceVisitReport,
} from '../data/assistanceCatalog';
import { BrandBadge } from '../components/BrandLogo';
import { NativeDialog } from '../components/NativeDialog';
import { PhoneOrGoogleAuth } from '../components/PhoneOrGoogleAuth';
import type { Lang } from '../data/types';

interface AgentPortalPageProps {
  lang: Lang;
  data: AssistanceBootstrap;
  onBackHome: () => void;
}

export function AgentPortalPage({ lang, data, onBackHome }: AgentPortalPageProps) {
  const isHi = lang !== 'en';
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [staff, setStaff] = useState<AssistanceStaffRecord | null>(null);
  const [requests, setRequests] = useState<AssistanceRequestRecord[]>([]);
  const [visitReports, setVisitReports] = useState<AssistanceVisitReport[]>([]);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const [activeTask, setActiveTask] = useState<AssistanceRequestRecord | null>(null);
  const [summary, setSummary] = useState('');
  const [status, setStatus] = useState<AssistanceStatusId>('followup_in_progress');
  const [officialNote, setOfficialNote] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [visitScheduledAt, setVisitScheduledAt] = useState('');
  const [docsCollected, setDocsCollected] = useState(false);
  const [travelExpense, setTravelExpense] = useState(0);
  const [photoConsent, setPhotoConsent] = useState(false);
  const [uploads, setUploads] = useState<{ fileName: string; dataUrl: string; kind: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const flash = (ok: boolean, text: string) => {
    setToast({ ok, text });
    window.setTimeout(() => setToast(null), 4000);
  };

  const loadAgentTasks = useCallback(async () => {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return;
    setError('');
    try {
      const resp = await fetch('/api/assistance/agent/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await resp.json();
      if (!resp.ok) {
        setStaff(null);
        setError(json.error || 'Not authorized as field agent.');
        return;
      }
      setStaff(json.staff);
      setRequests(json.requests || []);
      setVisitReports(json.visitReports || []);
    } catch {
      setError('Unable to load assigned tasks.');
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) loadAgentTasks();
      else {
        setStaff(null);
        setRequests([]);
      }
    });
    return () => unsub();
  }, [loadAgentTasks]);

  const handleDownloadDoc = async (docId: string, fileName: string) => {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return;
    const resp = await fetch(`/api/assistance/documents/${encodeURIComponent(docId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) {
      flash(false, 'Document download failed.');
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
  };

  const handlePhotoUpload = async (kind: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) || file.size > 600 * 1024) {
      flash(false, isHi ? 'PDF/JPG/PNG (अधिकतम 600 KB) चुनें।' : 'Choose PDF/JPG/PNG under 600 KB.');
      return;
    }
    const dataUrl = await fileToDataUrl(file);
    setUploads((prev) => [...prev.slice(0, 2), { fileName: file.name, dataUrl, kind }]);
  };

  const handleSubmitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeTask) return;
    setSubmitting(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const resp = await fetch(`/api/assistance/agent/requests/${encodeURIComponent(activeTask.id)}/visit-report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          summary,
          status,
          officialStatusNote: officialNote,
          nextFollowUpDate,
          visitScheduledAt,
          docsCollected,
          travelExpense,
          photoConsent,
          documents: uploads,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Could not submit report.');
      flash(true, isHi ? 'फील्ड विजिट रिपोर्ट सफलतापूर्वक जमा हुई!' : 'Visit report saved successfully!');
      setActiveTask(null);
      setSummary('');
      setUploads([]);
      setPhotoConsent(false);
      setTravelExpense(0);
      await loadAgentTasks();
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Submit failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const todaysTasks = requests.filter(
    (r) => (r.visitScheduledAt || '').startsWith(today) || (r.nextFollowUpDate || '') === today
  );

  return (
    <div className="min-h-dvh bg-[#f4f7fb] pb-12">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={onBackHome} className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold cursor-pointer">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{isHi ? 'होम' : 'Home'}</span>
            </button>
            <BrandBadge className="h-9 w-9" />
            <div>
              <p className="text-sm font-black text-trust-950">{isHi ? 'फील्ड एजेंट पोर्टल' : 'Field Agent Panel'}</p>
              <p className="text-[11px] text-slate-600">{staff?.name || (isHi ? 'प्रतिनिधि डैशबोर्ड' : 'Agent Dashboard')}</p>
            </div>
          </div>
          {user && (
            <button type="button" onClick={() => signOut(auth)} className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold cursor-pointer">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{isHi ? 'लॉगआउट' : 'Exit'}</span>
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6 space-y-5">
        {toast && (
          <div role="status" className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-bold ${toast.ok ? 'border-emerald-300 bg-seva-50 text-seva-700' : 'border-red-300 bg-red-50 text-red-900'}`}>
            {toast.ok ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <AlertCircle className="h-4 w-4" aria-hidden="true" />}
            <span>{toast.text}</span>
          </div>
        )}

        {!authReady ? (
          <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-600">{isHi ? 'लोड हो रहा है...' : 'Loading...'}</div>
        ) : !user ? (
          <PhoneOrGoogleAuth
            titleHi="फील्ड एजेंट लॉगिन"
            titleEn="Field Agent Login"
            subtitleHi="एडमिन द्वारा जोड़े गए मोबाइल नंबर (OTP) या Google ईमेल से लॉगिन करें।"
            subtitleEn="Sign in using the Google email or phone number authorized by the Admin."
            isHi={isHi}
            onAuthenticated={() => loadAgentTasks()}
          />
        ) : error ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-900">
            <p className="font-bold">{error}</p>
            <p className="mt-1 text-xs">{isHi ? 'एडमिन पैनल → Jan Sahayata → Staff में अपना ईमेल/मोबाइल जुड़वाएं।' : 'Ask Admin to add your email/phone under Admin → Jan Sahayata → Staff.'}</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-blue-200 bg-white p-4">
                <p className="text-xs font-bold text-slate-600">{isHi ? 'आज के कार्य' : "Today's Tasks"}</p>
                <p className="mt-1 text-2xl font-black text-trust-900">{todaysTasks.length}</p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-white p-4">
                <p className="text-xs font-bold text-slate-600">{isHi ? 'कुल सौंपे गए केस' : 'Assigned Cases'}</p>
                <p className="mt-1 text-2xl font-black text-seva-700">{requests.length}</p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-trust-950">{isHi ? 'सौंपे गए ग्राहक अनुरोध' : 'Assigned Customer Requests'}</h2>
              <button type="button" onClick={loadAgentTasks} className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold cursor-pointer">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isHi ? 'रिफ्रेश' : 'Refresh'}</span>
              </button>
            </div>

            {requests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                {isHi ? 'अभी आपको कोई अनुरोध नहीं सौंपा गया है।' : 'No cases assigned to you right now.'}
              </div>
            ) : (
              <div className="space-y-4">
                {requests.map((r) => (
                  <article key={r.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-black text-trust-900">{r.requestId}</span>
                        <h3 className="text-sm font-extrabold text-trust-950">{isHi ? r.serviceTitleHi : r.serviceTitleEn}</h3>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-700">
                          <MapPin className="h-3.5 w-3.5 text-seva-600" aria-hidden="true" />
                          <span>{r.fullName} • {r.village}{r.wardNumber ? `, W-${r.wardNumber}` : ''}, {r.block}</span>
                        </p>
                      </div>
                      <a href={`tel:${r.mobile}`} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-seva-600 px-3 text-xs font-extrabold text-white">
                        <Phone className="h-4 w-4" aria-hidden="true" />
                        <span>{r.mobile}</span>
                      </a>
                    </div>
                    <p className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700">{r.description}</p>
                    {r.nextFollowUpDate && (
                      <p className="inline-flex items-center gap-1 text-xs font-bold text-amber-900">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isHi ? `अगला फॉलोअप: ${r.nextFollowUpDate}` : `Follow-up: ${r.nextFollowUpDate}`}</span>
                      </p>
                    )}
                    {r.documentsMeta.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {r.documentsMeta.map((d) => (
                          <button key={d.id} type="button" onClick={() => handleDownloadDoc(d.id, d.fileName)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-trust-700 cursor-pointer">
                            <Download className="h-3 w-3" aria-hidden="true" />
                            <span>{d.fileName}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTask(r);
                        setStatus(r.status);
                        setOfficialNote(r.officialStatusNote || '');
                        setNextFollowUpDate(r.nextFollowUpDate || '');
                        setVisitScheduledAt(r.visitScheduledAt || '');
                      }}
                      className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-trust-900 text-xs font-extrabold text-white hover:bg-trust-800 cursor-pointer"
                    >
                      <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                      <span>{isHi ? 'विजिट रिपोर्ट / अपडेट / खर्च दर्ज करें' : 'Submit Visit Report / Update / Expense'}</span>
                    </button>
                  </article>
                ))}
              </div>
            )}

            {visitReports.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <h3 className="mb-2 text-sm font-extrabold text-trust-950">{isHi ? 'हालिया रिपोर्ट इतिहास' : 'Recent Visit Reports'}</h3>
                <ul className="space-y-2 text-xs">
                  {visitReports.slice(0, 10).map((v) => (
                    <li key={v.id} className="rounded-lg bg-slate-50 p-2.5">
                      <span className="font-mono font-bold text-trust-900">{v.requestId}</span> • {v.summary}
                      {v.travelExpense ? <span className="ml-2 font-bold text-amber-900">(₹{v.travelExpense} travel)</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </main>

      <NativeDialog open={Boolean(activeTask)} onClose={() => setActiveTask(null)} titleId="js-agent-report-title" title={activeTask ? `${activeTask.requestId} — ${isHi ? 'फील्ड रिपोर्ट' : 'Visit Report'}` : ''} wide>
        <form onSubmit={handleSubmitReport} className="space-y-3 text-xs">
          <div>
            <label htmlFor="ag-status" className="mb-1 block font-bold">{isHi ? 'आंतरिक स्थिति अपडेट' : 'Internal Status'}</label>
            <select id="ag-status" value={status} onChange={(e) => setStatus(e.target.value as AssistanceStatusId)} className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3">
              {data.statuses.map((s) => (
                <option key={s.id} value={s.id}>{isHi ? s.labelHi : s.labelEn}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ag-summary" className="mb-1 block font-bold">{isHi ? 'विजिट / कार्य रिपोर्ट *' : 'Visit / Task Report *'}</label>
            <textarea id="ag-summary" required minLength={5} maxLength={1500} rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <div>
            <label htmlFor="ag-official" className="mb-1 block font-bold">{isHi ? 'सरकारी कार्यालय / विभागीय टिप्पणी' : 'Official Govt Department Note'}</label>
            <input id="ag-official" maxLength={300} value={officialNote} onChange={(e) => setOfficialNote(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="ag-visit" className="mb-1 block font-bold">{isHi ? 'अगली विजिट तिथि' : 'Visit Date'}</label>
              <input id="ag-visit" type="date" value={visitScheduledAt.slice(0, 10)} onChange={(e) => setVisitScheduledAt(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3" />
            </div>
            <div>
              <label htmlFor="ag-follow" className="mb-1 block font-bold">{isHi ? 'अगला फॉलोअप' : 'Next Follow-up'}</label>
              <input id="ag-follow" type="date" value={nextFollowUpDate} onChange={(e) => setNextFollowUpDate(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3" />
            </div>
            <div>
              <label htmlFor="ag-exp" className="mb-1 block font-bold">{isHi ? 'यात्रा खर्च (₹)' : 'Travel Expense (₹)'}</label>
              <input id="ag-exp" type="number" min={0} max={50000} value={travelExpense} onChange={(e) => setTravelExpense(Number(e.target.value))} className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3" />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
            <input type="checkbox" checked={docsCollected} onChange={(e) => setDocsCollected(e.target.checked)} className="h-4 w-4 accent-seva-600" />
            <span>{isHi ? 'दस्तावेज एकत्र कर लिए गए (Confirmed)' : 'Documents collected confirmation'}</span>
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-400 bg-slate-50 px-3 font-bold cursor-pointer">
              <FileUp className="h-4 w-4 text-trust-700" aria-hidden="true" />
              <span>{isHi ? 'फोटो अपलोड (सहमति सहित)' : 'Upload Field Photo'}</span>
              <input type="file" accept=".jpg,.jpeg,.png" onChange={(e) => handlePhotoUpload('field_visit_photo', e)} className="visually-hidden" />
            </label>
            <label className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-400 bg-slate-50 px-3 font-bold cursor-pointer">
              <FileUp className="h-4 w-4 text-seva-600" aria-hidden="true" />
              <span>{isHi ? 'आवेदन रसीद अपलोड' : 'Upload Receipt (PDF/IMG)'}</span>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handlePhotoUpload('office_receipt', e)} className="visually-hidden" />
            </label>
          </div>
          {uploads.length > 0 && (
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5">
              <p className="font-bold">{uploads.map((u) => u.fileName).join(', ')}</p>
              <label className="inline-flex items-start gap-2 font-bold text-amber-950 cursor-pointer">
                <input type="checkbox" required checked={photoConsent} onChange={(e) => setPhotoConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-seva-600" />
                <span>{isHi ? 'ग्राहक की सहमति से फोटो/रसीद अपलोड की जा रही है।' : 'I confirm customer consent was obtained for these photos/receipts.'}</span>
              </label>
            </div>
          )}
          <button type="submit" disabled={submitting} className="min-h-[48px] w-full rounded-xl bg-seva-600 text-sm font-extrabold text-white hover:bg-seva-700 disabled:opacity-60 cursor-pointer">
            {submitting ? (isHi ? 'सेव हो रहा है...' : 'Saving...') : isHi ? 'रिपोर्ट जमा करें' : 'Submit Report'}
          </button>
        </form>
      </NativeDialog>
    </div>
  );
}
