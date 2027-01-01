import { accountFeatures } from '../data/accountFeatures';
import type { Lang, PartnerLink } from '../data/types';

const labels = {
  en: {
    features: 'Features', eligibility: 'Eligibility', documents: 'Documents',
    empty: 'Not specified in the catalogue.',
    notice: 'These catalogue terms have not been independently verified.',
  },
  hi: {
    features: 'विशेषताएँ', eligibility: 'पात्रता', documents: 'दस्तावेज़',
    empty: 'कैटलॉग में जानकारी उपलब्ध नहीं है।',
    notice: 'कैटलॉग की इन शर्तों की स्वतंत्र पुष्टि नहीं हुई है।',
  },
  hinglish: {
    features: 'Features', eligibility: 'Eligibility', documents: 'Documents',
    empty: 'Catalogue mein jaankari nahi di gayi hai.',
    notice: 'Catalogue ki in sharton ki independent verification nahi hui hai.',
  },
};

function unique(lines: string[] = []) {
  return [...new Set(lines.map((line) => line?.trim()).filter(Boolean))];
}

// The seed duplicates this generic Hindi template across unrelated products.
const genericAge = /^आयु\s*18\s*[-–—]\s*65\s*वर्ष\s*\(नियमानुसार\)$/;
const documentTerm = /\b(?:aadha+r|pan|proof|statements?|slips?|photos?|id|rc|policy|passport|bill|cert(?:ificate)?|record|form|ration card|mandate|copy|documents?)\b|आधार|पैन|प्रमाण|फोटो|कॉपी|पत्र|पॉलिसी|खतौनी|बिल|राशन|दस्तावेज़?/i;

export function ServiceDetails({ service, lang }: { service: PartnerLink; lang: Lang }) {
  const copy = labels[lang];
  const hindi = lang === 'hi';
  const account = service.category === 'savings' ? accountFeatures[service.id] : undefined;
  const features = account ? [hindi ? account.hi : account.en] : unique([
    (hindi && service.descriptionHi) || service.descriptionEn,
    (hindi && service.badgeHi) || service.badgeEn,
    (hindi && service.highlightHi) || service.highlightEn,
  ]);

  const hiItems = unique(service.eligibilityHi);
  const hasSpecificHindi = hiItems.length > 0 && !hiItems.some((line) => genericAge.test(line));
  const english = unique(service.eligibilityEn);
  const useHindi = hasSpecificHindi && (hindi || !english.length);
  const details = useHindi ? hiItems : english;
  const documents: string[] = [];
  const eligibility: string[] = [];
  for (const line of details) {
    // Keep compound source entries together so qualifiers retain their meaning.
    if (documentTerm.test(line)) documents.push(line);
    else if (/^(No branch visit|FD-backed instant approval)$/i.test(line)) {
      if (!features.includes(line)) features.push(line);
    }
    else eligibility.push(line);
  }

  const groups = [
    { title: copy.features, items: features, language: undefined },
    { title: copy.eligibility, items: eligibility, language: useHindi ? 'hi' : 'en' },
    { title: copy.documents, items: documents, language: useHindi ? 'hi' : 'en' },
  ];
  return (
    <div className="space-y-4 text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere]">
      <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">{copy.notice}</p>
      {groups.map(({ title, items, language }) => (
        <section key={title}>
          <h2 className="mb-1 font-extrabold text-trust-950">{title}</h2>
          {items.length ? (
            <ul lang={language} className="list-disc space-y-1 pl-5 marker:text-trust-700">
              {items.map((line) => <li key={line}>{line}</li>)}
            </ul>
          ) : <p className="text-slate-600">{copy.empty}</p>}
          {account && title === copy.features && (
            <p className="mt-2 text-xs text-slate-600">
              {hindi ? 'विशेषताओं का स्रोत' : 'Feature source'} · <a className="underline" target="_blank" rel="noopener noreferrer"
                href={`https://gromo.in/customer/savings-account/${account.listing}`}>GroMo</a>
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
