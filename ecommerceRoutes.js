import express from 'express';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

const ALLOWED_MODELS = new Set(['affiliate', 'dropshipping', 'reselling']);
const ALLOWED_CATS = new Set(['women', 'men', 'kids', 'home_gadgets']);
const SAFE_DOC_ID = /^[a-zA-Z0-9_-]{2,100}$/;

function sanitizeText(val, maxLen = 200) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function sanitizeCsvCell(val, maxLen = 200) {
  if (typeof val !== 'string') return '';
  const raw = val.replace(/\u0000/g, '').trim();
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return neutralized.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function isPrivateOrReservedIp(ip) {
  if (!ip || typeof ip !== 'string') return true;
  let addr = ip.trim().toLowerCase();
  if (addr.startsWith('::ffff:')) addr = addr.slice(7);
  if (addr === '::' || addr === '::1') return true;
  if (net.isIPv6(addr)) {
    const firstWord = parseInt(addr.split(':')[0] || '0', 16);
    if ((firstWord & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
    if ((firstWord & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    return false;
  }
  if (!net.isIPv4(addr)) return true;
  const parts = addr.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true; // 0.0.0.0/8, 10.0.0.0/8, 127.0.0.0/8
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  return false;
}

function isBlockedHostname(hostname) {
  if (!hostname || typeof hostname !== 'string') return true;
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true;
  }
  if (net.isIP(h)) return isPrivateOrReservedIp(h);
  return false;
}

export function isValidHttpsUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' && Boolean(u.hostname) && !isBlockedHostname(u.hostname);
  } catch {
    return false;
  }
}

export async function assertSafeExternalHttpsUrl(raw) {
  if (!isValidHttpsUrl(raw)) {
    throw new Error('URL must be a valid public HTTPS URL.');
  }
  const u = new URL(raw.trim());
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Blocked private or reserved IP address.');
    }
    return u.toString();
  }
  const addrs = await dns.lookup(host, { all: true });
  if (!Array.isArray(addrs) || addrs.length === 0) {
    throw new Error('DNS resolution failed for external URL.');
  }
  for (const entry of addrs) {
    if (isPrivateOrReservedIp(entry.address)) {
      throw new Error('Blocked private or reserved IP address.');
    }
  }
  return u.toString();
}

function isValidDocId(id) {
  return typeof id === 'string' && SAFE_DOC_ID.test(id);
}

// Dependency-free RFC-4180-safe CSV line parser
export function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

// RFC-4180 multiline quote-aware CSV parser
export function parseCsvRows(csvText) {
  const input = String(csvText || '').replace(/^\uFEFF/, '');
  if (!input.trim()) return { headers: [], rows: [] };

  const records = [];
  let currentRow = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"' && input[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(cur.trim());
      cur = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && input[i + 1] === '\n') i += 1;
      currentRow.push(cur.trim());
      cur = '';
      if (currentRow.some((cell) => cell !== '')) {
        records.push(currentRow);
      }
      currentRow = [];
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0 || currentRow.length > 0) {
    currentRow.push(cur.trim());
    if (currentRow.some((cell) => cell !== '')) {
      records.push(currentRow);
    }
  }

  if (records.length < 2) return { headers: [], rows: [] };
  const headers = records[0].map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const rows = records.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = cols[idx] ?? ''; });
    return obj;
  });
  return { headers, rows };
}

// Amazon Creators API (India) OAuth 2.0 token cache (1h lifetime)
let amazonTokenCache = { token: '', expiresAt: 0, credKey: '' };

async function getAmazonCreatorsAccessToken() {
  const clientId = (process.env.AMAZON_CREATORS_CREDENTIAL_ID || '').trim();
  const clientSecret = (process.env.AMAZON_CREATORS_CREDENTIAL_SECRET || '').trim();
  const credVersion = (process.env.AMAZON_CREATORS_CREDENTIAL_VERSION || '3.2').trim();
  if (!clientId || !clientSecret) {
    throw new Error('Amazon Creators API credentials are not configured.');
  }
  const credKey = `${clientId}:${credVersion}`;
  if (amazonTokenCache.token && amazonTokenCache.credKey === credKey && Date.now() < amazonTokenCache.expiresAt - 60_000) {
    return amazonTokenCache.token;
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const resp = await fetch('https://api.amazon.co.uk/auth/o2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
        scope: 'creatorsapi::default'
      }),
      redirect: 'error',
      signal: ctrl.signal
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.access_token) {
      throw new Error(data?.error_description || data?.error || `Amazon OAuth responded HTTP ${resp.status}`);
    }
    const ttlMs = (Number(data.expires_in) > 0 ? Number(data.expires_in) : 3600) * 1000;
    amazonTokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + ttlMs,
      credKey
    };
    return data.access_token;
  } finally {
    clearTimeout(timer);
  }
}

async function callAmazonCreatorsGetItems(itemIds) {
  const token = await getAmazonCreatorsAccessToken();
  const marketplace = (process.env.AMAZON_MARKETPLACE || 'www.amazon.in').trim();
  const partnerTag = (process.env.AMAZON_PARTNER_TAG || '').trim();
  const credVersion = (process.env.AMAZON_CREATORS_CREDENTIAL_VERSION || '3.2').trim();
  const authHeader = credVersion.startsWith('2.')
    ? `Bearer ${token}, Version ${credVersion}`
    : `Bearer ${token}`;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const resp = await fetch('https://creatorsapi.amazon/catalog/v1/getItems', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'x-marketplace': marketplace
      },
      body: JSON.stringify({
        itemIds: itemIds.slice(0, 10),
        partnerTag,
        marketplace,
        resources: [
          'images.primary.large',
          'itemInfo.title',
          'offersV2.listings.price',
          'offersV2.listings.availability'
        ]
      }),
      redirect: 'error',
      signal: ctrl.signal
    });
    const data = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, data };
  } finally {
    clearTimeout(timer);
  }
}

// Check real authorized API credentials from server environment variables ONLY (never leaks secret values!)
export function getSupplierIntegrationStatus() {
  const env = process.env;
  const amazonReady = Boolean(
    env.AMAZON_CREATORS_CREDENTIAL_ID &&
    env.AMAZON_CREATORS_CREDENTIAL_SECRET &&
    env.AMAZON_PARTNER_TAG
  );
  const flipkartReady = Boolean(
    env.FLIPKART_AFFILIATE_ID &&
    env.FLIPKART_AFFILIATE_TOKEN
  );
  const customReady = Boolean(
    env.CUSTOM_SUPPLIER_API_URL &&
    env.CUSTOM_SUPPLIER_API_KEY &&
    isValidHttpsUrl(env.CUSTOM_SUPPLIER_API_URL)
  );

  return [
    {
      id: 'amazon',
      name: 'Amazon Creators API (India)',
      integrationType: 'authorized_api',
      configured: amazonReady,
      status: amazonReady ? 'Connected' : 'Pending',
      requiredEnvVars: [
        'AMAZON_CREATORS_CREDENTIAL_ID',
        'AMAZON_CREATORS_CREDENTIAL_SECRET',
        'AMAZON_PARTNER_TAG',
        'AMAZON_MARKETPLACE'
      ],
      supportsAutoSync: amazonReady,
      note: amazonReady
        ? 'Server credentials detected. Authorized Amazon Creators API v3.2 for India (www.amazon.in) sync is ready.'
        : 'Pending — configure Amazon Creators API v3.2 for India (www.amazon.in) credentials as Cloud Run env vars/secrets.'
    },
    {
      id: 'flipkart',
      name: 'Flipkart Affiliate API',
      integrationType: 'authorized_api',
      configured: flipkartReady,
      status: flipkartReady ? 'Connected' : 'Pending',
      requiredEnvVars: ['FLIPKART_AFFILIATE_ID', 'FLIPKART_AFFILIATE_TOKEN'],
      supportsAutoSync: flipkartReady,
      note: flipkartReady
        ? 'Server credentials detected. Authorized Flipkart feed sync is ready.'
        : 'Pending — configure Flipkart Affiliate API ID & Token as Cloud Run env vars/secrets.'
    },
    {
      id: 'custom',
      name: 'Custom Wholesale Supplier API',
      integrationType: 'authorized_api',
      configured: customReady,
      status: customReady ? 'Connected' : 'Pending',
      requiredEnvVars: ['CUSTOM_SUPPLIER_API_URL', 'CUSTOM_SUPPLIER_API_KEY'],
      supportsAutoSync: customReady,
      note: customReady
        ? 'Custom supplier HTTPS endpoint & API key detected on server.'
        : 'Pending — set CUSTOM_SUPPLIER_API_URL (HTTPS) and CUSTOM_SUPPLIER_API_KEY on Cloud Run.'
    },
    {
      id: 'meesho',
      name: 'Meesho',
      integrationType: 'manual_only',
      configured: false,
      status: 'Manual',
      requiredEnvVars: [],
      supportsAutoSync: false,
      note: 'No public self-serve product sync API. Manage manually or via CSV bulk upload.'
    },
    {
      id: 'shopsy',
      name: 'Shopsy',
      integrationType: 'manual_only',
      configured: false,
      status: 'Manual',
      requiredEnvVars: [],
      supportsAutoSync: false,
      note: 'No public self-serve product sync API. Manage manually or via CSV bulk upload.'
    },
    {
      id: 'stopover',
      name: 'Stopover App (Custom Jersey & T-Shirt Printing)',
      integrationType: 'manual_only',
      configured: false,
      status: 'Manual',
      requiredEnvVars: [],
      supportsAutoSync: false,
      note: 'Kept separate for manual owner fulfillment via Stopover App.'
    }
  ];
}

function timingSafeSecretMatch(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string' || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createEcommerceRouter({ db, requireAdmin }) {
  const router = express.Router();
  const ALLOWED_SYNC_FREQS = new Set([60, 360, 720, 1440]);

  async function runSupplierSync(supplierId, triggeredBy) {
    const entry = getSupplierIntegrationStatus().find((s) => s.id === supplierId);
    if (!entry) return { statusCode: 404, body: { error: 'Unknown supplier integration ID.' } };

    const now = new Date().toISOString();

    if (!entry.configured) {
      const reason = entry.integrationType === 'manual_only'
        ? `${entry.name} uses manual / CSV management only (no unauthorized API integration).`
        : `Authorized ${entry.name} credentials are not configured on Cloud Run. No fake products or mock sync data were generated.`;
      try {
        await db.collection('sync_logs').add({
          supplierId,
          supplierName: entry.name,
          action: 'catalog_sync',
          status: 'skipped_unconfigured',
          configured: false,
          updatedCount: 0,
          createdCount: 0,
          errorMessage: reason,
          triggeredBy,
          createdAt: now
        });
        await db.collection('ecommerce_settings').doc('default').set({
          lastSyncAt: now,
          lastSyncStatus: 'skipped_unconfigured'
        }, { merge: true });
      } catch (err) {
        console.error('sync_logs write error:', err?.message || err);
      }
      return {
        statusCode: 503,
        body: {
          ok: false,
          configured: false,
          status: entry.status,
          supplierId,
          requiredEnvVars: entry.requiredEnvVars,
          message: reason
        }
      };
    }

    // Real Custom Wholesale Supplier JSON feed sync (never deletes existing products or orders)
    if (supplierId === 'custom') {
      try {
        const safeUrl = await assertSafeExternalHttpsUrl(process.env.CUSTOM_SUPPLIER_API_URL);
        const sSnap = await db.collection('ecommerce_settings').doc('default').get();
        const markupPercent = sSnap.exists && Number.isFinite(Number(sSnap.data()?.defaultMarkupPercent))
          ? Number(sSnap.data().defaultMarkupPercent)
          : 25;

        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 10000);
        const resp = await fetch(safeUrl, {
          method: 'GET',
          headers: { Authorization: `Bearer ${process.env.CUSTOM_SUPPLIER_API_KEY}`, Accept: 'application/json' },
          redirect: 'error',
          signal: ctrl.signal
        });
        clearTimeout(timer);

        if (!resp.ok) {
          throw new Error(`Supplier API responded HTTP ${resp.status}`);
        }
        const payload = await resp.json();
        const items = Array.isArray(payload) ? payload : (Array.isArray(payload?.products) ? payload.products : []);
        let updatedCount = 0;
        let createdCount = 0;

        for (const item of items.slice(0, 200)) {
          const sku = sanitizeText(item.sku || item.id || item.code || '', 80);
          const title = sanitizeText(item.title || item.name || '', 140);
          if (!sku || !title) continue;
          const baseCost = Number(item.purchasePrice ?? item.cost ?? item.price ?? 0);
          const shippingCost = Number(item.shippingCost ?? 0);
          const stockQty = Number.isFinite(Number(item.stockQty ?? item.stock))
            ? Math.max(0, Math.round(Number(item.stockQty ?? item.stock)))
            : (item.inStock === false ? 0 : 10);
          const sellingPrice = Number(item.sellingPrice) > 0
            ? Math.round(Number(item.sellingPrice))
            : Math.round((Math.max(0, baseCost) + Math.max(0, shippingCost)) * (1 + markupPercent / 100));
          if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) continue;

          const existingCostSnap = await db.collection('product_costs').where('supplierCode', '==', sku).limit(1).get();
          if (!existingCostSnap.empty) {
            const pid = existingCostSnap.docs[0].id;
            const batch = db.batch();
            batch.set(db.collection('products').doc(pid), {
              sellingPrice,
              stockQty,
              inStock: stockQty > 0,
              updatedAt: now
            }, { merge: true });
            batch.set(db.collection('product_costs').doc(pid), {
              baseCost: Math.max(0, Math.round(baseCost)),
              shippingCost: Math.max(0, Math.round(shippingCost)),
              updatedAt: now
            }, { merge: true });
            batch.set(db.collection('inventory').doc(pid), {
              productId: pid,
              sku,
              quantityAvailable: stockQty,
              updatedAt: now
            }, { merge: true });
            await batch.commit();
            updatedCount += 1;
          } else {
            const category = ALLOWED_CATS.has(item.category) ? item.category : 'home_gadgets';
            const img = sanitizeText(item.image || (Array.isArray(item.images) ? item.images[0] : ''), 400);
            if (!isValidHttpsUrl(img) && !(img.startsWith('/') && !img.startsWith('//'))) continue;
            const ref = db.collection('products').doc();
            const batch = db.batch();
            batch.set(ref, {
              title,
              titleHi: sanitizeText(item.titleHi || title, 140),
              category,
              businessModel: 'dropshipping',
              affiliateUrl: '',
              affiliatePlatform: '',
              mrp: Number(item.mrp) > sellingPrice ? Math.round(Number(item.mrp)) : Math.round(sellingPrice * 1.25),
              sellingPrice,
              sizes: Array.isArray(item.sizes) && item.sizes.length ? item.sizes.slice(0, 12).map((s) => sanitizeText(s, 24)) : ['Free Size'],
              colors: Array.isArray(item.colors) ? item.colors.slice(0, 12).map((c) => sanitizeText(c, 32)) : [],
              images: [img],
              stockQty,
              rating: 0,
              reviewCount: 0,
              inStock: stockQty > 0,
              isActive: true,
              badge: 'Synced',
              description: sanitizeText(item.description || '', 500),
              sortOrder: 60,
              updatedAt: now
            });
            batch.set(db.collection('product_costs').doc(ref.id), {
              supplierSource: 'Custom Supplier API',
              supplierCode: sku,
              baseCost: Math.max(0, Math.round(baseCost)),
              shippingCost: Math.max(0, Math.round(shippingCost)),
              commissionPercent: 0,
              updatedAt: now
            });
            batch.set(db.collection('inventory').doc(ref.id), {
              productId: ref.id,
              sku,
              quantityAvailable: stockQty,
              reorderLevel: 5,
              warehouseLocation: 'Custom Supplier API',
              updatedAt: now
            });
            await batch.commit();
            createdCount += 1;
          }
        }

        await db.collection('sync_logs').add({
          supplierId,
          supplierName: entry.name,
          action: 'catalog_sync',
          status: 'success',
          configured: true,
          updatedCount,
          createdCount,
          errorMessage: '',
          triggeredBy,
          createdAt: now
        });
        await db.collection('ecommerce_settings').doc('default').set({
          lastSyncAt: now,
          lastSyncStatus: 'success'
        }, { merge: true });

        return {
          statusCode: 200,
          body: {
            ok: true,
            configured: true,
            status: 'Connected',
            supplierId,
            updatedCount,
            createdCount,
            message: `Sync complete: ${updatedCount} updated, ${createdCount} added (no existing orders/products deleted).`
          }
        };
      } catch (err) {
        const msg = err?.message || 'Sync failed';
        await db.collection('sync_logs').add({
          supplierId,
          supplierName: entry.name,
          action: 'catalog_sync',
          status: 'error',
          configured: true,
          updatedCount: 0,
          createdCount: 0,
          errorMessage: sanitizeText(msg, 300),
          triggeredBy,
          createdAt: now
        });
        await db.collection('ecommerce_settings').doc('default').set({
          lastSyncAt: now,
          lastSyncStatus: 'error'
        }, { merge: true });
        return { statusCode: 502, body: { ok: false, status: 'Error', supplierId, message: msg } };
      }
    }

    // Real Amazon Creators API (India) getItems sync
    if (supplierId === 'amazon') {
      try {
        const costSnap = await db.collection('product_costs').where('supplierSource', '==', 'Amazon').get();
        const asinMap = new Map();
        for (const d of costSnap.docs) {
          const code = sanitizeText(d.data()?.supplierCode || '', 20).toUpperCase();
          if (/^[A-Z0-9]{10}$/.test(code)) {
            asinMap.set(code, d.id);
          }
        }
        const asins = Array.from(asinMap.keys());
        let updatedCount = 0;

        if (asins.length === 0) {
          // Verify token + catalog endpoint reachability even when no ASINs are linked yet
          const probe = await callAmazonCreatorsGetItems(['B08N5WRWNW']);
          if (!probe.ok) {
            throw new Error(probe.data?.errors?.[0]?.message || `Amazon Creators API responded HTTP ${probe.status}`);
          }
        } else {
          for (let i = 0; i < asins.length; i += 10) {
            const chunk = asins.slice(i, i + 10);
            const resData = await callAmazonCreatorsGetItems(chunk);
            if (!resData.ok) {
              throw new Error(resData.data?.errors?.[0]?.message || `Amazon Creators API responded HTTP ${resData.status}`);
            }
            const items = resData.data?.itemsResult?.items || [];
            for (const item of items) {
              const asin = String(item?.asin || '').toUpperCase();
              const pid = asinMap.get(asin);
              if (!pid) continue;
              const listing = item?.offersV2?.listings?.[0];
              const amount = Number(listing?.price?.money?.amount ?? listing?.price?.amount);
              const availType = String(listing?.availability?.type || '').toUpperCase();
              const inStock = availType ? availType !== 'OUT_OF_STOCK' : true;
              const patch = { inStock, updatedAt: now };
              if (Number.isFinite(amount) && amount > 0) {
                patch.sellingPrice = Math.round(amount);
              }
              await db.collection('products').doc(pid).set(patch, { merge: true });
              updatedCount += 1;
            }
          }
        }

        await db.collection('sync_logs').add({
          supplierId,
          supplierName: entry.name,
          action: 'catalog_sync',
          status: 'success',
          configured: true,
          updatedCount,
          createdCount: 0,
          errorMessage: '',
          triggeredBy,
          createdAt: now
        });
        await db.collection('ecommerce_settings').doc('default').set({
          lastSyncAt: now,
          lastSyncStatus: 'success'
        }, { merge: true });

        return {
          statusCode: 200,
          body: {
            ok: true,
            configured: true,
            status: 'Connected',
            supplierId,
            updatedCount,
            createdCount: 0,
            message: `Amazon Creators API (India) sync complete: ${updatedCount} updated.`
          }
        };
      } catch (err) {
        const msg = err?.message || 'Amazon Creators API sync failed';
        await db.collection('sync_logs').add({
          supplierId,
          supplierName: entry.name,
          action: 'catalog_sync',
          status: 'error',
          configured: true,
          updatedCount: 0,
          createdCount: 0,
          errorMessage: sanitizeText(msg, 300),
          triggeredBy,
          createdAt: now
        });
        await db.collection('ecommerce_settings').doc('default').set({
          lastSyncAt: now,
          lastSyncStatus: 'error'
        }, { merge: true });
        return { statusCode: 502, body: { ok: false, status: 'Error', supplierId, message: msg } };
      }
    }

    // Real Flipkart Affiliate API check
    if (supplierId === 'flipkart') {
      try {
        const affId = encodeURIComponent(process.env.FLIPKART_AFFILIATE_ID.trim());
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
        const resp = await fetch(`https://affiliate-api.flipkart.net/affiliate/api/${affId}.json`, {
          method: 'GET',
          headers: {
            'Fk-Affiliate-Id': process.env.FLIPKART_AFFILIATE_ID.trim(),
            'Fk-Affiliate-Token': process.env.FLIPKART_AFFILIATE_TOKEN.trim(),
            Accept: 'application/json'
          },
          redirect: 'error',
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (!resp.ok) {
          throw new Error(`Flipkart Affiliate API responded HTTP ${resp.status}`);
        }
        await db.collection('sync_logs').add({
          supplierId,
          supplierName: entry.name,
          action: 'catalog_sync',
          status: 'success',
          configured: true,
          updatedCount: 0,
          createdCount: 0,
          errorMessage: '',
          triggeredBy,
          createdAt: now
        });
        await db.collection('ecommerce_settings').doc('default').set({
          lastSyncAt: now,
          lastSyncStatus: 'success'
        }, { merge: true });
        return {
          statusCode: 200,
          body: {
            ok: true,
            configured: true,
            status: 'Connected',
            supplierId,
            updatedCount: 0,
            createdCount: 0,
            message: 'Flipkart Affiliate API feed directory verified.'
          }
        };
      } catch (err) {
        const msg = err?.message || 'Flipkart Affiliate API sync failed';
        await db.collection('sync_logs').add({
          supplierId,
          supplierName: entry.name,
          action: 'catalog_sync',
          status: 'error',
          configured: true,
          updatedCount: 0,
          createdCount: 0,
          errorMessage: sanitizeText(msg, 300),
          triggeredBy,
          createdAt: now
        });
        return { statusCode: 502, body: { ok: false, status: 'Error', supplierId, message: msg } };
      }
    }

    return {
      statusCode: 503,
      body: { ok: false, status: 'Pending', supplierId, message: `${entry.name} sync is not available.` }
    };
  }

  // Scheduled sync endpoint for Cloud Scheduler / GitHub Actions (mounted BEFORE requireAdmin)
  router.post('/cron/sync', async (req, res) => {
    const expectedSecret = process.env.ECOMMERCE_SYNC_SECRET || '';
    if (!expectedSecret) {
      return res.status(503).json({
        ok: false,
        status: 'Pending',
        error: 'ECOMMERCE_SYNC_SECRET is not configured on the server.'
      });
    }

    const headerSecret = req.get('x-scheduler-secret') || '';
    const authHeader = req.get('authorization') || '';
    const bearerSecret = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const provided = headerSecret || bearerSecret;

    if (!timingSafeSecretMatch(provided, expectedSecret)) {
      return res.status(401).json({ ok: false, error: 'Unauthorized scheduler request.' });
    }

    const now = new Date().toISOString();
    try {
      const snap = await db.collection('ecommerce_settings').doc('default').get();
      const data = snap.exists ? snap.data() : {};
      const autoSyncEnabled = Boolean(data.autoSyncEnabled);

      if (autoSyncEnabled !== true) {
        await db.collection('sync_logs').add({
          supplierId: 'scheduler',
          supplierName: 'Scheduled Sync',
          action: 'cron_sync',
          status: 'skipped_auto_sync_off',
          configured: false,
          updatedCount: 0,
          createdCount: 0,
          errorMessage: 'Auto-sync is disabled in ecommerce_settings/default.',
          triggeredBy: 'scheduler',
          createdAt: now
        });
        return res.status(200).json({ ok: true, skipped: true, reason: 'auto_sync_disabled' });
      }

      const freq = Number(data.syncFrequencyMinutes);
      const syncFrequencyMinutes = ALLOWED_SYNC_FREQS.has(freq) ? freq : 360;
      const force = req.body?.force === true;
      if (!force && data.lastSyncAt) {
        const lastMs = Date.parse(data.lastSyncAt);
        if (Number.isFinite(lastMs) && Date.now() - lastMs < syncFrequencyMinutes * 60_000) {
          await db.collection('sync_logs').add({
            supplierId: 'scheduler',
            supplierName: 'Scheduled Sync',
            action: 'cron_sync',
            status: 'skipped_interval_not_elapsed',
            configured: true,
            updatedCount: 0,
            createdCount: 0,
            errorMessage: `Sync interval (${syncFrequencyMinutes}m) has not elapsed yet.`,
            triggeredBy: 'scheduler',
            createdAt: now
          });
          return res.status(200).json({ ok: true, skipped: true, reason: 'interval_not_elapsed' });
        }
      }

      const configuredProviders = getSupplierIntegrationStatus()
        .filter((s) => s.integrationType === 'authorized_api' && s.configured);

      if (configuredProviders.length === 0) {
        await db.collection('sync_logs').add({
          supplierId: 'scheduler',
          supplierName: 'Scheduled Sync',
          action: 'cron_sync',
          status: 'skipped_unconfigured',
          configured: false,
          updatedCount: 0,
          createdCount: 0,
          errorMessage: 'No authorized supplier credentials configured.',
          triggeredBy: 'scheduler',
          createdAt: now
        });
        await db.collection('ecommerce_settings').doc('default').set({
          lastSyncAt: now,
          lastSyncStatus: 'skipped_unconfigured'
        }, { merge: true });
        return res.status(503).json({
          ok: false,
          skipped: true,
          status: 'Pending',
          reason: 'No authorized supplier credentials configured'
        });
      }

      const results = [];
      let anySuccess = false;
      for (const provider of configuredProviders) {
        const out = await runSupplierSync(provider.id, 'scheduler');
        if (out.statusCode === 200) anySuccess = true;
        results.push({ supplierId: provider.id, statusCode: out.statusCode, ...out.body });
      }

      await db.collection('ecommerce_settings').doc('default').set({
        lastSyncAt: new Date().toISOString(),
        lastSyncStatus: anySuccess ? 'success' : 'error'
      }, { merge: true });

      return res.status(anySuccess ? 200 : 502).json({
        ok: anySuccess,
        skipped: false,
        results
      });
    } catch (err) {
      console.error('POST /api/ecommerce/cron/sync error:', err?.message || err);
      return res.status(500).json({ ok: false, error: 'Scheduled sync failed.' });
    }
  });

  // Strictly admin-only for all confidential commerce, supplier, margin, CSV & API routes
  router.use(requireAdmin);

  // 1. Storefront, Markup & Auto-Sync Settings (non-secret config stored in Firestore)
  router.get('/settings', async (_req, res) => {
    try {
      const snap = await db.collection('ecommerce_settings').doc('default').get();
      const data = snap.exists ? snap.data() : {};
      const freq = Number(data.syncFrequencyMinutes);
      res.json({
        ok: true,
        settings: {
          hideOutOfStock: Boolean(data.hideOutOfStock),
          defaultMarkupPercent: Number.isFinite(Number(data.defaultMarkupPercent)) ? Number(data.defaultMarkupPercent) : 25,
          autoSyncEnabled: Boolean(data.autoSyncEnabled),
          syncFrequencyMinutes: ALLOWED_SYNC_FREQS.has(freq) ? freq : 360,
          customSupplierName: sanitizeText(data.customSupplierName || '', 100),
          customSupplierApiUrl: sanitizeText(data.customSupplierApiUrl || '', 300),
          lastSyncAt: data.lastSyncAt || null,
          lastSyncStatus: data.lastSyncStatus || 'never',
          updatedAt: data.updatedAt || null
        }
      });
    } catch (err) {
      console.error('GET /api/ecommerce/settings error:', err?.message || err);
      res.status(500).json({ error: 'Failed to load ecommerce settings.' });
    }
  });

  router.put('/settings', async (req, res) => {
    const b = req.body || {};
    const defaultMarkupPercent = Number(b.defaultMarkupPercent);
    if (!Number.isFinite(defaultMarkupPercent) || defaultMarkupPercent < 0 || defaultMarkupPercent > 500) {
      return res.status(400).json({ error: 'Default markup % must be between 0 and 500.' });
    }
    const reqFreq = Number(b.syncFrequencyMinutes ?? 360);
    const syncFrequencyMinutes = ALLOWED_SYNC_FREQS.has(reqFreq) ? reqFreq : 360;
    const customSupplierApiUrl = sanitizeText(b.customSupplierApiUrl || '', 300);
    if (customSupplierApiUrl && !isValidHttpsUrl(customSupplierApiUrl)) {
      return res.status(400).json({ error: 'Custom supplier API URL must be valid HTTPS.' });
    }
    const doc = {
      hideOutOfStock: Boolean(b.hideOutOfStock),
      defaultMarkupPercent: Math.round(defaultMarkupPercent * 10) / 10,
      autoSyncEnabled: Boolean(b.autoSyncEnabled),
      syncFrequencyMinutes,
      customSupplierName: sanitizeText(b.customSupplierName || '', 100),
      customSupplierApiUrl,
      updatedAt: new Date().toISOString()
    };
    try {
      await db.collection('ecommerce_settings').doc('default').set(doc, { merge: true });
      res.json({ ok: true, settings: doc });
    } catch (err) {
      console.error('PUT /api/ecommerce/settings error:', err?.message || err);
      res.status(500).json({ error: 'Failed to save ecommerce settings.' });
    }
  });

  // 2. Authorized API Settings & Status (NEVER returns secret values)
  router.get('/integrations/status', (_req, res) => {
    res.json({
      ok: true,
      database: 'Cloud Firestore Enterprise (digital-seva-hub-db)',
      mockMode: false,
      integrations: getSupplierIntegrationStatus()
    });
  });

  router.get('/api-settings', (_req, res) => {
    res.json({
      ok: true,
      mockMode: false,
      providers: getSupplierIntegrationStatus().filter((s) => s.integrationType === 'authorized_api')
    });
  });

  // Honest Test Connection endpoint — NEVER simulates successful connections!
  router.post('/api-settings/test/:provider', async (req, res) => {
    const providerId = sanitizeText(req.params.provider, 40).toLowerCase();
    const entry = getSupplierIntegrationStatus().find((s) => s.id === providerId && s.integrationType === 'authorized_api');
    if (!entry) return res.status(404).json({ error: 'Unknown API provider.' });

    const now = new Date().toISOString();
    if (!entry.configured) {
      try {
        await db.collection('sync_logs').add({
          supplierId: providerId,
          action: 'test_connection',
          status: 'pending_credentials',
          configured: false,
          triggeredBy: req.adminUser?.email || 'admin',
          createdAt: now
        });
      } catch {}
      return res.status(503).json({
        ok: false,
        connected: false,
        status: 'Pending',
        provider: providerId,
        requiredEnvVars: entry.requiredEnvVars,
        message: `${entry.name} credentials are not configured on the server. Connection test skipped — no simulated success returned.`
      });
    }

    // Real outbound probe for Custom Supplier API (SSRF-guarded)
    if (providerId === 'custom') {
      try {
        const safeUrl = await assertSafeExternalHttpsUrl(process.env.CUSTOM_SUPPLIER_API_URL);
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 6000);
        const r = await fetch(safeUrl, {
          method: 'GET',
          headers: { Authorization: `Bearer ${process.env.CUSTOM_SUPPLIER_API_KEY}` },
          redirect: 'error',
          signal: ctrl.signal
        });
        clearTimeout(timer);
        const connected = r.ok;
        await db.collection('sync_logs').add({
          supplierId: providerId,
          action: 'test_connection',
          status: connected ? 'connected' : `http_${r.status}`,
          configured: true,
          triggeredBy: req.adminUser?.email || 'admin',
          createdAt: now
        });
        return res.status(connected ? 200 : 502).json({
          ok: connected,
          connected,
          status: connected ? 'Connected' : 'Pending',
          httpStatus: r.status,
          message: connected
            ? `Custom Supplier API responded HTTP ${r.status}.`
            : `Custom Supplier API returned HTTP ${r.status}. Verify endpoint and key.`
        });
      } catch (err) {
        return res.status(502).json({
          ok: false,
          connected: false,
          status: 'Pending',
          message: `Could not reach Custom Supplier API: ${err?.message || 'Network error'}`
        });
      }
    }

    // Real outbound OAuth 2.0 + getItems probe for Amazon Creators API (India)
    if (providerId === 'amazon') {
      try {
        const probe = await callAmazonCreatorsGetItems(['B08N5WRWNW']);
        const connected = probe.ok;
        await db.collection('sync_logs').add({
          supplierId: providerId,
          action: 'test_connection',
          status: connected ? 'connected' : `http_${probe.status}`,
          configured: true,
          triggeredBy: req.adminUser?.email || 'admin',
          createdAt: now
        });
        return res.status(connected ? 200 : 502).json({
          ok: connected,
          connected,
          status: connected ? 'Connected' : 'Pending',
          httpStatus: probe.status,
          provider: providerId,
          message: connected
            ? `Amazon Creators API (India) verified HTTP ${probe.status}.`
            : `Amazon Creators API (India) returned HTTP ${probe.status}: ${probe.data?.errors?.[0]?.message || 'Verify credentials and 30-day eligibility.'}`
        });
      } catch (err) {
        try {
          await db.collection('sync_logs').add({
            supplierId: providerId,
            action: 'test_connection',
            status: 'error',
            configured: true,
            errorMessage: sanitizeText(err?.message || 'OAuth/API error', 300),
            triggeredBy: req.adminUser?.email || 'admin',
            createdAt: now
          });
        } catch {}
        return res.status(502).json({
          ok: false,
          connected: false,
          status: 'Pending',
          provider: providerId,
          message: `Amazon Creators API (India) connection failed: ${err?.message || 'Network error'}`
        });
      }
    }

    // Real outbound check for Flipkart Affiliate API
    if (providerId === 'flipkart') {
      try {
        const affId = encodeURIComponent(process.env.FLIPKART_AFFILIATE_ID.trim());
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
        const r = await fetch(`https://affiliate-api.flipkart.net/affiliate/api/${affId}.json`, {
          method: 'GET',
          headers: {
            'Fk-Affiliate-Id': process.env.FLIPKART_AFFILIATE_ID.trim(),
            'Fk-Affiliate-Token': process.env.FLIPKART_AFFILIATE_TOKEN.trim(),
            Accept: 'application/json'
          },
          redirect: 'error',
          signal: ctrl.signal
        });
        clearTimeout(timer);
        const connected = r.ok;
        await db.collection('sync_logs').add({
          supplierId: providerId,
          action: 'test_connection',
          status: connected ? 'connected' : `http_${r.status}`,
          configured: true,
          triggeredBy: req.adminUser?.email || 'admin',
          createdAt: now
        });
        return res.status(connected ? 200 : 502).json({
          ok: connected,
          connected,
          status: connected ? 'Connected' : 'Pending',
          httpStatus: r.status,
          provider: providerId,
          message: connected
            ? `Flipkart Affiliate API responded HTTP ${r.status}.`
            : `Flipkart Affiliate API returned HTTP ${r.status}. Verify Affiliate ID & Token.`
        });
      } catch (err) {
        return res.status(502).json({
          ok: false,
          connected: false,
          status: 'Pending',
          provider: providerId,
          message: `Could not reach Flipkart Affiliate API: ${err?.message || 'Network error'}`
        });
      }
    }

    return res.status(503).json({
      ok: false,
      connected: false,
      status: 'Pending',
      provider: providerId,
      message: `${entry.name} connection probe is not available.`
    });
  });

  // 3. Sync History & Error Logs (latest 50, admin-only)
  router.get('/sync-logs', async (_req, res) => {
    try {
      const snap = await db.collection('sync_logs').orderBy('createdAt', 'desc').limit(50).get();
      res.json({ ok: true, logs: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
    } catch (err) {
      // Fallback if index/field ordering isn't available yet
      try {
        const snap = await db.collection('sync_logs').limit(50).get();
        const logs = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
        res.json({ ok: true, logs });
      } catch (e2) {
        console.error('GET /api/ecommerce/sync-logs error:', e2?.message || err?.message || e2);
        res.status(500).json({ error: 'Failed to load sync logs.' });
      }
    }
  });

  // 3b. Trigger authorized catalogue / price / stock sync (strictly refuses mock data if unconfigured)
  router.post('/integrations/sync/:supplierId', async (req, res) => {
    const supplierId = sanitizeText(req.params.supplierId, 40).toLowerCase();
    const triggeredBy = req.adminUser?.email || 'admin';
    const out = await runSupplierSync(supplierId, triggeredBy);
    return res.status(out.statusCode).json(out.body);
  });

  // 4. CSV Bulk Product Upload (with configurable profit markup %, formula neutralization & SKU upsert)
  router.post('/import-csv', async (req, res) => {
    const csvText = typeof req.body?.csvText === 'string' ? req.body.csvText : '';
    if (!csvText.trim()) return res.status(400).json({ error: 'CSV content is required.' });
    if (csvText.length > 500_000) return res.status(400).json({ error: 'CSV file is too large (max 500 KB).' });

    const rawMarkup = req.body?.defaultMarkupPercent;
    const hasMarkup = rawMarkup !== undefined && rawMarkup !== null && String(rawMarkup).trim() !== '';
    let markupPercent = 25;
    if (hasMarkup) {
      const parsedMarkup = Number(rawMarkup);
      if (!Number.isFinite(parsedMarkup) || parsedMarkup < 0 || parsedMarkup > 500) {
        return res.status(400).json({ error: 'defaultMarkupPercent must be between 0 and 500.' });
      }
      markupPercent = parsedMarkup;
    } else {
      const sSnap = await db.collection('ecommerce_settings').doc('default').get();
      if (sSnap.exists && Number.isFinite(Number(sSnap.data()?.defaultMarkupPercent))) {
        markupPercent = Number(sSnap.data().defaultMarkupPercent);
      }
    }

    const { rows } = parseCsvRows(csvText);
    if (!rows.length) {
      return res.status(400).json({ error: 'CSV must include a header row and at least one product row.' });
    }
    if (rows.length > 200) {
      return res.status(400).json({ error: 'Maximum 200 products per CSV upload.' });
    }

    const now = new Date().toISOString();
    let created = 0;
    let updated = 0;
    const errors = [];
    const seenSkus = new Set();

    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      const rowNum = i + 2;
      const title = sanitizeCsvCell(r.title || r.name || '', 140);
      const category = ALLOWED_CATS.has((r.category || '').toLowerCase()) ? r.category.toLowerCase() : null;
      const businessModel = ALLOWED_MODELS.has((r.business_model || r.model || '').toLowerCase())
        ? (r.business_model || r.model).toLowerCase()
        : 'reselling';

      if (!title || !category) {
        errors.push(`Row ${rowNum}: Valid title and category (women, men, kids, home_gadgets) required.`);
        continue;
      }

      const sku = sanitizeCsvCell(r.sku || r.supplier_code || '', 80);
      if (sku) {
        const skuKey = sku.toLowerCase();
        if (seenSkus.has(skuKey)) {
          errors.push(`Row ${rowNum}: Duplicate SKU "${sku}" in CSV.`);
          continue;
        }
        seenSkus.add(skuKey);
      }

      const baseCost = Number(r.purchase_price || r.base_cost || 0);
      const shippingCost = Number(r.shipping_cost || 0);
      const commissionPercent = Number(r.commission_percent || 0);
      let sellingPrice = Number(r.selling_price || 0);
      if ((!Number.isFinite(sellingPrice) || sellingPrice <= 0) && baseCost > 0) {
        sellingPrice = Math.round((baseCost + Math.max(0, shippingCost)) * (1 + markupPercent / 100));
      }
      const mrp = Number(r.mrp || 0) > 0 ? Math.round(Number(r.mrp)) : Math.round(sellingPrice * 1.25);

      if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
        errors.push(`Row ${rowNum}: Provide selling_price or purchase_price > 0.`);
        continue;
      }

      const affiliateUrl = sanitizeText(r.affiliate_url || '', 500);
      if (businessModel === 'affiliate' && !isValidHttpsUrl(affiliateUrl)) {
        errors.push(`Row ${rowNum}: Affiliate row requires a valid HTTPS affiliate_url.`);
        continue;
      }

      const rawImages = (r.images || r.image || '').split(/[|;]/).map((s) => s.trim())
        .filter((u) => (u.startsWith('/') && !u.startsWith('//')) || isValidHttpsUrl(u))
        .slice(0, 8);
      if (!rawImages.length) {
        errors.push(`Row ${rowNum}: Provide at least one valid image path (/images/...) or HTTPS URL.`);
        continue;
      }

      const sizes = (r.sizes || 'Free Size').split(/[|;]/).map((s) => sanitizeCsvCell(s, 24)).filter(Boolean).slice(0, 12);
      const colors = (r.colors || r.colours || '').split(/[|;]/).map((s) => sanitizeCsvCell(s, 32)).filter(Boolean).slice(0, 12);
      const stockQty = r.stock !== undefined && r.stock !== '' && Number.isFinite(Number(r.stock))
        ? Math.max(0, Math.round(Number(r.stock)))
        : 10;
      const supplierSource = sanitizeCsvCell(r.supplier || r.supplier_source || 'Meesho', 80);

      try {
        const existingCostSnap = sku
          ? await db.collection('product_costs').where('supplierCode', '==', sku).limit(1).get()
          : { empty: true, docs: [] };

        if (!existingCostSnap.empty) {
          const pid = existingCostSnap.docs[0].id;
          const batch = db.batch();
          batch.set(db.collection('products').doc(pid), {
            sellingPrice: Math.round(sellingPrice),
            mrp,
            stockQty,
            inStock: stockQty > 0,
            updatedAt: now
          }, { merge: true });
          batch.set(db.collection('product_costs').doc(pid), {
            supplierSource,
            supplierCode: sku,
            baseCost: Math.max(0, Math.round(Number.isFinite(baseCost) ? baseCost : 0)),
            shippingCost: Math.max(0, Math.round(Number.isFinite(shippingCost) ? shippingCost : 0)),
            commissionPercent: Math.max(0, Math.min(100, Number.isFinite(commissionPercent) ? commissionPercent : 0)),
            updatedAt: now
          }, { merge: true });
          batch.set(db.collection('inventory').doc(pid), {
            productId: pid,
            sku,
            quantityAvailable: stockQty,
            warehouseLocation: supplierSource,
            updatedAt: now
          }, { merge: true });
          await batch.commit();
          updated += 1;
        } else {
          const ref = db.collection('products').doc();
          const batch = db.batch();
          batch.set(ref, {
            title,
            titleHi: sanitizeCsvCell(r.title_hi || title, 140),
            category,
            businessModel,
            affiliateUrl: businessModel === 'affiliate' ? affiliateUrl : '',
            affiliatePlatform: businessModel === 'affiliate' ? supplierSource : '',
            mrp,
            sellingPrice: Math.round(sellingPrice),
            sizes: sizes.length ? sizes : ['Free Size'],
            colors,
            images: rawImages,
            stockQty,
            rating: 0,
            reviewCount: 0,
            inStock: stockQty > 0,
            isActive: true,
            badge: sanitizeCsvCell(r.badge || '', 40),
            description: sanitizeCsvCell(r.description || '', 500),
            sortOrder: 50,
            updatedAt: now
          });
          batch.set(db.collection('product_costs').doc(ref.id), {
            supplierSource,
            supplierCode: sku,
            baseCost: Math.max(0, Math.round(Number.isFinite(baseCost) ? baseCost : 0)),
            shippingCost: Math.max(0, Math.round(Number.isFinite(shippingCost) ? shippingCost : 0)),
            commissionPercent: Math.max(0, Math.min(100, Number.isFinite(commissionPercent) ? commissionPercent : 0)),
            updatedAt: now
          });
          batch.set(db.collection('inventory').doc(ref.id), {
            productId: ref.id,
            sku: sku || ref.id,
            quantityAvailable: stockQty,
            reorderLevel: 5,
            warehouseLocation: supplierSource,
            updatedAt: now
          });
          await batch.commit();
          created += 1;
        }
      } catch (err) {
        errors.push(`Row ${rowNum}: Save failed (${err?.message || 'error'}).`);
      }
    }

    res.json({ ok: true, totalRows: rows.length, created, updated, failed: errors.length, markupApplied: markupPercent, errors });
  });

  // 5. Categories CRUD
  router.get('/categories', async (_req, res) => {
    try {
      const snap = await db.collection('categories').get();
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
      res.json({ ok: true, categories: items });
    } catch (err) {
      console.error('GET /api/ecommerce/categories error:', err?.message || err);
      res.status(500).json({ error: 'Failed to load categories.' });
    }
  });

  router.put('/categories/:id', async (req, res) => {
    const id = sanitizeText(req.params.id, 60).toLowerCase();
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid category ID.' });
    const nameEn = sanitizeText(req.body?.nameEn, 80);
    if (!nameEn) return res.status(400).json({ error: 'Category English name is required.' });
    const doc = {
      nameEn,
      nameHi: sanitizeText(req.body?.nameHi || nameEn, 80),
      slug: id,
      description: sanitizeText(req.body?.description, 240),
      isActive: req.body?.isActive !== false,
      sortOrder: Number.isInteger(req.body?.sortOrder) ? req.body.sortOrder : 10,
      updatedAt: new Date().toISOString()
    };
    try {
      await db.collection('categories').doc(id).set(doc, { merge: true });
      res.json({ ok: true, id, category: doc });
    } catch (err) {
      console.error('PUT /api/ecommerce/categories error:', err?.message || err);
      res.status(500).json({ error: 'Failed to save category.' });
    }
  });

  // 6. Suppliers CRUD (Amazon, Flipkart, Meesho, Shopsy & Custom Wholesale Suppliers)
  router.get('/suppliers', async (_req, res) => {
    try {
      const snap = await db.collection('suppliers').get();
      res.json({ ok: true, suppliers: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
    } catch (err) {
      console.error('GET /api/ecommerce/suppliers error:', err?.message || err);
      res.status(500).json({ error: 'Failed to load suppliers.' });
    }
  });

  router.put('/suppliers/:id', async (req, res) => {
    const id = sanitizeText(req.params.id, 60).toLowerCase();
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid supplier ID.' });
    const name = sanitizeText(req.body?.name, 100);
    if (!name) return res.status(400).json({ error: 'Supplier name is required.' });
    const businessModel = ALLOWED_MODELS.has(req.body?.businessModel) ? req.body.businessModel : 'reselling';
    const portalUrl = sanitizeText(req.body?.portalUrl, 400);
    if (portalUrl && !isValidHttpsUrl(portalUrl)) {
      return res.status(400).json({ error: 'Supplier portal URL must be valid HTTPS.' });
    }
    const doc = {
      name,
      businessModel,
      portalUrl,
      contactInfo: sanitizeText(req.body?.contactInfo, 200),
      fulfillmentMode: req.body?.fulfillmentMode === 'authorized_api' ? 'authorized_api' : 'manual',
      notes: sanitizeText(req.body?.notes, 500),
      isActive: req.body?.isActive !== false,
      updatedAt: new Date().toISOString()
    };
    try {
      await db.collection('suppliers').doc(id).set(doc, { merge: true });
      res.json({ ok: true, id, supplier: doc });
    } catch (err) {
      console.error('PUT /api/ecommerce/suppliers error:', err?.message || err);
      res.status(500).json({ error: 'Failed to save supplier.' });
    }
  });

  router.delete('/suppliers/:id', async (req, res) => {
    const id = sanitizeText(req.params.id, 60).toLowerCase();
    if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid supplier ID.' });
    try {
      await db.collection('suppliers').doc(id).delete();
      res.json({ ok: true, id });
    } catch (err) {
      console.error('DELETE /api/ecommerce/suppliers error:', err?.message || err);
      res.status(500).json({ error: 'Failed to delete supplier.' });
    }
  });

  // 7. Inventory SKU management
  router.get('/inventory', async (_req, res) => {
    try {
      const snap = await db.collection('inventory').get();
      res.json({ ok: true, inventory: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
    } catch (err) {
      console.error('GET /api/ecommerce/inventory error:', err?.message || err);
      res.status(500).json({ error: 'Failed to load inventory.' });
    }
  });

  router.put('/inventory/:productId', async (req, res) => {
    const productId = sanitizeText(req.params.productId, 100);
    if (!isValidDocId(productId)) return res.status(400).json({ error: 'Invalid product ID.' });
    const quantityAvailable = Number(req.body?.quantityAvailable);
    const reorderLevel = Number(req.body?.reorderLevel ?? 5);
    if (!Number.isInteger(quantityAvailable) || quantityAvailable < 0) {
      return res.status(400).json({ error: 'quantityAvailable must be a non-negative integer.' });
    }
    if (!Number.isInteger(reorderLevel) || reorderLevel < 0) {
      return res.status(400).json({ error: 'reorderLevel must be a non-negative integer.' });
    }
    const now = new Date().toISOString();
    const doc = {
      productId,
      sku: sanitizeText(req.body?.sku, 80),
      quantityAvailable,
      reorderLevel,
      warehouseLocation: sanitizeText(req.body?.warehouseLocation || 'Tarapur Local', 120),
      updatedAt: now
    };
    try {
      const prodSnap = await db.collection('products').doc(productId).get();
      if (!prodSnap.exists) {
        return res.status(404).json({ error: 'Product not found.' });
      }
      await db.collection('inventory').doc(productId).set(doc, { merge: true });
      await db.collection('products').doc(productId).set({ stockQty: quantityAvailable, inStock: quantityAvailable > 0, updatedAt: now }, { merge: true });
      res.json({ ok: true, productId, inventory: doc });
    } catch (err) {
      console.error('PUT /api/ecommerce/inventory error:', err?.message || err);
      res.status(500).json({ error: 'Failed to update inventory.' });
    }
  });

  // 8. Customers (confidential PII — admin only)
  router.get('/customers', async (_req, res) => {
    try {
      const [custSnap, orderSnap] = await Promise.all([
        db.collection('customers').limit(500).get(),
        db.collection('orders').limit(500).get()
      ]);
      const byPhone = new Map();
      for (const d of custSnap.docs) byPhone.set(d.id, { id: d.id, ...d.data() });
      for (const d of orderSnap.docs) {
        const o = d.data();
        const phone = sanitizeText(o.customerPhone, 15);
        if (!phone) continue;
        const prev = byPhone.get(phone) || {
          id: phone,
          name: sanitizeText(o.customerName, 100),
          phone,
          city: sanitizeText(o.city, 80),
          state: sanitizeText(o.state, 80),
          pincode: sanitizeText(o.pincode, 10),
          totalOrders: 0,
          totalSpent: 0
        };
        prev.totalOrders = (prev.totalOrders || 0) + 1;
        prev.totalSpent = (prev.totalSpent || 0) + (Number(o.totalAmount) || 0);
        prev.lastOrderAt = o.createdAt || prev.lastOrderAt;
        byPhone.set(phone, prev);
      }
      res.json({ ok: true, customers: Array.from(byPhone.values()) });
    } catch (err) {
      console.error('GET /api/ecommerce/customers error:', err?.message || err);
      res.status(500).json({ error: 'Failed to load customers.' });
    }
  });

  // 9. Profit Margins & Affiliate summary
  router.get('/profit-margins', async (_req, res) => {
    try {
      const [pSnap, cSnap, lSnap] = await Promise.all([
        db.collection('products').get(),
        db.collection('product_costs').get(),
        db.collection('partner_links').get()
      ]);
      const costMap = new Map();
      for (const d of cSnap.docs) costMap.set(d.id, d.data());

      const breakdown = { affiliate: 0, dropshipping: 0, reselling: 0 };
      const rows = pSnap.docs.map((d) => {
        const pub = d.data();
        const cost = costMap.get(d.id) || {};
        const businessModel = ALLOWED_MODELS.has(pub.businessModel) ? pub.businessModel : 'reselling';
        breakdown[businessModel] += 1;
        const sellingPrice = Number(pub.sellingPrice) || 0;
        const baseCost = Number(cost.baseCost) || 0;
        const shippingCost = Number(cost.shippingCost) || 0;
        const commissionPercent = Number(cost.commissionPercent) || 0;
        const netProfit = businessModel === 'affiliate'
          ? Math.round((sellingPrice * commissionPercent) / 100)
          : sellingPrice - baseCost - shippingCost;
        const profitMarginPercent = sellingPrice > 0 ? Math.round((netProfit / sellingPrice) * 1000) / 10 : 0;
        return {
          productId: d.id,
          title: pub.title,
          category: pub.category,
          businessModel,
          supplierSource: cost.supplierSource || 'Meesho',
          sellingPrice,
          baseCost,
          shippingCost,
          commissionPercent,
          netProfit,
          profitMarginPercent
        };
      });

      res.json({
        ok: true,
        counts: breakdown,
        totalProducts: rows.length,
        totalPartnerAffiliateLinks: lSnap.size,
        margins: rows
      });
    } catch (err) {
      console.error('GET /api/ecommerce/profit-margins error:', err?.message || err);
      res.status(500).json({ error: 'Failed to compute profit margins.' });
    }
  });

  return { router };
}
