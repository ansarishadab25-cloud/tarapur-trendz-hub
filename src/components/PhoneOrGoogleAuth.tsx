import { useEffect, useRef, useState, type FormEvent } from 'react';
import { RecaptchaVerifier, signInWithPhoneNumber, signInWithPopup, type ConfirmationResult, type User } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Lock, Smartphone } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

interface PhoneOrGoogleAuthProps {
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  isHi: boolean;
  onAuthenticated: (user: User) => void;
  allowPhoneOtp?: boolean;
}

declare global {
  interface Window {
    OTPCredential?: unknown;
  }
}

export function PhoneOrGoogleAuth({
  titleHi,
  titleEn,
  subtitleHi,
  subtitleEn,
  isHi,
  onAuthenticated,
  allowPhoneOtp = true,
}: PhoneOrGoogleAuthProps) {
  const [mode, setMode] = useState<'google' | 'phone'>(allowPhoneOtp ? 'phone' : 'google');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmResult, setConfirmResult] = useState<ConfirmationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const otpFormRef = useRef<HTMLFormElement | null>(null);
  const otpAbortRef = useRef<AbortController | null>(null);

  const stopWebOtp = () => {
    if (otpAbortRef.current) {
      otpAbortRef.current.abort();
      otpAbortRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopWebOtp();
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore
        }
        recaptchaRef.current = null;
      }
    };
  }, []);

  // Progressive WebOTP auto-fill listener when OTP step is active
  useEffect(() => {
    if (!confirmResult || typeof navigator === 'undefined' || !('OTPCredential' in window)) return;
    stopWebOtp();
    const ac = new AbortController();
    otpAbortRef.current = ac;
    (navigator.credentials as unknown as {
      get: (opts: unknown) => Promise<{ code: string } | null>;
    })
      .get({ otp: { transport: ['sms'] }, signal: ac.signal })
      .then((cred) => {
        if (cred?.code) {
          setOtp(cred.code.replace(/\D/g, '').slice(0, 6));
          window.setTimeout(() => otpFormRef.current?.requestSubmit(), 60);
        }
      })
      .catch(() => {
        // Expected on abort/unsupported/dismissal
      });
    return () => stopWebOtp();
  }, [confirmResult]);

  const handleGoogleLogin = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      onAuthenticated(cred.user);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setError(
        msg.includes('popup-blocked')
          ? isHi
            ? 'ब्राउज़र ने पॉपअप ब्लॉक किया है। कृपया पॉपअप अनुमति दें।'
            : 'Browser blocked the sign-in popup. Please allow popups and try again.'
          : msg
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const digits = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError(isHi ? 'कृपया सही 10 अंकों का मोबाइल नंबर लिखें।' : 'Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setBusy(true);
    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'tt-recaptcha-container', { size: 'invisible' });
      }
      const res = await signInWithPhoneNumber(auth, `+91${digits}`, recaptchaRef.current);
      setConfirmResult(res);
      setNotice(isHi ? `+91 ${digits} पर 6 अंकों का OTP भेजा गया है।` : `6-digit OTP sent to +91 ${digits}.`);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/billing-not-enabled') {
        setError(
          isHi
            ? 'मोबाइल OTP लॉगिन (Firebase Phone Auth) अभी Firebase Console में सक्रिय नहीं है। कृपया Google Sign-In से तुरंत लॉगिन करें।'
            : 'Firebase Phone Auth (SMS OTP) is not enabled in this Firebase project yet. Please sign in with Google Sign-In right now, or enable Phone Auth in Firebase Console (Blaze plan).'
        );
      } else if (code === 'auth/too-many-requests') {
        setError(isHi ? 'बहुत अधिक OTP प्रयास। कुछ मिनट बाद पुनः प्रयास करें।' : 'Too many OTP attempts. Please try again shortly.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to send OTP right now.');
      }
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore
        }
        recaptchaRef.current = null;
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    stopWebOtp();
    setError('');
    if (!confirmResult) return;
    if (!/^\d{6}$/.test(otp)) {
      setError(isHi ? 'कृपया 6 अंकों का OTP दर्ज करें।' : 'Please enter the 6-digit OTP.');
      return;
    }
    setBusy(true);
    try {
      const cred = await confirmResult.confirm(otp);
      onAuthenticated(cred.user);
    } catch {
      setError(isHi ? 'OTP गलत या समाप्त हो चुका है। पुनः प्रयास करें।' : 'Invalid or expired OTP. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2 text-trust-900">
        <Lock className="h-5 w-5 text-seva-600" aria-hidden="true" />
        <h2 className="text-lg font-extrabold">{isHi ? titleHi : titleEn}</h2>
      </div>
      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{isHi ? subtitleHi : subtitleEn}</p>

      {allowPhoneOtp && (
        <div role="tablist" className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'phone'}
            onClick={() => {
              setMode('phone');
              setError('');
            }}
            className={`min-h-[40px] rounded-lg text-xs font-bold transition cursor-pointer ${
              mode === 'phone' ? 'bg-trust-900 text-white shadow-xs' : 'text-slate-700 hover:text-trust-900'
            }`}
          >
            {isHi ? 'मोबाइल OTP' : 'Mobile OTP'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'google'}
            onClick={() => {
              setMode('google');
              setError('');
            }}
            className={`min-h-[40px] rounded-lg text-xs font-bold transition cursor-pointer ${
              mode === 'google' ? 'bg-trust-900 text-white shadow-xs' : 'text-slate-700 hover:text-trust-900'
            }`}
          >
            Google Sign-In
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-seva-50 p-3 text-xs text-seva-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {mode === 'phone' && allowPhoneOtp ? (
        <div className="mt-4 space-y-4">
          {!confirmResult ? (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <div>
                <label htmlFor="auth-mobile" className="mb-1 block text-xs font-bold text-slate-800">
                  {isHi ? 'मोबाइल नंबर (10 अंक) *' : 'Mobile Number (10 digits) *'}
                </label>
                <p id="auth-mobile-hint" className="mb-1.5 text-[11px] text-slate-600">
                  {isHi ? 'उदाहरण: 9876543210 (भारत +91)' : 'Example: 9876543210 (India +91)'}
                </p>
                <input
                  id="auth-mobile"
                  name="mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  required
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  aria-describedby="auth-mobile-hint"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="field-input min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-slate-900"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-seva-600 px-4 text-sm font-extrabold text-white hover:bg-seva-700 disabled:opacity-60 cursor-pointer"
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                <span>{busy ? (isHi ? 'OTP भेजा जा रहा है...' : 'Sending OTP...') : isHi ? 'OTP प्राप्त करें' : 'Send OTP'}</span>
              </button>
            </form>
          ) : (
            <form ref={otpFormRef} onSubmit={handleVerifyOtp} className="space-y-3">
              <div>
                <label htmlFor="auth-otp-input" className="mb-1 block text-xs font-bold text-slate-800">
                  {isHi ? '6 अंकों का सत्यापन कोड (OTP) *' : '6-Digit Verification Code (OTP) *'}
                </label>
                {/* Place format hint above the input so mobile autofill popovers never cover it */}
                <p id="auth-otp-hint" className="mb-1.5 text-[11px] text-slate-600">
                  {isHi ? 'अपने SMS में आया 6 अंकों का कोड यहां दर्ज करें।' : 'Enter the 6-digit code sent via SMS.'}
                </p>
                <input
                  id="auth-otp-input"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  aria-describedby="auth-otp-hint"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="field-input min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-lg tracking-[0.35em] text-slate-900"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[48px] w-full rounded-xl bg-trust-900 px-4 text-sm font-extrabold text-white hover:bg-trust-800 disabled:opacity-60 cursor-pointer"
              >
                {busy ? (isHi ? 'सत्यापन जारी...' : 'Verifying...') : isHi ? 'OTP सत्यापित करें' : 'Verify OTP'}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopWebOtp();
                  setConfirmResult(null);
                  setOtp('');
                }}
                className="w-full text-xs font-bold text-trust-700 hover:underline cursor-pointer"
              >
                {isHi ? 'नंबर बदलें / पुनः OTP भेजें' : 'Change number / resend OTP'}
              </button>
            </form>
          )}
          <div id="tt-recaptcha-container" />
          <div className="border-t border-slate-200 pt-3">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleLogin}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-trust-900 bg-white px-4 text-xs font-extrabold text-trust-950 hover:bg-trust-50 disabled:opacity-60 cursor-pointer"
            >
              <span>{isHi ? 'या Google अकाउंट से तुरंत लॉगिन करें' : 'Or sign in instantly with Google'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleLogin}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-trust-900 px-4 text-sm font-extrabold text-white hover:bg-trust-800 disabled:opacity-60 cursor-pointer"
          >
            <span>{busy ? (isHi ? 'साइन-इन हो रहा है...' : 'Signing in...') : isHi ? 'Google से लॉगिन करें' : 'Continue with Google'}</span>
          </button>
        </div>
      )}

      <p className="mt-4 text-[11px] text-slate-600">
        {isHi
          ? 'सुरक्षा नोट: हम फोन कॉल पर कभी OTP या PIN नहीं मांगते।'
          : 'Safety note: We never ask for OTP or PIN over a phone call.'}
      </p>
    </div>
  );
}
