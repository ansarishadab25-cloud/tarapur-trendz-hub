import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { buildUpiLink } from '../data/assistanceCatalog';

interface UpiQrCodeProps {
  upiId: string;
  merchantName: string;
  amount: number;
  note: string;
  isHi: boolean;
}

export function UpiQrCode({ upiId, merchantName, amount, note, isHi }: UpiQrCodeProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [err, setErr] = useState('');

  const upiHref = upiId ? buildUpiLink(upiId, merchantName, amount, note) : '';

  useEffect(() => {
    let active = true;
    setErr('');
    if (!upiHref) {
      setQrUrl('');
      return;
    }
    QRCode.toDataURL(upiHref, {
      width: 240,
      margin: 2,
      color: { dark: '#062149', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setErr(isHi ? 'QR बनाने में त्रुटि हुई।' : 'Could not render QR code.');
      });
    return () => {
      active = false;
    };
  }, [upiHref, isHi]);

  if (!upiId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
        {isHi
          ? 'UPI ID अभी एडमिन द्वारा सेट नहीं की गई है। नकद/UPI भुगतान की पुष्टि कार्यालय प्रतिनिधि से करें।'
          : 'UPI ID is not yet configured by admin. Please coordinate UPI or cash payment with the office representative.'}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center">
      {qrUrl ? (
        <img
          src={qrUrl}
          alt={isHi ? `₹${amount} UPI भुगतान QR कोड` : `UPI QR Code for ₹${amount}`}
          width={200}
          height={200}
          className="h-44 w-44 rounded-lg border border-slate-200"
        />
      ) : err ? (
        <p className="text-xs text-red-700">{err}</p>
      ) : (
        <div className="flex h-44 w-44 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-600">
          {isHi ? 'QR लोड हो रहा है...' : 'Loading QR...'}
        </div>
      )}
      <p className="text-xs font-bold text-trust-950">{merchantName}</p>
      <p className="font-mono text-xs text-slate-700">{upiId}</p>
      {amount > 0 && (
        <p className="text-sm font-extrabold text-seva-700">₹{amount.toLocaleString('en-IN')}</p>
      )}
      <a
        href={upiHref}
        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-trust-900 px-4 text-xs font-bold text-white hover:bg-trust-800"
      >
        {isHi ? 'UPI ऐप से भुगतान खोलें' : 'Open UPI App to Pay'}
      </a>
      <p className="text-[11px] text-slate-600">
        {isHi
          ? 'भुगतान के बाद UTR/रेफरेंस नंबर सुरक्षित रखें — सत्यापन के बाद ही रसीद दर्ज होगी।'
          : 'Keep your UTR/reference number after payment — receipt is marked verified only after confirmation.'}
      </p>
    </div>
  );
}
