import { CheckCircle2, Circle, AlertTriangle, Clock, ShieldAlert } from 'lucide-react';
import {
  ASSISTANCE_STATUS_BADGE,
  type AssistanceStatusDef,
  type AssistanceStatusId,
  type AssistanceTimelineEntry,
} from '../data/assistanceCatalog';

interface AssistanceTrackerProps {
  statuses: AssistanceStatusDef[];
  currentStatus: AssistanceStatusId;
  officialStatusNote?: string;
  officialAppNumberMasked?: string;
  nextFollowUpDate?: string;
  timeline?: AssistanceTimelineEntry[];
  isHi: boolean;
}

export function AssistanceTracker({
  statuses,
  currentStatus,
  officialStatusNote,
  officialAppNumberMasked,
  nextFollowUpDate,
  timeline = [],
  isHi,
}: AssistanceTrackerProps) {
  const currentDef = statuses.find((s) => s.id === currentStatus) || statuses[0];
  const currentStep = currentDef?.step || 1;
  const reachedIds = new Set<string>(timeline.map((t) => t.status));
  reachedIds.add(currentStatus);

  const badgeTone = ASSISTANCE_STATUS_BADGE[currentDef?.tone || 'blue'] || ASSISTANCE_STATUS_BADGE.blue;

  return (
    <div className="space-y-4">
      {/* Side-by-side separation: Internal Service Progress vs Official Govt Status */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-blue-200 bg-trust-50 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-trust-700">
            {isHi ? 'निजी सेवा प्रगति (Internal)' : 'Internal Service Progress'}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${badgeTone}`}>
              {isHi ? currentDef?.labelHi : currentDef?.labelEn}
            </span>
          </div>
          {nextFollowUpDate && (
            <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
              <Clock className="h-3.5 w-3.5 text-trust-700" aria-hidden="true" />
              <span>
                {isHi ? `अगला फॉलोअप: ${nextFollowUpDate}` : `Next follow-up: ${nextFollowUpDate}`}
              </span>
            </p>
          )}
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
          <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-amber-900">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isHi ? 'सरकारी विभागीय स्थिति (Official Govt)' : 'Official Government Status'}</span>
          </p>
          <p className="mt-1.5 text-xs font-semibold text-amber-950 leading-relaxed">
            {officialStatusNote
              ? officialStatusNote
              : isHi
              ? 'अभी कोई आधिकारिक विभागीय अपडेट दर्ज नहीं है। अंतिम निर्णय संबंधित विभाग के अधिकार क्षेत्र में है।'
              : 'No official departmental update recorded yet. Final decisions rest solely with the government department.'}
          </p>
          {officialAppNumberMasked && (
            <p className="mt-1 font-mono text-[11px] text-amber-900">
              {isHi ? 'आवेदन सं.: ' : 'App No.: '}
              {officialAppNumberMasked}
            </p>
          )}
        </div>
      </div>

      {/* 12-Step Progress Timeline */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wide text-trust-950">
          {isHi ? 'प्रगति समयरेखा (12 चरण)' : '12-Stage Progress Timeline'}
        </h4>
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label={isHi ? 'अनुरोध प्रगति चरण' : 'Request progress stages'}>
          {statuses.map((st) => {
            const isCurrent = st.id === currentStatus;
            const isDone = !isCurrent && (reachedIds.has(st.id) || (currentStatus !== 'unresolved' && currentStep <= 10 && st.step < currentStep));
            const isAlert = isCurrent && (st.id === 'additional_docs_required' || st.id === 'unresolved');
            return (
              <li
                key={st.id}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition ${
                  isCurrent
                    ? isAlert
                      ? 'border-red-300 bg-red-50 font-extrabold text-red-900'
                      : 'border-trust-700 bg-trust-50 font-extrabold text-trust-950'
                    : isDone
                    ? 'border-emerald-200 bg-seva-50 font-semibold text-seva-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                {isAlert ? (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                ) : isDone ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-seva-600" aria-hidden="true" />
                ) : isCurrent ? (
                  <Clock className="h-4 w-4 shrink-0 text-trust-700" aria-hidden="true" />
                ) : (
                  <Circle className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                )}
                <span className="leading-snug">
                  <span className="mr-1 font-mono text-[10px] opacity-70">{st.step}.</span>
                  {isHi ? st.labelHi : st.labelEn}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Detailed Update History */}
      {timeline.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <h4 className="mb-2 text-xs font-extrabold text-trust-950">
            {isHi ? 'प्रगति इतिहास' : 'Progress History'}
          </h4>
          <ul className="space-y-2">
            {[...timeline].reverse().map((entry, idx) => (
              <li key={`${entry.at}-${idx}`} className="border-l-2 border-trust-700 pl-3 text-xs">
                <p className="font-semibold text-slate-900">{entry.note}</p>
                <p className="text-[11px] text-slate-600">
                  {new Date(entry.at).toLocaleString(isHi ? 'hi-IN' : 'en-IN')}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
