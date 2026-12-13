import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { User, Mail, KeyRound, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Logo from '../components/ui/Logo';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import SmartImage from '../components/ui/SmartImage';
import PageLoader from '../components/ui/PageLoader';

const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Standalone, brand-styled sign-up page (rendered outside StoreLayout).
 * Uses a two-step Email OTP flow backed by /api/auth/request-otp and /api/auth/verify-otp.
 */
export default function Register() {
  const { token, user, loading: authLoading, requestOtp, verifyOtp, isAdmin } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const requestedFrom = location.state?.from;

  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (authLoading && localStorage.getItem('token')) {
    return <PageLoader fullScreen />;
  }

  // Already signed in -> nothing to register.
  if (token && user) {
    const safeRedirect =
      requestedFrom && (!requestedFrom.startsWith('/admin') || isAdmin)
        ? requestedFrom
        : isAdmin
          ? '/admin'
          : '/';
    return <Navigate to={safeRedirect} replace />;
  }

  const validateDetails = () => {
    const errs = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      errs.name = 'Full name must be between 2 and 80 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errs.email = 'Please enter a valid email address.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    setError('');

    if (!validateDetails()) return;

    setLoading(true);
    try {
      const data = await requestOtp(email.trim(), name.trim());
      setStep('otp');
      setCooldown(RESEND_COOLDOWN_SECONDS);
      addToast(data?.message || 'Verification code sent to your email.', 'success');
    } catch (err) {
      const msg =
        err?.response?.data?.message || 'Registration failed. Please try again.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');

    const sanitizedCode = code.trim();
    if (!/^\d{6}$/.test(sanitizedCode)) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const data = await verifyOtp(email.trim(), sanitizedCode);
      addToast('Account verified! Welcome to Wornora.', 'success');
      const role = data?.user?.role || JSON.parse(localStorage.getItem('user') || '{}').role;
      const isNextAdmin = role === 'ADMIN';
      const destination =
        requestedFrom && (!requestedFrom.startsWith('/admin') || isNextAdmin)
          ? requestedFrom
          : isNextAdmin
            ? '/admin'
            : '/';
      navigate(destination, { replace: true });
    } catch (err) {
      const msg =
        err?.response?.data?.message || 'Verification failed. Please check your code.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-ivory lg:grid lg:grid-cols-2">
      {/* Brand / imagery panel — hidden on small screens */}
      <aside className="relative hidden lg:block">
        <SmartImage
          src="https://loremflickr.com/1200/1600/lehenga,indian,woman?lock=27"
          alt="Woman wearing a richly embroidered Indian lehenga"
          className="h-full w-full"
        />
        <div className="absolute inset-0 bg-linear-to-t from-ink/85 via-ink/40 to-ink/20" />
        <div className="absolute inset-0 flex flex-col justify-between p-10 xl:p-14">
          <Logo size="lg" />
          <div className="max-w-md">
            <p className="font-accent text-xs uppercase tracking-[0.2em] text-gold-light">
              Wornora
            </p>
            <p className="mt-3 font-heading text-3xl leading-snug text-cream xl:text-4xl">
              Handcrafted elegance, woven for you.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-cream/80">
              Join Wornora to save your favourites, enjoy faster checkout and
              be first to discover every new festive edit.
            </p>
          </div>
        </div>
      </aside>

      {/* Form panel */}
      <section className="flex min-h-screen flex-col px-6 py-10 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between">
          <Logo size="md" to="/" />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-accent text-sm text-ink-soft transition-colors hover:text-gold-dark"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to store
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-md animate-fade-up py-10">
            <p className="font-accent text-xs uppercase tracking-[0.2em] text-gold-dark">
              Join Wornora
            </p>
            <h1 className="mt-2 font-heading text-3xl text-ink sm:text-4xl">
              Create your account
            </h1>
            <p className="mt-2 text-sm text-ink-mute">
              {step === 'details'
                ? 'Enter your name and email to receive a 6-digit verification code.'
                : `Enter the 6-digit code sent to ${email}.`}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-input border border-maroon/30 bg-maroon/5 px-4 py-3 text-sm text-maroon"
              >
                {error}
              </div>
            )}

            {step === 'details' ? (
              <form onSubmit={handleRequestOtp} className="mt-6 space-y-5" noValidate>
                <Input
                  label="Full name"
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  }}
                  placeholder="Your name"
                  error={fieldErrors.name}
                  leftIcon={<User size={18} aria-hidden="true" />}
                />

                <Input
                  label="Email address"
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="you@example.com"
                  error={fieldErrors.email}
                  leftIcon={<Mail size={18} aria-hidden="true" />}
                />

                <Button type="submit" fullWidth size="lg" loading={loading}>
                  {loading ? 'Sending code…' : 'Send verification code'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5" noValidate>
                <Input
                  label="Verification code"
                  id="otp-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit code"
                  hint="The code expires in 10 minutes."
                  leftIcon={<KeyRound size={18} aria-hidden="true" />}
                />

                <Button type="submit" fullWidth size="lg" loading={loading}>
                  {loading ? 'Verifying…' : 'Verify & Create account'}
                </Button>

                <div className="flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('details');
                      setCode('');
                      setError('');
                    }}
                    className="font-accent text-ink-soft transition-colors hover:text-gold-dark"
                  >
                    Edit details
                  </button>
                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={handleRequestOtp}
                    className="font-accent text-gold-dark transition-colors hover:text-gold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                  </button>
                </div>
              </form>
            )}

            <p className="mt-8 text-center text-sm text-ink-mute">
              Already have an account?{' '}
              <Link
                to="/login"
                state={requestedFrom ? { from: requestedFrom } : undefined}
                className="font-accent font-semibold text-gold-dark transition-colors hover:text-gold"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
