import crypto from 'node:crypto';
import express from 'express';
import {
  ASSISTANCE_CATEGORIES,
  ASSISTANCE_FAQS,
  ASSISTANCE_SERVICE_AREAS,
  ASSISTANCE_STATUSES,
  DEFAULT_ASSISTANCE_CONFIG,
  DEFAULT_ASSISTANCE_SERVICES,
  DEFAULT_PRICING_PLANS,
  LEGAL_CONTENT,
} from './assistanceSeed.js';

const VALID_STATUS_IDS = new Set(ASSISTANCE_STATUSES.map((s) => s.id));
const VALID_CAT_IDS = new Set(ASSISTANCE_CATEGORIES.map((c) => c.id));
const VALID_DOC_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const MAX_DOC_BYTES = 600 * 1024; // 600 KB per file to fit safely inside Firestore private doc storage
const MAX_DOCS_PER_REQUEST = 12;
const MAX_TIMELINE_ENTRIES = 80;
const MAX_INTERNAL_NOTES = 80;
const MAX_TRAVEL_EXPENSE = 50000;
const MAX_FEE_AMOUNT = 500000;
const AGENT_SETTABLE_STATUSES = new Set([
  'document_check',
  'additional_docs_required',
  'agent_assigned',
  'field_visit_scheduled',
  'submitted_to_office',
  'awaiting_department',
  'followup_in_progress',
]);

function mimeToExt(mime) {
  if (mime === 'application/pdf') return 'pdf';
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/png') return 'png';
  return 'bin';
}

function sanitizeText(val, maxLen = 200) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function normalizePhone(val) {
  const digits = String(val || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

function isValidIndianMobile(val) {
  const d = normalizePhone(val);
  return /^[6-9]\d{9}$/.test(d);
}

function maskPhone(val) {
  const d = normalizePhone(val);
  if (d.length < 10) return '******';
  return `${d.slice(0, 2)}XXXXXX${d.slice(-2)}`;
}

function maskSensitiveIds(text) {
  if (typeof text !== 'string') return '';
  return text
    // Mask emails
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email hidden]')
    // Mask 12-digit Aadhaar-like numbers (with optional spaces/hyphens)
    .replace(/\b(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})\b/g, 'XXXX-XXXX-$3')
    // Mask 10-char PAN numbers
    .replace(/\b([A-Z]{5})(\d{4})([A-Z])\b/gi, 'XXXXX$2$3')
    // Mask flexible Indian mobile numbers (+91 / 0 / spaces / hyphens)
    .replace(/(?:\+?91[\s-]?)?0?([6-9]\d{2})[\s-]?(\d{3})[\s-]?(\d{4})\b/g, (_m, _a, _b, tail) => `XXXXXX${tail.slice(-2)}`);
}

function isValidDocId(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
}

function csvCell(val) {
  let s = String(val ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function safeFileName(name, fallbackExt) {
  const base = sanitizeText(name || 'document', 100)
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '.');
  const stem = base.replace(/\.[^.]+$/, '') || 'document';
  return `${stem.slice(0, 60)}.${fallbackExt}`;
}

function validateBase64Document(dataUrl, fileName) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return { error: 'Invalid file encoding.' };
  }
  const match = dataUrl.match(/^data:(application\/pdf|image\/jpeg|image\/png);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return { error: 'Only PDF, JPG, and PNG documents are allowed.' };
  }
  const mimeType = match[1];
  if (!VALID_DOC_MIMES.has(mimeType)) return { error: 'Unsupported document MIME type.' };
  let buf;
  try {
    buf = Buffer.from(match[2], 'base64');
  } catch {
    return { error: 'Corrupted base64 file data.' };
  }
  if (!buf.length || buf.length > MAX_DOC_BYTES) {
    return { error: 'Each file must be under 600 KB (compress large scans before upload).' };
  }
  // Magic-byte signature verification
  const isPdf = buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
  const isJpg = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng =
    buf.length >= 8 &&
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a;

  if (mimeType === 'application/pdf' && !isPdf) return { error: 'File content does not match PDF format.' };
  if (mimeType === 'image/jpeg' && !isJpg) return { error: 'File content does not match JPEG format.' };
  if (mimeType === 'image/png' && !isPng) return { error: 'File content does not match PNG format.' };

  const ext = mimeType === 'application/pdf' ? 'pdf' : mimeType === 'image/jpeg' ? 'jpg' : 'png';
  return {
    mimeType,
    dataBase64: match[2],
    sizeBytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    fileName: safeFileName(fileName, ext),
  };
}

function getIntegrationStatus() {
  return {
    razorpay: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    razorpayWebhook: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    whatsappCloudApi: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    smsMsg91: Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_FLOW_ID),
    smsTwilio: Boolean(
      process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER
    ),
    phoneAuthNote: 'Enable Firebase Phone Auth in Firebase Console (requires Blaze plan for SMS quota). Google Sign-In works out of the box.',
  };
}

function buildWaLink(whatsappNumber, message) {
  const digits = String(whatsappNumber || '').replace(/\D/g, '') || '919768886886';
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

function createRateLimiter({ windowMs, maxRequests, maxBuckets = 5000 }) {
  const buckets = new Map();
  return function checkLimit(ip) {
    const key = String(ip || 'unknown').slice(0, 80);
    const now = Date.now();
    const recent = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (buckets.has(key)) buckets.delete(key);
    if (recent.length >= maxRequests) {
      buckets.set(key, recent);
      return true;
    }
    recent.push(now);
    buckets.set(key, recent);
    if (buckets.size > maxBuckets) {
      for (const [bKey, list] of buckets) {
        if (list.every((ts) => now - ts >= windowMs)) buckets.delete(bKey);
      }
      while (buckets.size > maxBuckets) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey === undefined) break;
        buckets.delete(oldestKey);
      }
    }
    return false;
  };
}

function computeRequestTotals(reqData) {
  const quotedPrivate = Number(reqData.quotedPrivateFee || 0);
  const quotedGovt = Number(reqData.quotedGovtFee || 0);
  const paidTotal = Number(reqData.paidAmount || 0);
  const refundedTotal = Number(reqData.refundedAmount || 0);
  const gross = Math.max(0, quotedPrivate + quotedGovt);
  const netPaid = Math.max(0, paidTotal - refundedTotal);
  return {
    totalQuoted: gross,
    netPaid,
    balanceDue: Math.max(0, gross - netPaid),
  };
}

export function createAssistanceRouter({ db, adminAuth, adminEmail, requireAdmin }) {
  const router = express.Router();

  const isSubmitLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 10 });
  const isTrackLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 30 });
  const isFeedbackLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 8 });
  const isDeletionLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 5 });
  const isUploadLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 15 });
  const isPayLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 10 });
  const isVisitLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 25 });

  async function fetchByRequestIds(collectionName, idArray) {
    const out = [];
    for (let i = 0; i < idArray.length; i += 30) {
      const chunk = idArray.slice(i, i + 30);
      const snap = await db.collection(collectionName).where('requestDocId', 'in', chunk).get();
      for (const d of snap.docs) out.push({ id: d.id, ...d.data() });
    }
    return out;
  }

  let assistanceSeeded = false;
  let assistanceSeedPromise = null;

  async function ensureAssistanceSeedData() {
    if (assistanceSeeded) return;
    if (assistanceSeedPromise) return assistanceSeedPromise;
    assistanceSeedPromise = (async () => {
      try {
        const cfgRef = db.collection('assistance_config').doc('default');
        const cfgSnap = await cfgRef.get();
        if (!cfgSnap.exists) {
          await cfgRef.set({ ...DEFAULT_ASSISTANCE_CONFIG, updatedAt: new Date().toISOString() });
        }

        const priceSnap = await db.collection('assistance_pricing').limit(1).get();
        if (priceSnap.empty) {
          const batch = db.batch();
          const now = new Date().toISOString();
          for (const plan of DEFAULT_PRICING_PLANS) {
            batch.set(db.collection('assistance_pricing').doc(plan.id), { ...plan, updatedAt: now });
          }
          await batch.commit();
        }

        const svcSnap = await db.collection('assistance_services').limit(1).get();
        if (svcSnap.empty) {
          // Firestore batch limit is 500; 65 fits cleanly in one batch
          const batch = db.batch();
          const now = new Date().toISOString();
          for (const svc of DEFAULT_ASSISTANCE_SERVICES) {
            batch.set(db.collection('assistance_services').doc(svc.id), { ...svc, updatedAt: now });
          }
          await batch.commit();
        }

        assistanceSeeded = true;
      } catch (err) {
        console.error('ensureAssistanceSeedData error:', err?.message || err);
      } finally {
        assistanceSeedPromise = null;
      }
    })();
    return assistanceSeedPromise;
  }

  async function nextCounterId(prefix, year) {
    const docRef = db.collection('assistance_counters').doc(`${prefix}_${year}`);
    const seq = await db.runTransaction(async (tx) => {
      const snap = await tx.get(docRef);
      const next = (snap.exists ? Number(snap.data().seq || 0) : 0) + 1;
      tx.set(docRef, { seq: next, updatedAt: new Date().toISOString() }, { merge: true });
      return next;
    });
    return `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
  }

  async function getConfig() {
    await ensureAssistanceSeedData();
    const snap = await db.collection('assistance_config').doc('default').get();
    return snap.exists ? { ...DEFAULT_ASSISTANCE_CONFIG, ...snap.data() } : DEFAULT_ASSISTANCE_CONFIG;
  }

  // Real notification dispatcher — never fakes delivery!
  async function dispatchNotification({ requestId, eventType, recipientPhone, messageText }) {
    const phone10 = normalizePhone(recipientPhone);
    const now = new Date().toISOString();
    const log = {
      requestId: requestId || '',
      eventType,
      recipientMasked: maskPhone(phone10),
      messagePreview: maskSensitiveIds(messageText).slice(0, 240),
      channel: 'whatsapp_sms',
      status: 'not_configured',
      detail: 'No WhatsApp Business / SMS API credentials configured on server.',
      createdAt: now,
    };

    const waToken = process.env.WHATSAPP_TOKEN;
    const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const msg91Key = process.env.MSG91_AUTH_KEY;
    const msg91Flow = process.env.MSG91_FLOW_ID;
    const twSid = process.env.TWILIO_ACCOUNT_SID;
    const twToken = process.env.TWILIO_AUTH_TOKEN;
    const twFrom = process.env.TWILIO_FROM_NUMBER;

    if (waToken && waPhoneId && /^[6-9]\d{9}$/.test(phone10)) {
      try {
        const resp = await fetch(`https://graph.facebook.com/v20.0/${encodeURIComponent(waPhoneId)}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${waToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: `91${phone10}`,
            type: 'text',
            text: { body: messageText.slice(0, 900) },
          }),
        });
        log.channel = 'whatsapp_cloud';
        if (resp.ok) {
          log.status = 'sent';
          log.detail = 'Dispatched via WhatsApp Business Cloud API.';
        } else {
          log.status = 'failed';
          log.detail = `WhatsApp API HTTP ${resp.status}`;
        }
      } catch (err) {
        log.channel = 'whatsapp_cloud';
        log.status = 'failed';
        log.detail = String(err?.message || 'WhatsApp request error').slice(0, 120);
      }
    } else if (twSid && twToken && twFrom && /^[6-9]\d{9}$/.test(phone10)) {
      try {
        const body = new URLSearchParams({
          From: twFrom,
          To: `+91${phone10}`,
          Body: messageText.slice(0, 500),
        });
        const authBasic = Buffer.from(`${twSid}:${twToken}`).toString('base64');
        const resp = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twSid)}/Messages.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${authBasic}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body,
          }
        );
        log.channel = 'twilio_sms';
        if (resp.ok) {
          log.status = 'sent';
          log.detail = 'Dispatched via Twilio SMS API.';
        } else {
          log.status = 'failed';
          log.detail = `Twilio HTTP ${resp.status}`;
        }
      } catch (err) {
        log.channel = 'twilio_sms';
        log.status = 'failed';
        log.detail = String(err?.message || 'Twilio request error').slice(0, 120);
      }
    } else if (msg91Key && msg91Flow && /^[6-9]\d{9}$/.test(phone10)) {
      log.channel = 'msg91_sms';
      log.status = 'not_configured';
      log.detail = 'MSG91 flow payload requires DLT template variables configured in deployment.';
    }

    try {
      await db.collection('assistance_notifications').add(log);
    } catch (err) {
      console.error('notification log error:', err?.message || err);
    }
    return log;
  }

  // Optional auth helper (attaches req.authUser if valid Bearer token provided)
  async function attachOptionalAuth(req) {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    if (!token) return null;
    try {
      const decoded = await adminAuth.verifyIdToken(token, false);
      const user = {
        uid: decoded.uid,
        email: (decoded.email || '').toLowerCase(),
        emailVerified: Boolean(decoded.email_verified),
        phone: normalizePhone(decoded.phone_number || ''),
        provider: decoded.firebase?.sign_in_provider || '',
        name: sanitizeText(decoded.name || '', 100),
      };
      req.authUser = user;
      return user;
    } catch {
      return null;
    }
  }

  async function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    const token = authHeader.slice(7).trim();
    if (!token) return res.status(401).json({ error: 'Empty token.' });
    try {
      const decoded = await adminAuth.verifyIdToken(token, false);
      req.authUser = {
        uid: decoded.uid,
        email: (decoded.email || '').toLowerCase(),
        emailVerified: Boolean(decoded.email_verified),
        phone: normalizePhone(decoded.phone_number || ''),
        provider: decoded.firebase?.sign_in_provider || '',
        name: sanitizeText(decoded.name || '', 100),
      };
      return next();
    } catch (err) {
      console.error('Assistance token verify error:', err?.code || 'unknown', err?.message || err);
      return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
    }
  }

  async function findStaffForUser(authUser) {
    if (!authUser) return null;
    if (
      authUser.provider === 'google.com' &&
      authUser.emailVerified &&
      authUser.email === adminEmail
    ) {
      const admSnap = await db.collection('admins').doc(authUser.uid).get();
      if (admSnap.exists && admSnap.data()?.role !== 'admin') return null;
      return {
        id: 'owner-admin',
        name: authUser.name || 'Owner Admin',
        email: authUser.email,
        role: 'admin',
        isActive: true,
      };
    }
    const snap = await db.collection('assistance_staff').where('isActive', '==', true).get();
    for (const doc of snap.docs) {
      const s = doc.data();
      const emailMatch =
        authUser.provider === 'google.com' &&
        authUser.emailVerified &&
        s.email &&
        s.email.toLowerCase() === authUser.email;
      const phoneMatch =
        authUser.provider === 'phone' &&
        authUser.phone &&
        s.phone &&
        normalizePhone(s.phone) === authUser.phone;
      if (emailMatch || phoneMatch) {
        return { id: doc.id, ...s };
      }
    }
    return null;
  }

  async function requireAgentOrAdmin(req, res, next) {
    return requireAuth(req, res, async () => {
      try {
        const staff = await findStaffForUser(req.authUser);
        if (!staff || !staff.isActive) {
          return res.status(403).json({ error: 'This account is not authorized as staff or field agent.' });
        }
        req.staffUser = staff;
        return next();
      } catch (err) {
        console.error('Staff lookup error:', err?.message || err);
        return res.status(500).json({ error: 'Unable to verify staff role.' });
      }
    });
  }

  function isOwnerOfRequest(reqData, user) {
    if (!user) return false;
    if (reqData.ownerUid && reqData.ownerUid === user.uid) return true;
    if (!reqData.ownerUid && user.provider === 'phone' && user.phone && normalizePhone(reqData.mobile) === user.phone) return true;
    return false;
  }

  function buildPublicTimelineItem(d) {
    return {
      requestId: d.requestId,
      officeCategory: d.officeCategory,
      serviceTitleHi: d.serviceTitleHi,
      serviceTitleEn: d.serviceTitleEn,
      block: d.block,
      status: d.status,
      officialStatusNote: d.officialStatusNote ? 'विभागीय अपडेट दर्ज है — विवरण हेतु ग्राहक डैशबोर्ड में लॉगिन करें। / Departmental update logged — sign in to view details.' : '',
      officialAppNumberMasked: d.applicationNumber && String(d.applicationNumber).length > 4 ? `***${String(d.applicationNumber).slice(-4)}` : (d.applicationNumber ? '***' : ''),
      nextFollowUpDate: d.nextFollowUpDate || '',
      timeline: (d.timeline || []).map((t) => {
        const stObj = ASSISTANCE_STATUSES.find((s) => s.id === t.status);
        return {
          status: t.status,
          note: stObj ? `${stObj.labelHi} / ${stObj.labelEn}` : 'अद्यतन दर्ज / Status updated',
          at: t.at,
        };
      }),
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    };
  }

  // ==================== PUBLIC ENDPOINTS ====================

  router.get('/public/bootstrap', async (_req, res) => {
    try {
      await ensureAssistanceSeedData();
      const [cfgSnap, priceSnap, svcSnap, revSnap] = await Promise.all([
        db.collection('assistance_config').doc('default').get(),
        db.collection('assistance_pricing').get(),
        db.collection('assistance_services').get(),
        db.collection('assistance_reviews').where('isApproved', '==', true).limit(30).get(),
      ]);

      const pricing = priceSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((p) => p.isActive !== false)
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

      const services = svcSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((s) => s.isActive !== false)
        .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));

      const reviews = revSnap.docs
        .map((d) => {
          const r = d.data();
          return {
            id: d.id,
            customerDisplayName: r.customerDisplayName || 'Verified Customer',
            area: r.area || 'Tarapur',
            rating: r.rating || 5,
            comment: maskSensitiveIds(r.comment || ''),
            createdAt: r.createdAt,
          };
        })
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      const cfg = cfgSnap.exists ? { ...DEFAULT_ASSISTANCE_CONFIG, ...cfgSnap.data() } : DEFAULT_ASSISTANCE_CONFIG;
      res.json({
        config: cfg,
        categories: ASSISTANCE_CATEGORIES,
        serviceAreas: ASSISTANCE_SERVICE_AREAS,
        statuses: ASSISTANCE_STATUSES,
        pricing,
        services,
        faqs: ASSISTANCE_FAQS,
        legal: LEGAL_CONTENT,
        reviews,
        integrations: {
          razorpay: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
          razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
          upiConfigured: Boolean(cfg.upiId),
        },
      });
    } catch (err) {
      console.error('GET /api/assistance/public/bootstrap error:', err?.message || err);
      res.json({
        config: DEFAULT_ASSISTANCE_CONFIG,
        categories: ASSISTANCE_CATEGORIES,
        serviceAreas: ASSISTANCE_SERVICE_AREAS,
        statuses: ASSISTANCE_STATUSES,
        pricing: DEFAULT_PRICING_PLANS,
        services: DEFAULT_ASSISTANCE_SERVICES,
        faqs: ASSISTANCE_FAQS,
        legal: LEGAL_CONTENT,
        reviews: [],
        integrations: { razorpay: false, razorpayKeyId: '', upiConfigured: false },
      });
    }
  });

  // Public non-PII tracking endpoint for TPS-YYYY-XXXX
  router.get('/track', async (req, res) => {
    if (isTrackLimited(req.ip)) {
      return res.status(429).json({ error: 'Too many tracking requests. Please wait a minute.' });
    }
    const raw = sanitizeText(String(req.query.ref || ''), 30).toUpperCase().replace(/^#/, '');
    if (!/^TPS-\d{4}-\d{4,6}$/.test(raw)) {
      return res.status(400).json({ error: 'Enter a valid Request ID like TPS-2027-0001.' });
    }
    try {
      const snap = await db.collection('assistance_requests').where('requestId', '==', raw).limit(1).get();
      if (snap.empty) {
        return res.status(404).json({ error: 'No request found with this Request ID.' });
      }
      return res.json(buildPublicTimelineItem(snap.docs[0].data()));
    } catch (err) {
      console.error('GET /api/assistance/track error:', err?.message || err);
      return res.status(500).json({ error: 'Unable to check status right now.' });
    }
  });

  // Submit new customer assistance request (guest or authenticated)
  router.post('/requests', async (req, res) => {
    if (isSubmitLimited(req.ip)) {
      return res.status(429).json({ error: 'Too many submissions from this device. Please wait a few minutes.' });
    }
    const body = req.body || {};
    // Honeypot
    if (body.website && String(body.website).trim() !== '') {
      return res.status(201).json({ ok: true, requestId: 'TPS-2027-0000' });
    }

    await ensureAssistanceSeedData();
    const cfg = await getConfig();
    if (cfg.enableNewRequests === false) {
      return res.status(503).json({ error: 'New request intake is temporarily paused.' });
    }

    const authUser = await attachOptionalAuth(req);
    const fullName = sanitizeText(body.fullName, 100);
    const mobile = normalizePhone(body.mobile);
    const whatsapp = body.whatsapp ? normalizePhone(body.whatsapp) : mobile;
    const village = sanitizeText(body.village, 120);
    const wardNumber = sanitizeText(body.wardNumber, 30);
    const panchayat = sanitizeText(body.panchayat, 100);
    const block = sanitizeText(body.block, 80);
    const officeCategory = sanitizeText(body.officeCategory, 40);
    const serviceId = sanitizeText(body.serviceId, 60);
    const customServiceType = sanitizeText(body.serviceType, 160);
    const description = sanitizeText(body.description, 2000);
    const applicationNumber = sanitizeText(body.applicationNumber, 80);
    const pendingSince = sanitizeText(body.pendingSince, 80);
    const homeVisitNeeded = Boolean(body.homeVisitNeeded);
    const preferredTime = sanitizeText(body.preferredTime, 60);
    const consentAccepted = Boolean(body.consentAccepted);
    const docsInput = Array.isArray(body.documents) ? body.documents.slice(0, 4) : [];

    if (fullName.length < 2) return res.status(400).json({ error: 'कृपया पूरा नाम लिखें / Please enter full name.' });
    if (!isValidIndianMobile(mobile)) return res.status(400).json({ error: 'कृपया सही 10 अंकों का मोबाइल नंबर लिखें।' });
    if (whatsapp && !isValidIndianMobile(whatsapp)) return res.status(400).json({ error: 'कृपया सही WhatsApp नंबर लिखें।' });
    if (!village) return res.status(400).json({ error: 'कृपया गांव / मोहल्ला लिखें।' });
    if (!block) return res.status(400).json({ error: 'कृपया प्रखंड चुनें / लिखें।' });
    if (!VALID_CAT_IDS.has(officeCategory)) return res.status(400).json({ error: 'कृपया सही संबंधित कार्यालय चुनें।' });
    if (description.length < 10) return res.status(400).json({ error: 'कृपया समस्या का थोड़ा विस्तृत विवरण लिखें (कम से कम 10 अक्षर)।' });
    if (!consentAccepted) return res.status(400).json({ error: 'अनुरोध जमा करने हेतु सहमति एवं प्राधिकरण अनिवार्य है।' });

    // Validate uploaded documents first
    const validatedDocs = [];
    for (const rawDoc of docsInput) {
      const checked = validateBase64Document(rawDoc?.dataUrl, rawDoc?.fileName);
      if (checked.error) return res.status(400).json({ error: checked.error });
      validatedDocs.push(checked);
    }

    try {
      let serviceTitleHi = customServiceType || 'अन्य जन सहायता सेवा';
      let serviceTitleEn = customServiceType || 'Other Assistance Service';
      if (serviceId && isValidDocId(serviceId)) {
        const sSnap = await db.collection('assistance_services').doc(serviceId).get();
        if (sSnap.exists) {
          serviceTitleHi = sSnap.data().titleHi || serviceTitleHi;
          serviceTitleEn = sSnap.data().titleEn || serviceTitleEn;
        }
      }

      const year = new Date().getFullYear();
      const requestId = await nextCounterId('TPS', year);
      const now = new Date().toISOString();

      const reqRef = db.collection('assistance_requests').doc();
      const docIds = [];
      const createBatch = db.batch();
      for (const vd of validatedDocs) {
        const docRef = db.collection('assistance_documents').doc();
        docIds.push({
          id: docRef.id,
          fileName: vd.fileName,
          mimeType: vd.mimeType,
          sizeBytes: vd.sizeBytes,
          kind: 'customer_upload',
          uploadedByRole: authUser ? 'customer' : 'guest',
          uploadedAt: now,
        });
        createBatch.set(docRef, {
          requestDocId: reqRef.id,
          requestId,
          ownerUid: authUser?.uid || null,
          ownerPhone: mobile,
          assignedAgentId: null,
          fileName: vd.fileName,
          mimeType: vd.mimeType,
          sizeBytes: vd.sizeBytes,
          sha256: vd.sha256,
          dataBase64: vd.dataBase64,
          kind: 'customer_upload',
          uploadedByRole: authUser ? 'customer' : 'guest',
          consentConfirmed: true,
          createdAt: now,
        });
      }

      const reqDoc = {
        requestId,
        ownerUid: authUser?.uid || null,
        ownerEmail: authUser?.emailVerified ? authUser.email : '',
        fullName,
        mobile,
        whatsapp,
        village,
        wardNumber,
        panchayat,
        block,
        officeCategory,
        serviceId: serviceId || '',
        serviceTitleHi,
        serviceTitleEn,
        description,
        applicationNumber,
        pendingSince,
        homeVisitNeeded,
        preferredTime,
        consentAccepted: true,
        consentTimestamp: now,
        status: 'request_received',
        officialStatusNote: '',
        assignedAgentId: null,
        assignedAgentName: '',
        assignedAgentPhone: '',
        nextFollowUpDate: '',
        visitScheduledAt: '',
        quotedPrivateFee: 0,
        quotedGovtFee: 0,
        quotationNote: '',
        quotationStatus: 'none', // none | pending | approved | rejected
        paidAmount: 0,
        refundedAmount: 0,
        documentsMeta: docIds,
        internalNotes: [],
        timeline: [
          {
            status: 'request_received',
            note: 'अनुरोध सफलतापूर्वक प्राप्त हुआ / Request received.',
            actorRole: 'system',
            at: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      createBatch.set(reqRef, reqDoc);
      await createBatch.commit();

      const notifMsg = `नमस्ते ${fullName}, आपका जन सहायता अनुरोध (${requestId}) दर्ज हो गया है। सेवा: ${serviceTitleHi}। ट्रैकिंग के लिए आईडी सुरक्षित रखें।`;
      const notification = await dispatchNotification({
        requestId,
        eventType: 'request_created',
        recipientPhone: whatsapp || mobile,
        messageText: notifMsg,
      });

      return res.status(201).json({
        ok: true,
        id: reqRef.id,
        requestId,
        status: reqDoc.status,
        notificationStatus: notification.status,
        whatsappManualLink: buildWaLink(cfg.serviceWhatsapp, `नमस्ते, मैंने नया जन सहायता अनुरोध दर्ज किया है। Request ID: ${requestId}, नाम: ${fullName}, सेवा: ${serviceTitleHi}`),
        createdAt: now,
      });
    } catch (err) {
      console.error('POST /api/assistance/requests error:', err?.message || err);
      return res.status(500).json({ error: 'Could not save your request right now.' });
    }
  });

  // Public genuine review submission (always queued as isApproved: false for Admin moderation!)
  router.post('/reviews', async (req, res) => {
    if (isFeedbackLimited(req.ip)) {
      return res.status(429).json({ error: 'Too many feedback submissions.' });
    }
    const body = req.body || {};
    const requestId = sanitizeText(body.requestId, 30).toUpperCase();
    const area = sanitizeText(body.area || 'Tarapur', 60);
    const displayName = sanitizeText(body.customerDisplayName, 80);
    const comment = sanitizeText(body.comment, 500);
    const rawRating = Number(body.rating);
    if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
      return res.status(400).json({ error: 'Please select an integer rating between 1 and 5.' });
    }
    const rating = rawRating;
    if (!displayName || displayName.length < 2) return res.status(400).json({ error: 'Please enter your name.' });
    if (!comment || comment.length < 10) return res.status(400).json({ error: 'Please share at least 10 characters of genuine feedback.' });

    try {
      let verifiedCase = false;
      if (requestId && /^TPS-\d{4}-\d{4,6}$/.test(requestId)) {
        const snap = await db.collection('assistance_requests').where('requestId', '==', requestId).limit(1).get();
        verifiedCase = !snap.empty;
      }
      await db.collection('assistance_reviews').add({
        requestId,
        verifiedCase,
        customerDisplayName: displayName,
        area,
        rating,
        comment,
        isApproved: false,
        createdAt: new Date().toISOString(),
      });
      res.status(201).json({
        ok: true,
        message: 'Thank you! Your feedback has been submitted for genuine verification before publishing.',
      });
    } catch (err) {
      console.error('POST /api/assistance/reviews error:', err?.message || err);
      res.status(500).json({ error: 'Unable to submit feedback right now.' });
    }
  });

  // Public data deletion request
  router.post('/data-deletion', async (req, res) => {
    if (isDeletionLimited(req.ip)) {
      return res.status(429).json({ error: 'Too many requests. Please try later.' });
    }
    const body = req.body || {};
    const requestId = sanitizeText(body.requestId, 30).toUpperCase();
    const mobile = normalizePhone(body.mobile);
    const reason = sanitizeText(body.reason, 400);
    if (!isValidIndianMobile(mobile)) return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    try {
      await db.collection('assistance_deletion_requests').add({
        requestId,
        mobile,
        reason,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      res.status(201).json({ ok: true, message: 'Data deletion request logged. Admin will verify identity and process it.' });
    } catch (err) {
      console.error('POST /api/assistance/data-deletion error:', err?.message || err);
      res.status(500).json({ error: 'Unable to record deletion request right now.' });
    }
  });

  // ==================== PRIVATE AUTHENTICATED DOCUMENT DOWNLOAD ====================

  router.get('/documents/:docId', requireAuth, async (req, res) => {
    const docId = sanitizeText(req.params.docId, 100);
    if (!isValidDocId(docId)) return res.status(400).json({ error: 'Invalid document ID.' });
    try {
      const snap = await db.collection('assistance_documents').doc(docId).get();
      if (!snap.exists) return res.status(404).json({ error: 'Document not found.' });
      const doc = snap.data();
      const staff = await findStaffForUser(req.authUser);
      const isAdminUser = staff?.role === 'admin';
      // Always verify authoritative assignment/ownership against the parent request record
      const parentSnap = doc.requestDocId
        ? await db.collection('assistance_requests').doc(doc.requestDocId).get()
        : null;
      const parentData = parentSnap?.exists ? parentSnap.data() : null;
      const isAssignedAgent =
        staff?.role === 'agent' &&
        Boolean(parentData?.assignedAgentId) &&
        parentData.assignedAgentId === staff.id;
      const isCustomerOwner =
        (parentData && isOwnerOfRequest(parentData, req.authUser)) ||
        (!parentData &&
          ((doc.ownerUid && doc.ownerUid === req.authUser.uid) ||
            (req.authUser.provider === 'phone' && req.authUser.phone && doc.ownerPhone === req.authUser.phone)));

      if (!isAdminUser && !isAssignedAgent && !isCustomerOwner) {
        return res.status(403).json({ error: 'You do not have permission to access this private document.' });
      }
      const buf = Buffer.from(doc.dataBase64 || '', 'base64');
      const safeMime = VALID_DOC_MIMES.has(doc.mimeType) ? doc.mimeType : 'application/octet-stream';
      const ext = mimeToExt(safeMime);
      res.setHeader('Content-Type', safeMime);
      res.setHeader('Content-Disposition', `attachment; filename="${safeFileName(doc.fileName, ext)}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, no-store');
      return res.send(buf);
    } catch (err) {
      console.error('GET /api/assistance/documents/:docId error:', err?.message || err);
      return res.status(500).json({ error: 'Unable to fetch document.' });
    }
  });

  // ==================== CUSTOMER DASHBOARD ENDPOINTS ====================

  router.get('/customer/me', requireAuth, async (req, res) => {
    try {
      const reqs = [];
      const seen = new Set();
      const byUid = await db.collection('assistance_requests').where('ownerUid', '==', req.authUser.uid).get();
      for (const d of byUid.docs) {
        seen.add(d.id);
        reqs.push({ id: d.id, ...d.data() });
      }
      if (req.authUser.provider === 'phone' && req.authUser.phone) {
        const byPhone = await db.collection('assistance_requests').where('mobile', '==', req.authUser.phone).get();
        for (const d of byPhone.docs) {
          if (!seen.has(d.id) && !d.data().ownerUid) {
            seen.add(d.id);
            reqs.push({ id: d.id, ...d.data() });
          }
        }
      }
      reqs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      const idList = reqs.map((r) => r.id);
      const [visitsRaw, paysRaw] = await Promise.all([
        fetchByRequestIds('assistance_visit_reports', idList),
        fetchByRequestIds('assistance_payments', idList),
      ]);

      const visits = visitsRaw.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      const payments = paysRaw.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      const cfg = await getConfig();
      res.json({
        user: {
          uid: req.authUser.uid,
          email: req.authUser.email,
          phone: req.authUser.phone ? maskPhone(req.authUser.phone) : '',
          provider: req.authUser.provider,
          name: req.authUser.name,
        },
        requests: reqs.map((r) => ({
          ...r,
          internalNotes: undefined, // never expose internal admin notes to customer!
          totals: computeRequestTotals(r),
          documentsMeta: r.documentsMeta || [],
        })),
        visitReports: visits.map((v) => ({
          id: v.id,
          requestDocId: v.requestDocId,
          requestId: v.requestId,
          agentName: v.agentName,
          summary: v.summary,
          docsCollected: v.docsCollected,
          nextFollowUpDate: v.nextFollowUpDate,
          photosMeta: v.photosMeta || [],
          createdAt: v.createdAt,
        })),
        payments,
        upi: {
          upiId: cfg.upiId || '',
          merchantName: cfg.upiMerchantName || 'TARAPUR TRENDZ Jan Sahayata',
        },
        razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
      });
    } catch (err) {
      console.error('GET /api/assistance/customer/me error:', err?.message || err);
      res.status(500).json({ error: 'Unable to load customer dashboard.' });
    }
  });

  // Upload additional document to an owned request
  router.post('/customer/requests/:id/documents', requireAuth, async (req, res) => {
    if (isUploadLimited(`${req.ip}:${req.authUser.uid}`)) {
      return res.status(429).json({ error: 'Too many uploads. Please wait a few minutes.' });
    }
    const id = sanitizeText(req.params.id, 100);
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid request ID.' });
    const checked = validateBase64Document(req.body?.dataUrl, req.body?.fileName);
    if (checked.error) return res.status(400).json({ error: checked.error });

    try {
      const ref = db.collection('assistance_requests').doc(id);
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: 'Request not found.' });
      const data = snap.data();
      if (!isOwnerOfRequest(data, req.authUser)) {
        return res.status(403).json({ error: 'Not authorized for this request.' });
      }
      if ((data.documentsMeta || []).length >= MAX_DOCS_PER_REQUEST) {
        return res.status(400).json({ error: `Maximum ${MAX_DOCS_PER_REQUEST} documents allowed per request.` });
      }
      const now = new Date().toISOString();
      const docRef = db.collection('assistance_documents').doc();
      const meta = {
        id: docRef.id,
        fileName: checked.fileName,
        mimeType: checked.mimeType,
        sizeBytes: checked.sizeBytes,
        kind: 'customer_additional',
        uploadedByRole: 'customer',
        uploadedAt: now,
      };
      const upBatch = db.batch();
      upBatch.set(docRef, {
        requestDocId: id,
        requestId: data.requestId,
        ownerUid: data.ownerUid || req.authUser.uid,
        ownerPhone: data.mobile,
        assignedAgentId: data.assignedAgentId || null,
        ...meta,
        sha256: checked.sha256,
        dataBase64: checked.dataBase64,
        consentConfirmed: true,
        createdAt: now,
      });
      upBatch.update(ref, {
        documentsMeta: [...(data.documentsMeta || []), meta].slice(-MAX_DOCS_PER_REQUEST),
        timeline: [
          ...(data.timeline || []),
          { status: data.status, note: `ग्राहक द्वारा अतिरिक्त दस्तावेज अपलोड किया गया: ${checked.fileName}`, actorRole: 'customer', at: now },
        ].slice(-MAX_TIMELINE_ENTRIES),
        updatedAt: now,
      });
      await upBatch.commit();
      res.status(201).json({ ok: true, document: meta });
    } catch (err) {
      console.error('POST customer doc error:', err?.message || err);
      res.status(500).json({ error: 'Failed to upload document.' });
    }
  });

  // Approve or reject quotation
  router.post('/customer/requests/:id/quotation', requireAuth, async (req, res) => {
    const id = sanitizeText(req.params.id, 100);
    const decision = sanitizeText(req.body?.decision, 20);
    if (!isValidDocId(id) || !['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ error: 'Invalid quotation action.' });
    }
    try {
      const ref = db.collection('assistance_requests').doc(id);
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: 'Request not found.' });
      const data = snap.data();
      if (!isOwnerOfRequest(data, req.authUser)) return res.status(403).json({ error: 'Not authorized.' });
      if (data.quotationStatus !== 'pending') {
        return res.status(409).json({ error: 'No pending quotation available for response.' });
      }
      const now = new Date().toISOString();
      const nextStatus = decision === 'approved' && data.status === 'fee_approval_pending' ? 'agent_assigned' : data.status;
      const note =
        decision === 'approved'
          ? 'ग्राहक ने कोटेशन/शुल्क को स्वीकृति दी / Quotation approved by customer.'
          : 'ग्राहक ने कोटेशन अस्वीकार किया / Quotation rejected by customer.';
      await ref.update({
        quotationStatus: decision,
        status: data.assignedAgentId ? nextStatus : data.status,
        timeline: [...(data.timeline || []), { status: data.assignedAgentId ? nextStatus : data.status, note, actorRole: 'customer', at: now }].slice(-MAX_TIMELINE_ENTRIES),
        updatedAt: now,
      });
      res.json({ ok: true, quotationStatus: decision });
    } catch (err) {
      console.error('POST customer quotation error:', err?.message || err);
      res.status(500).json({ error: 'Unable to update quotation response.' });
    }
  });

  // Reopen unresolved/closed request
  router.post('/customer/requests/:id/reopen', requireAuth, async (req, res) => {
    const id = sanitizeText(req.params.id, 100);
    const reason = sanitizeText(req.body?.reason, 400);
    if (!isValidDocId(id) || reason.length < 5) {
      return res.status(400).json({ error: 'Please provide a brief reason to reopen this request.' });
    }
    try {
      const ref = db.collection('assistance_requests').doc(id);
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: 'Request not found.' });
      const data = snap.data();
      if (!isOwnerOfRequest(data, req.authUser)) return res.status(403).json({ error: 'Not authorized.' });
      if (!['unresolved', 'closed', 'completed'].includes(data.status)) {
        return res.status(400).json({ error: 'Only unresolved, closed, or completed requests can be reopened.' });
      }
      const now = new Date().toISOString();
      await ref.update({
        status: 'followup_in_progress',
        timeline: [
          ...(data.timeline || []),
          { status: 'followup_in_progress', note: `ग्राहक द्वारा अनुरोध पुनः खोला गया: ${reason}`, actorRole: 'customer', at: now },
        ].slice(-MAX_TIMELINE_ENTRIES),
        updatedAt: now,
      });
      res.json({ ok: true, status: 'followup_in_progress' });
    } catch (err) {
      console.error('POST customer reopen error:', err?.message || err);
      res.status(500).json({ error: 'Unable to reopen request.' });
    }
  });

  // Link guest TPS request to signed-in customer account ONLY with matching verified phone
  router.post('/customer/claim-by-phone', requireAuth, async (req, res) => {
    if (req.authUser.provider !== 'phone' || !req.authUser.phone) {
      return res.status(400).json({ error: 'Verified mobile OTP login is required to auto-link guest requests.' });
    }
    try {
      const snap = await db.collection('assistance_requests').where('mobile', '==', req.authUser.phone).get();
      let linked = 0;
      const batch = db.batch();
      for (const d of snap.docs) {
        if (!d.data().ownerUid) {
          batch.update(d.ref, { ownerUid: req.authUser.uid, updatedAt: new Date().toISOString() });
          linked += 1;
        }
      }
      if (linked > 0) await batch.commit();
      res.json({ ok: true, linked });
    } catch (err) {
      console.error('claim-by-phone error:', err?.message || err);
      res.status(500).json({ error: 'Unable to link requests.' });
    }
  });

  // ==================== REAL RAZORPAY PAYMENT GATEWAY ====================

  router.post('/payments/razorpay/order', requireAuth, async (req, res) => {
    if (isPayLimited(`${req.ip}:${req.authUser.uid}`)) {
      return res.status(429).json({ error: 'Too many payment attempts. Please wait a minute.' });
    }
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(503).json({
        configured: false,
        error: 'Online payment gateway (Razorpay) is not yet configured. Please pay via UPI QR or Cash and let the admin record your receipt.',
      });
    }
    const requestDocId = sanitizeText(req.body?.requestDocId, 100);
    const amountRupees = Math.round(Number(req.body?.amount) || 0);
    if (!isValidDocId(requestDocId) || amountRupees < 1 || amountRupees > 200000) {
      return res.status(400).json({ error: 'Invalid request or payment amount.' });
    }
    try {
      const reqSnap = await db.collection('assistance_requests').doc(requestDocId).get();
      if (!reqSnap.exists) return res.status(404).json({ error: 'Request not found.' });
      const data = reqSnap.data();
      if (!isOwnerOfRequest(data, req.authUser)) return res.status(403).json({ error: 'Not authorized.' });
      if (['closed', 'unresolved'].includes(data.status)) {
        return res.status(400).json({ error: 'Cannot initiate online payment on a closed/unresolved request.' });
      }
      const { balanceDue } = computeRequestTotals(data);
      if (balanceDue <= 0 || amountRupees > balanceDue) {
        return res.status(400).json({ error: `Payment amount must be between ₹1 and balance due (₹${balanceDue}).` });
      }

      const authBasic = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: {
          Authorization: `Basic ${authBasic}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountRupees * 100,
          currency: 'INR',
          receipt: data.requestId,
          notes: { requestDocId, requestId: data.requestId },
        }),
      });
      const rzpOrder = await rzpResp.json();
      if (!rzpResp.ok) {
        return res.status(502).json({ error: rzpOrder?.error?.description || 'Failed to create payment order.' });
      }
      await db.collection('assistance_razorpay_orders').doc(rzpOrder.id).set({
        orderId: rzpOrder.id,
        requestDocId,
        requestId: data.requestId,
        ownerUid: req.authUser.uid,
        amountPaise: Number(rzpOrder.amount),
        currency: rzpOrder.currency,
        status: 'created',
        createdAt: new Date().toISOString(),
      });
      return res.json({
        configured: true,
        keyId,
        orderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        requestId: data.requestId,
      });
    } catch (err) {
      console.error('Razorpay order error:', err?.message || err);
      return res.status(500).json({ error: 'Payment gateway unavailable.' });
    }
  });

  router.post('/payments/razorpay/verify', requireAuth, async (req, res) => {
    if (isPayLimited(`${req.ip}:${req.authUser.uid}`)) {
      return res.status(429).json({ error: 'Too many verification attempts. Please wait a minute.' });
    }
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) return res.status(503).json({ configured: false, error: 'Razorpay not configured.' });
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, requestDocId } = req.body || {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !isValidDocId(requestDocId)) {
      return res.status(400).json({ error: 'Missing payment verification fields.' });
    }
    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(String(razorpay_signature), 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({ error: 'Payment signature verification failed.' });
    }

    try {
      const orderIdSafe = sanitizeText(String(razorpay_order_id), 80);
      const payIdSafe = sanitizeText(String(razorpay_payment_id), 80);
      if (!isValidDocId(orderIdSafe) || !isValidDocId(payIdSafe)) {
        return res.status(400).json({ error: 'Invalid payment identifiers.' });
      }
      const orderRef = db.collection('assistance_razorpay_orders').doc(orderIdSafe);
      const idemRef = db.collection('assistance_razorpay_payments').doc(payIdSafe);
      const reqRef = db.collection('assistance_requests').doc(requestDocId);
      const invYear = new Date().getFullYear();
      const invCounterRef = db.collection('assistance_counters').doc(`INV_${invYear}`);
      const now = new Date().toISOString();

      const txResult = await db.runTransaction(async (tx) => {
        const [orderSnap, idemSnap, reqSnap, invSnap] = await Promise.all([
          tx.get(orderRef),
          tx.get(idemRef),
          tx.get(reqRef),
          tx.get(invCounterRef),
        ]);
        if (!orderSnap.exists) return { status: 404, error: 'Payment order not found.' };
        const orderData = orderSnap.data();
        if (orderData.requestDocId !== requestDocId) {
          return { status: 400, error: 'Payment order does not match this request.' };
        }
        if (idemSnap.exists || orderData.status === 'paid') {
          return { status: 409, error: 'Payment has already been verified and recorded.' };
        }
        if (!reqSnap.exists) return { status: 404, error: 'Request not found.' };
        const data = reqSnap.data();
        if (!isOwnerOfRequest(data, req.authUser)) {
          return { status: 403, error: 'Not authorized.' };
        }
        // Strictly use server-stored Razorpay order amount (never trust client req.body.amount)
        const amt = Math.round(Number(orderData.amountPaise || 0) / 100);
        if (amt <= 0) return { status: 400, error: 'Invalid stored order amount.' };

        const invSeq = (invSnap.exists ? Number(invSnap.data().seq || 0) : 0) + 1;
        const invoiceNo = `INV-${invYear}-${String(invSeq).padStart(4, '0')}`;
        tx.set(invCounterRef, { seq: invSeq, updatedAt: now }, { merge: true });
        const payRef = db.collection('assistance_payments').doc();
        tx.set(idemRef, { orderId: orderIdSafe, requestDocId, amount: amt, invoiceNo, createdAt: now });
        tx.update(orderRef, { status: 'paid', paymentId: payIdSafe, paidAt: now });
        tx.set(payRef, {
          invoiceNo,
          requestDocId,
          requestId: data.requestId,
          customerName: data.fullName,
          amount: amt,
          method: 'razorpay',
          kind: 'payment',
          reference: payIdSafe,
          gatewayOrderId: orderIdSafe,
          verified: true,
          recordedBy: 'razorpay_hmac',
          note: 'Verified Razorpay online payment',
          createdAt: now,
        });
        tx.update(reqRef, {
          paidAmount: Number(data.paidAmount || 0) + amt,
          updatedAt: now,
        });
        return { status: 200, amt, invoiceNo, requestId: data.requestId, phone: data.whatsapp || data.mobile };
      });

      if (txResult.error) return res.status(txResult.status).json({ error: txResult.error });
      await dispatchNotification({
        requestId: txResult.requestId,
        eventType: 'payment_confirmed',
        recipientPhone: txResult.phone,
        messageText: `भुगतान प्राप्त हुआ! अनुरोध ${txResult.requestId} के लिए ₹${txResult.amt} (रसीद: ${txResult.invoiceNo})।`,
      });
      res.json({ ok: true, invoiceNo: txResult.invoiceNo, amount: txResult.amt });
    } catch (err) {
      console.error('Razorpay verify error:', err?.message || err);
      res.status(500).json({ error: 'Payment verified but failed to save receipt. Contact support with payment ID.' });
    }
  });

  // ==================== FIELD AGENT PORTAL ENDPOINTS ====================

  router.get('/agent/me', requireAgentOrAdmin, async (req, res) => {
    try {
      const staff = req.staffUser;
      let reqDocs;
      if (staff.role === 'admin') {
        const snap = await db.collection('assistance_requests').get();
        reqDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } else {
        const snap = await db.collection('assistance_requests').where('assignedAgentId', '==', staff.id).get();
        reqDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      reqDocs.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      const visitRaw = await fetchByRequestIds('assistance_visit_reports', reqDocs.map((r) => r.id));
      const visitReports = visitRaw.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      res.json({
        staff,
        requests: reqDocs.map((r) => ({
          ...r,
          internalNotes: undefined,
          ownerEmail: undefined,
          totals: computeRequestTotals(r),
        })),
        visitReports,
      });
    } catch (err) {
      console.error('GET /api/assistance/agent/me error:', err?.message || err);
      res.status(500).json({ error: 'Unable to load agent tasks.' });
    }
  });

  router.post('/agent/requests/:id/visit-report', requireAgentOrAdmin, async (req, res) => {
    if (isVisitLimited(`${req.ip}:${req.staffUser.id}`)) {
      return res.status(429).json({ error: 'Too many visit reports submitted. Please wait a minute.' });
    }
    const id = sanitizeText(req.params.id, 100);
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid request ID.' });
    const body = req.body || {};
    const summary = sanitizeText(body.summary, 1500);
    const docsCollected = Boolean(body.docsCollected);
    const nextFollowUpDate = sanitizeText(body.nextFollowUpDate, 20);
    const visitScheduledAt = sanitizeText(body.visitScheduledAt, 40);
    const nextStatus = sanitizeText(body.status, 40);
    const officialStatusNote = sanitizeText(body.officialStatusNote, 300);
    const travelExpense = Math.min(MAX_TRAVEL_EXPENSE, Math.max(0, Math.round(Number(body.travelExpense) || 0)));
    const photoConsent = Boolean(body.photoConsent);
    const uploads = Array.isArray(body.documents) ? body.documents.slice(0, 3) : [];

    if (summary.length < 5) return res.status(400).json({ error: 'Please write a brief visit/task report.' });
    if (uploads.length > 0 && !photoConsent) {
      return res.status(400).json({ error: 'Confirm customer consent before uploading field photos or receipts.' });
    }

    try {
      const ref = db.collection('assistance_requests').doc(id);
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: 'Request not found.' });
      const data = snap.data();
      if (req.staffUser.role !== 'admin' && data.assignedAgentId !== req.staffUser.id) {
        return res.status(403).json({ error: 'You are not assigned to this request.' });
      }

      if (nextStatus && !VALID_STATUS_IDS.has(nextStatus)) {
        return res.status(400).json({ error: 'Invalid status value.' });
      }
      if (nextStatus && req.staffUser.role !== 'admin' && nextStatus !== data.status) {
        if (['completed', 'closed', 'unresolved', 'fee_approval_pending'].includes(data.status)) {
          return res.status(403).json({ error: 'Only Admin can modify terminal or fee-approval-gated cases.' });
        }
        if (!AGENT_SETTABLE_STATUSES.has(nextStatus)) {
          return res.status(403).json({ error: 'Agents can only transition cases through field-visit stages.' });
        }
      }
      // Validate ALL uploads before writing anything
      const validatedUploads = [];
      for (const rawDoc of uploads) {
        const checked = validateBase64Document(rawDoc?.dataUrl, rawDoc?.fileName);
        if (checked.error) return res.status(400).json({ error: checked.error });
        validatedUploads.push({ checked, kind: sanitizeText(rawDoc?.kind || 'field_visit_photo', 40) });
      }
      if ((data.documentsMeta || []).length + validatedUploads.length > MAX_DOCS_PER_REQUEST + 6) {
        return res.status(400).json({ error: 'Document attachment limit reached for this request.' });
      }

      const now = new Date().toISOString();
      const visitBatch = db.batch();
      const photosMeta = [];
      for (const item of validatedUploads) {
        const { checked, kind } = item;
        const docRef = db.collection('assistance_documents').doc();
        const meta = {
          id: docRef.id,
          fileName: checked.fileName,
          mimeType: checked.mimeType,
          sizeBytes: checked.sizeBytes,
          kind,
          uploadedByRole: req.staffUser.role,
          uploadedAt: now,
        };
        visitBatch.set(docRef, {
          requestDocId: id,
          requestId: data.requestId,
          ownerUid: data.ownerUid || null,
          ownerPhone: data.mobile,
          assignedAgentId: data.assignedAgentId || req.staffUser.id,
          ...meta,
          sha256: checked.sha256,
          dataBase64: checked.dataBase64,
          consentConfirmed: true,
          createdAt: now,
        });
        photosMeta.push(meta);
      }

      const reportRef = db.collection('assistance_visit_reports').doc();
      visitBatch.set(reportRef, {
        requestDocId: id,
        requestId: data.requestId,
        agentId: req.staffUser.id,
        agentName: req.staffUser.name,
        summary,
        docsCollected,
        nextFollowUpDate,
        travelExpense,
        photosMeta,
        createdAt: now,
      });

      if (travelExpense > 0) {
        visitBatch.set(db.collection('assistance_expenses').doc(), {
          category: 'agent_travel',
          description: `Field travel: ${data.requestId} (${req.staffUser.name})`,
          amount: travelExpense,
          requestId: data.requestId,
          recordedBy: req.staffUser.name,
          expenseDate: now.slice(0, 10),
          createdAt: now,
        });
      }

      const effectiveStatus = nextStatus && VALID_STATUS_IDS.has(nextStatus) ? nextStatus : data.status;
      visitBatch.update(ref, {
        status: effectiveStatus,
        officialStatusNote: officialStatusNote || data.officialStatusNote || '',
        nextFollowUpDate: nextFollowUpDate || data.nextFollowUpDate || '',
        visitScheduledAt: visitScheduledAt || data.visitScheduledAt || '',
        documentsMeta: [...(data.documentsMeta || []), ...photosMeta].slice(-(MAX_DOCS_PER_REQUEST + 6)),
        timeline: [
          ...(data.timeline || []),
          {
            status: effectiveStatus,
            note: `फील्ड रिपोर्ट (${req.staffUser.name}): ${summary.slice(0, 180)}`,
            actorRole: req.staffUser.role,
            at: now,
          },
        ].slice(-MAX_TIMELINE_ENTRIES),
        updatedAt: now,
      });
      await visitBatch.commit();

      await dispatchNotification({
        requestId: data.requestId,
        eventType: 'visit_report_update',
        recipientPhone: data.whatsapp || data.mobile,
        messageText: `अपडेट (${data.requestId}): ${summary.slice(0, 140)}${nextFollowUpDate ? ` | अगला फॉलोअप: ${nextFollowUpDate}` : ''}`,
      });

      res.status(201).json({ ok: true, id: reportRef.id, status: effectiveStatus, photosMeta });
    } catch (err) {
      console.error('POST visit-report error:', err?.message || err);
      res.status(500).json({ error: 'Unable to submit visit report.' });
    }
  });

  // ==================== ADVANCED ADMIN ENDPOINTS ====================

  router.get('/admin/overview', requireAdmin, async (_req, res) => {
    try {
      await ensureAssistanceSeedData();
      const [
        cfgSnap, priceSnap, svcSnap, reqSnap, staffSnap,
        paySnap, expSnap, revSnap, delSnap, visitSnap, notifSnap,
      ] = await Promise.all([
        db.collection('assistance_config').doc('default').get(),
        db.collection('assistance_pricing').get(),
        db.collection('assistance_services').get(),
        db.collection('assistance_requests').get(),
        db.collection('assistance_staff').get(),
        db.collection('assistance_payments').get(),
        db.collection('assistance_expenses').get(),
        db.collection('assistance_reviews').get(),
        db.collection('assistance_deletion_requests').get(),
        db.collection('assistance_visit_reports').get(),
        db.collection('assistance_notifications').orderBy('createdAt', 'desc').limit(60).get(),
      ]);

      const requests = reqSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .map((r) => ({ ...r, totals: computeRequestTotals(r) }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      const payments = paySnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      const expenses = expSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      const staff = staffSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const pricing = priceSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
      const services = svcSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
      const reviews = revSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      const deletionRequests = delSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      const visitReports = visitSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      const notifications = notifSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      // KPIs & breakdowns
      const today = new Date().toISOString().slice(0, 10);
      const customerSet = new Set(requests.map((r) => normalizePhone(r.mobile)));
      const deptCounts = {};
      const villageCounts = {};
      const wardCounts = {};
      const monthly = {};

      for (const r of requests) {
        deptCounts[r.officeCategory] = (deptCounts[r.officeCategory] || 0) + 1;
        if (r.village) villageCounts[r.village] = (villageCounts[r.village] || 0) + 1;
        if (r.wardNumber) wardCounts[r.wardNumber] = (wardCounts[r.wardNumber] || 0) + 1;
      }

      for (const p of payments) {
        const m = (p.createdAt || '').slice(0, 7) || today.slice(0, 7);
        monthly[m] = monthly[m] || { month: m, income: 0, refunds: 0, expenses: 0 };
        if (p.kind === 'refund') monthly[m].refunds += Number(p.amount || 0);
        else monthly[m].income += Number(p.amount || 0);
      }
      for (const e of expenses) {
        const m = (e.expenseDate || e.createdAt || '').slice(0, 7) || today.slice(0, 7);
        monthly[m] = monthly[m] || { month: m, income: 0, refunds: 0, expenses: 0 };
        monthly[m].expenses += Number(e.amount || 0);
      }
      const monthlyReport = Object.values(monthly)
        .map((m) => ({ ...m, profit: m.income - m.refunds - m.expenses }))
        .sort((a, b) => b.month.localeCompare(a.month));

      res.json({
        config: cfgSnap.exists ? { ...DEFAULT_ASSISTANCE_CONFIG, ...cfgSnap.data() } : DEFAULT_ASSISTANCE_CONFIG,
        kpis: {
          totalCustomers: customerSet.size,
          totalRequests: requests.length,
          newRequests: requests.filter((r) => r.status === 'request_received').length,
          pendingRequests: requests.filter((r) => !['completed', 'closed', 'unresolved'].includes(r.status)).length,
          completedServices: requests.filter((r) => r.status === 'completed').length,
          unresolvedCases: requests.filter((r) => r.status === 'unresolved').length,
          todayVisits: requests.filter((r) => (r.visitScheduledAt || '').startsWith(today)).length,
          upcomingFollowUps: requests.filter((r) => r.nextFollowUpDate && r.nextFollowUpDate >= today && !['completed', 'closed'].includes(r.status)).length,
          deptCounts,
          villageCounts,
          wardCounts,
        },
        requests,
        staff,
        pricing,
        services,
        payments,
        expenses,
        monthlyReport,
        reviews,
        deletionRequests,
        visitReports,
        notifications,
        integrations: getIntegrationStatus(),
      });
    } catch (err) {
      console.error('GET /api/assistance/admin/overview error:', err?.message || err);
      res.status(500).json({ error: 'Unable to load Jan Sahayata admin overview.' });
    }
  });

  // Update request status, official status, quotation, assignment, internal notes, follow-up date
  router.patch('/admin/requests/:id', requireAdmin, async (req, res) => {
    const id = sanitizeText(req.params.id, 100);
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid request ID.' });
    const body = req.body || {};
    try {
      const ref = db.collection('assistance_requests').doc(id);
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: 'Request not found.' });
      const data = snap.data();
      const now = new Date().toISOString();
      const update = { updatedAt: now };
      const timeline = [...(data.timeline || [])];

      if (body.status !== undefined) {
        if (!VALID_STATUS_IDS.has(body.status)) {
          return res.status(400).json({ error: 'Invalid status value.' });
        }
        update.status = body.status;
        const stObj = ASSISTANCE_STATUSES.find((s) => s.id === body.status);
        timeline.push({
          status: body.status,
          note: sanitizeText(body.statusNote || stObj?.labelHi || body.status, 300),
          actorRole: 'admin',
          at: now,
        });
      }
      if (typeof body.officialStatusNote === 'string') {
        update.officialStatusNote = sanitizeText(body.officialStatusNote, 400);
      }
      if (typeof body.nextFollowUpDate === 'string') {
        update.nextFollowUpDate = sanitizeText(body.nextFollowUpDate, 20);
      }
      if (typeof body.visitScheduledAt === 'string') {
        update.visitScheduledAt = sanitizeText(body.visitScheduledAt, 40);
      }
      if (body.assignedAgentId !== undefined) {
        const agentId = sanitizeText(body.assignedAgentId, 100);
        const docsSnap = await db.collection('assistance_documents').where('requestDocId', '==', id).get();
        var pendingDocAgentPatch = { apply: true, agentId: agentId || null, docsSnap };
        if (!agentId) {
          update.assignedAgentId = null;
          update.assignedAgentName = '';
          update.assignedAgentPhone = '';
        } else {
          const staffSnap = await db.collection('assistance_staff').doc(agentId).get();
          if (!staffSnap.exists || staffSnap.data()?.isActive !== true) {
            return res.status(400).json({ error: 'Selected staff member not found or inactive.' });
          }
          const st = staffSnap.data();
          update.assignedAgentId = agentId;
          update.assignedAgentName = st.name || '';
          update.assignedAgentPhone = st.phone || '';
          timeline.push({
            status: update.status || data.status,
            note: `प्रतिनिधि नियुक्त: ${st.name}`,
            actorRole: 'admin',
            at: now,
          });
        }
      }
      if (body.quotedPrivateFee !== undefined || body.quotedGovtFee !== undefined || body.quotationNote !== undefined || body.sendQuotation) {
        const pRaw = body.quotedPrivateFee !== undefined ? Number(body.quotedPrivateFee) : Number(data.quotedPrivateFee || 0);
        const gRaw = body.quotedGovtFee !== undefined ? Number(body.quotedGovtFee) : Number(data.quotedGovtFee || 0);
        if (!Number.isFinite(pRaw) || !Number.isFinite(gRaw) || pRaw < 0 || gRaw < 0 || pRaw > MAX_FEE_AMOUNT || gRaw > MAX_FEE_AMOUNT) {
          return res.status(400).json({ error: `Fees must be finite numbers between 0 and ${MAX_FEE_AMOUNT}.` });
        }
        const pFee = Math.round(pRaw);
        const gFee = Math.round(gRaw);
        const feesChanged = pFee !== Number(data.quotedPrivateFee || 0) || gFee !== Number(data.quotedGovtFee || 0);
        update.quotedPrivateFee = pFee;
        update.quotedGovtFee = gFee;
        update.quotationNote = sanitizeText(body.quotationNote ?? data.quotationNote ?? '', 400);
        if (body.sendQuotation || (feesChanged && data.quotationStatus === 'approved')) {
          update.quotationStatus = 'pending';
          update.status = update.status || 'fee_approval_pending';
          timeline.push({
            status: update.status,
            note: `कोटेशन भेजा गया — निजी शुल्क: ₹${pFee}, सरकारी शुल्क: ₹${gFee}`,
            actorRole: 'admin',
            at: now,
          });
        }
      }
      if (typeof body.internalNote === 'string' && body.internalNote.trim()) {
        update.internalNotes = [
          ...(data.internalNotes || []),
          { note: sanitizeText(body.internalNote, 500), author: req.adminUser.name, at: now },
        ].slice(-MAX_INTERNAL_NOTES);
      }
      update.timeline = timeline.slice(-MAX_TIMELINE_ENTRIES);
      const updBatch = db.batch();
      updBatch.update(ref, update);
      if (typeof pendingDocAgentPatch !== 'undefined' && pendingDocAgentPatch?.apply && !pendingDocAgentPatch.docsSnap.empty) {
        pendingDocAgentPatch.docsSnap.docs.forEach((d) => updBatch.update(d.ref, { assignedAgentId: pendingDocAgentPatch.agentId }));
      }
      await updBatch.commit();

      if (body.notifyCustomer) {
        await dispatchNotification({
          requestId: data.requestId,
          eventType: 'status_update',
          recipientPhone: data.whatsapp || data.mobile,
          messageText: sanitizeText(
            body.notifyMessage || `अनुरोध ${data.requestId} अपडेट: ${update.status || data.status}${update.officialStatusNote ? ` | विभागीय स्थिति: ${update.officialStatusNote}` : ''}`,
            600
          ),
        });
      }

      res.json({ ok: true, id, ...update });
    } catch (err) {
      console.error('PATCH admin request error:', err?.message || err);
      res.status(500).json({ error: 'Unable to update request.' });
    }
  });

  // Record payment or refund
  router.post('/admin/payments', requireAdmin, async (req, res) => {
    const body = req.body || {};
    const requestDocId = sanitizeText(body.requestDocId, 100);
    if (!['payment', 'refund'].includes(body.kind)) {
      return res.status(400).json({ error: 'kind must be payment or refund.' });
    }
    if (!['cash', 'upi', 'qr', 'razorpay', 'bank_transfer'].includes(body.method)) {
      return res.status(400).json({ error: 'Invalid payment method.' });
    }
    const kind = body.kind;
    const method = body.method;
    const amount = Math.round(Number(body.amount) || 0);
    const reference = sanitizeText(body.reference, 80);
    const note = sanitizeText(body.note, 300);

    if (!isValidDocId(requestDocId) || amount <= 0 || amount > 500000) {
      return res.status(400).json({ error: 'Valid request and positive amount are required.' });
    }
    try {
      const ref = db.collection('assistance_requests').doc(requestDocId);
      const prefix = kind === 'refund' ? 'REF' : 'INV';
      const yr = new Date().getFullYear();
      const cntRef = db.collection('assistance_counters').doc(`${prefix}_${yr}`);
      const now = new Date().toISOString();

      const txRes = await db.runTransaction(async (tx) => {
        const [snap, cntSnap] = await Promise.all([tx.get(ref), tx.get(cntRef)]);
        if (!snap.exists) return { status: 404, error: 'Request not found.' };
        const data = snap.data();
        const netPaid = Math.max(0, Number(data.paidAmount || 0) - Number(data.refundedAmount || 0));
        if (kind === 'refund' && amount > netPaid) {
          return { status: 400, error: `Refund cannot exceed net paid balance (₹${netPaid}).` };
        }
        const seq = (cntSnap.exists ? Number(cntSnap.data().seq || 0) : 0) + 1;
        const invoiceNo = `${prefix}-${yr}-${String(seq).padStart(4, '0')}`;
        const payRef = db.collection('assistance_payments').doc();
        tx.set(cntRef, { seq, updatedAt: now }, { merge: true });
        tx.set(payRef, {
          invoiceNo,
          requestDocId,
          requestId: data.requestId,
          customerName: data.fullName,
          amount,
          method,
          kind,
          reference,
          verified: true,
          recordedBy: req.adminUser.name,
          note,
          createdAt: now,
        });
        tx.update(ref, {
          paidAmount: kind === 'payment' ? Number(data.paidAmount || 0) + amount : Number(data.paidAmount || 0),
          refundedAmount: kind === 'refund' ? Number(data.refundedAmount || 0) + amount : Number(data.refundedAmount || 0),
          updatedAt: now,
        });
        return { status: 201, id: payRef.id, invoiceNo, requestId: data.requestId, phone: data.whatsapp || data.mobile };
      });
      if (txRes.error) return res.status(txRes.status).json({ error: txRes.error });

      await dispatchNotification({
        requestId: txRes.requestId,
        eventType: kind === 'refund' ? 'refund_recorded' : 'payment_confirmed',
        recipientPhone: txRes.phone,
        messageText: `${kind === 'refund' ? 'रिफंड' : 'भुगतान'} दर्ज: ₹${amount} (${method.toUpperCase()}) | केस: ${txRes.requestId} | रसीद: ${txRes.invoiceNo}`,
      });
      res.status(201).json({ ok: true, id: txRes.id, invoiceNo: txRes.invoiceNo });
    } catch (err) {
      console.error('POST admin payment error:', err?.message || err);
      res.status(500).json({ error: 'Failed to record payment.' });
    }
  });

  // Expenses for profit report
  router.post('/admin/expenses', requireAdmin, async (req, res) => {
    const body = req.body || {};
    const description = sanitizeText(body.description, 200);
    const category = sanitizeText(body.category || 'office', 50);
    const amount = Math.round(Number(body.amount) || 0);
    const expenseDate = sanitizeText(body.expenseDate || new Date().toISOString().slice(0, 10), 15);
    if (!description || amount <= 0 || amount > 500000) {
      return res.status(400).json({ error: 'Valid description and amount required.' });
    }
    try {
      const ref = await db.collection('assistance_expenses').add({
        category,
        description,
        amount,
        requestId: sanitizeText(body.requestId, 30),
        recordedBy: req.adminUser.name,
        expenseDate,
        createdAt: new Date().toISOString(),
      });
      res.status(201).json({ ok: true, id: ref.id });
    } catch (err) {
      console.error('POST admin expense error:', err?.message || err);
      res.status(500).json({ error: 'Failed to add expense.' });
    }
  });

  // Staff / Field Agents CRUD
  router.post('/admin/staff', requireAdmin, async (req, res) => {
    const name = sanitizeText(req.body?.name, 100);
    const phone = normalizePhone(req.body?.phone);
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    const area = sanitizeText(req.body?.area || 'Tarapur', 100);
    if (name.length < 2 || (!isValidIndianMobile(phone) && !email)) {
      return res.status(400).json({ error: 'Enter agent name and a valid mobile number or Google email.' });
    }
    try {
      const ref = await db.collection('assistance_staff').add({
        name,
        phone: isValidIndianMobile(phone) ? phone : '',
        email,
        area,
        role: 'agent',
        isActive: true,
        createdAt: new Date().toISOString(),
      });
      res.status(201).json({ ok: true, id: ref.id });
    } catch (err) {
      console.error('POST admin staff error:', err?.message || err);
      res.status(500).json({ error: 'Failed to add staff member.' });
    }
  });

  router.patch('/admin/staff/:id', requireAdmin, async (req, res) => {
    const id = sanitizeText(req.params.id, 100);
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid staff ID.' });
    try {
      const update = {};
      if (typeof req.body?.isActive === 'boolean') update.isActive = req.body.isActive;
      if (typeof req.body?.name === 'string' && req.body.name.trim()) update.name = sanitizeText(req.body.name, 100);
      if (typeof req.body?.area === 'string') update.area = sanitizeText(req.body.area, 100);
      if (Object.keys(update).length === 0) return res.status(400).json({ error: 'No valid update fields provided.' });
      await db.collection('assistance_staff').doc(id).update(update);
      res.json({ ok: true, id, ...update });
    } catch (err) {
      console.error('PATCH admin staff error:', err?.message || err);
      res.status(500).json({ error: 'Failed to update staff member.' });
    }
  });

  // Pricing plans & custom packages CRUD
  router.put('/admin/pricing/:id', requireAdmin, async (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid pricing plan ID.' });
    const b = req.body || {};
    const doc = {
      id,
      titleHi: sanitizeText(b.titleHi, 120),
      titleEn: sanitizeText(b.titleEn, 120),
      minFee: Math.min(MAX_FEE_AMOUNT, Math.max(0, Math.round(Number(b.minFee) || 0))),
      maxFee: Math.min(MAX_FEE_AMOUNT, Math.max(0, Math.round(Number(b.maxFee) || 0))),
      unitHi: sanitizeText(b.unitHi, 60),
      unitEn: sanitizeText(b.unitEn, 60),
      isCustomQuote: Boolean(b.isCustomQuote),
      govtFeeNoteHi: sanitizeText(b.govtFeeNoteHi, 200),
      govtFeeNoteEn: sanitizeText(b.govtFeeNoteEn, 200),
      isActive: b.isActive !== false,
      sortOrder: Math.max(0, Math.min(999, Math.round(Number(b.sortOrder) || 10))),
      updatedAt: new Date().toISOString(),
    };
    if (!doc.titleHi || !doc.titleEn) return res.status(400).json({ error: 'Hindi and English titles are required.' });
    if (!doc.isCustomQuote && doc.maxFee < doc.minFee) return res.status(400).json({ error: 'maxFee must be >= minFee.' });
    try {
      await db.collection('assistance_pricing').doc(id).set(doc, { merge: true });
      res.json({ ok: true, plan: doc });
    } catch (err) {
      console.error('PUT admin pricing error:', err?.message || err);
      res.status(500).json({ error: 'Failed to save pricing plan.' });
    }
  });

  // Service catalog item editor
  router.put('/admin/services/:id', requireAdmin, async (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid service ID.' });
    const b = req.body || {};
    if (!VALID_CAT_IDS.has(b.category)) return res.status(400).json({ error: 'Invalid category.' });
    const doc = {
      id,
      category: b.category,
      titleHi: sanitizeText(b.titleHi, 160),
      titleEn: sanitizeText(b.titleEn, 160),
      pricingPlanId: sanitizeText(b.pricingPlanId, 60),
      privateFeeLabelHi: sanitizeText(b.privateFeeLabelHi, 80),
      privateFeeLabelEn: sanitizeText(b.privateFeeLabelEn, 80),
      govtFeeNoteHi: sanitizeText(b.govtFeeNoteHi, 200),
      govtFeeNoteEn: sanitizeText(b.govtFeeNoteEn, 200),
      isActive: b.isActive !== false,
      sortOrder: Math.max(0, Math.min(999, Math.round(Number(b.sortOrder) || 99))),
      updatedAt: new Date().toISOString(),
    };
    try {
      await db.collection('assistance_services').doc(id).set(doc, { merge: true });
      res.json({ ok: true, service: doc });
    } catch (err) {
      console.error('PUT admin service error:', err?.message || err);
      res.status(500).json({ error: 'Failed to save service.' });
    }
  });

  // Website content & UPI config management
  router.put('/admin/config', requireAdmin, async (req, res) => {
    const b = req.body || {};
    const upiId = sanitizeText(b.upiId, 100);
    if (upiId && !/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/.test(upiId)) {
      return res.status(400).json({ error: 'Invalid UPI ID format (e.g. name@okaxis).' });
    }
    const update = {
      heroTitleHi: sanitizeText(b.heroTitleHi || DEFAULT_ASSISTANCE_CONFIG.heroTitleHi, 140),
      heroTitleEn: sanitizeText(b.heroTitleEn || DEFAULT_ASSISTANCE_CONFIG.heroTitleEn, 140),
      taglineHi: sanitizeText(b.taglineHi || DEFAULT_ASSISTANCE_CONFIG.taglineHi, 220),
      taglineEn: sanitizeText(b.taglineEn || DEFAULT_ASSISTANCE_CONFIG.taglineEn, 220),
      disclaimerHi: sanitizeText(b.disclaimerHi || DEFAULT_ASSISTANCE_CONFIG.disclaimerHi, 500),
      disclaimerEn: sanitizeText(b.disclaimerEn || DEFAULT_ASSISTANCE_CONFIG.disclaimerEn, 500),
      upiId,
      upiMerchantName: sanitizeText(b.upiMerchantName || 'TARAPUR TRENDZ Jan Sahayata', 100),
      servicePhone: sanitizeText(b.servicePhone || DEFAULT_ASSISTANCE_CONFIG.servicePhone, 20),
      serviceWhatsapp: normalizePhone(b.serviceWhatsapp || DEFAULT_ASSISTANCE_CONFIG.serviceWhatsapp) || '9768886886',
      workingHoursHi: sanitizeText(b.workingHoursHi || DEFAULT_ASSISTANCE_CONFIG.workingHoursHi, 140),
      workingHoursEn: sanitizeText(b.workingHoursEn || DEFAULT_ASSISTANCE_CONFIG.workingHoursEn, 140),
      enableNewRequests: b.enableNewRequests !== false,
      updatedAt: new Date().toISOString(),
    };
    try {
      await db.collection('assistance_config').doc('default').set(update, { merge: true });
      res.json({ ok: true, config: update });
    } catch (err) {
      console.error('PUT admin config error:', err?.message || err);
      res.status(500).json({ error: 'Failed to update configuration.' });
    }
  });

  // Review moderation & deletion request resolution
  router.patch('/admin/reviews/:id', requireAdmin, async (req, res) => {
    const id = sanitizeText(req.params.id, 100);
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid review ID.' });
    if (typeof req.body?.isApproved !== 'boolean') return res.status(400).json({ error: 'isApproved must be a boolean.' });
    try {
      await db.collection('assistance_reviews').doc(id).update({ isApproved: req.body.isApproved });
      res.json({ ok: true, id, isApproved: Boolean(req.body?.isApproved) });
    } catch (err) {
      console.error('PATCH review error:', err?.message || err);
      res.status(500).json({ error: 'Unable to update review.' });
    }
  });

  router.delete('/admin/reviews/:id', requireAdmin, async (req, res) => {
    const id = sanitizeText(req.params.id, 100);
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid review ID.' });
    try {
      await db.collection('assistance_reviews').doc(id).delete();
      res.json({ ok: true, id });
    } catch (err) {
      console.error('DELETE review error:', err?.message || err);
      res.status(500).json({ error: 'Unable to delete review.' });
    }
  });

  router.patch('/admin/deletion-requests/:id', requireAdmin, async (req, res) => {
    const id = sanitizeText(req.params.id, 100);
    if (!['pending', 'completed', 'rejected'].includes(req.body?.status)) {
      return res.status(400).json({ error: 'status must be pending, completed, or rejected.' });
    }
    const status = req.body.status;
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid deletion request ID.' });
    try {
      await db.collection('assistance_deletion_requests').doc(id).update({ status, resolvedAt: new Date().toISOString() });
      res.json({ ok: true, id, status });
    } catch (err) {
      console.error('PATCH deletion error:', err?.message || err);
      res.status(500).json({ error: 'Unable to update deletion request.' });
    }
  });

  // Excel-friendly CSV export (UTF-8 BOM + formula-injection sanitization)
  router.get('/admin/export/requests.csv', requireAdmin, async (_req, res) => {
    try {
      const snap = await db.collection('assistance_requests').get();
      const rows = snap.docs.map((d) => d.data()).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      const header = [
        'Request ID', 'Date', 'Customer Name', 'Mobile', 'WhatsApp',
        'Village/Mohalla', 'Ward', 'Panchayat', 'Block', 'Office', 'Service (HI)',
        'Status', 'Official Status Note', 'Assigned Agent',
        'Private Fee (INR)', 'Govt Fee (INR)', 'Paid (INR)', 'Balance (INR)', 'Follow-up Date',
      ].map(csvCell).join(',');
      const lines = rows.map((r) => {
        const t = computeRequestTotals(r);
        return [
          r.requestId, (r.createdAt || '').slice(0, 10), r.fullName, r.mobile, r.whatsapp,
          r.village, r.wardNumber, r.panchayat, r.block, r.officeCategory, r.serviceTitleHi,
          r.status, r.officialStatusNote, r.assignedAgentName,
          r.quotedPrivateFee || 0, r.quotedGovtFee || 0, t.netPaid, t.balanceDue, r.nextFollowUpDate || '',
        ].map(csvCell).join(',');
      });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="jan-sahayata-requests.csv"');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(`\uFEFF${header}\n${lines.join('\n')}`);
    } catch (err) {
      console.error('Export CSV error:', err?.message || err);
      res.status(500).json({ error: 'Unable to export CSV.' });
    }
  });

  // Razorpay server-side webhook (optional — requires RAZORPAY_WEBHOOK_SECRET)
  router.post('/webhooks/razorpay', async (req, res) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) return res.status(503).json({ error: 'Webhook secret not configured.' });
    const sig = req.headers['x-razorpay-signature'] || '';
    const rawBody = req.rawBody ? req.rawBody : Buffer.from(JSON.stringify(req.body || {}), 'utf8');
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(String(sig), 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({ error: 'Invalid webhook signature.' });
    }
    return res.json({ ok: true });
  });

  return { router, ensureAssistanceSeedData, buildPublicTimelineItem };
}
